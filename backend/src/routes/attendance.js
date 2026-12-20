import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { formatDateISO, parseDateOnly, todayDateOnly } from '../lib/date.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate, requireRole('admin', 'teacher'));

const bulkAttendanceSchema = z.object({
    classId: z.string().trim().min(1, 'Vui lòng chọn lớp học'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày điểm danh phải có định dạng YYYY-MM-DD'),
    topic: z.string().trim().optional(),
    records: z
        .array(
            z.object({
                studentId: z.string().trim().min(1),
                status: z.enum(['present', 'late', 'excused', 'absent']),
                note: z.string().trim().optional().default(''),
            })
        )
        .min(1, 'Danh sách điểm danh không được rỗng'),
});

router.get('/', async (req, res, next) => {
    try {
        const classId = String(req.query.classId || '').trim();
        const dateParam = String(req.query.date || '').trim();
        const search = String(req.query.search || '').trim();

        if (!classId) {
            throw new AppError(400, 'MISSING_CLASS_ID', 'Vui lòng truyền query param classId');
        }

        const sessionDate = dateParam ? parseDateOnly(dateParam) : todayDateOnly();
        if (!sessionDate) {
            throw new AppError(400, 'INVALID_DATE', 'Tham số date phải theo định dạng YYYY-MM-DD');
        }

        const cls = await prisma.class.findUnique({
            where: { id: classId },
            include: { teacher: { select: { id: true, name: true, shortName: true } } },
        });
        if (!cls) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${classId}`);
        }

        const [allStudents, savedRecords] = await Promise.all([
            prisma.student.findMany({
                where: { classId },
                orderBy: { id: 'asc' },
            }),
            prisma.attendanceRecord.findMany({
                where: { classId, sessionDate },
            }),
        ]);

        const keyword = search.toLowerCase();
        const students = keyword
            ? allStudents.filter(
                  (st) =>
                      st.id.toLowerCase().includes(keyword) ||
                      st.name.toLowerCase().includes(keyword)
              )
            : allStudents;

        const recordMap = new Map(savedRecords.map((r) => [r.studentId, r]));
        const summary = { present: 0, late: 0, excused: 0, absent: 0 };

        const items = students.map((st) => {
            const rec = recordMap.get(st.id);
            const status = rec?.status || 'present';
            summary[status] += 1;
            const remainingSessions = st.remainingSettled
                ? 0
                : Math.max(st.totalSessions - st.completedSessions, 0);

            return {
                studentId: st.id,
                studentName: st.name,
                remainingSessions,
                totalSessions: st.totalSessions,
                status,
                note: rec?.note || '',
                topic: rec?.topic || '',
                recorded: Boolean(rec),
            };
        });

        res.json({
            classId: cls.id,
            className: cls.name,
            teacher: cls.teacher.shortName,
            date: formatDateISO(sessionDate),
            summary,
            records: items,
        });
    } catch (err) {
        next(err);
    }
});

router.put('/bulk', validate(bulkAttendanceSchema), async (req, res, next) => {
    try {
        const { classId, date, topic, records } = req.body;
        const sessionDate = parseDateOnly(date);
        if (!sessionDate) {
            throw new AppError(400, 'INVALID_DATE', 'Ngày điểm danh không hợp lệ');
        }

        const cls = await prisma.class.findUnique({ where: { id: classId } });
        if (!cls) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${classId}`);
        }

        const studentIds = [...new Set(records.map((r) => r.studentId))];
        const validStudents = await prisma.student.findMany({
            where: { id: { in: studentIds }, classId },
            select: { id: true },
        });
        const validSet = new Set(validStudents.map((s) => s.id));
        const invalidIds = studentIds.filter((id) => !validSet.has(id));
        if (invalidIds.length > 0) {
            throw new AppError(
                400,
                'INVALID_STUDENTS',
                `Một số học viên không thuộc lớp ${classId}: ${invalidIds.join(', ')}`
            );
        }

        const saved = await prisma.$transaction(async (tx) => {
            const upserted = [];
            for (const item of records) {
                const rec = await tx.attendanceRecord.upsert({
                    where: {
                        classId_studentId_sessionDate: {
                            classId,
                            studentId: item.studentId,
                            sessionDate,
                        },
                    },
                    update: {
                        status: item.status,
                        note: item.note ?? '',
                        ...(topic !== undefined ? { topic } : {}),
                        recordedById: req.user.id,
                    },
                    create: {
                        classId,
                        studentId: item.studentId,
                        sessionDate,
                        status: item.status,
                        note: item.note ?? '',
                        topic: topic || null,
                        recordedById: req.user.id,
                    },
                });
                upserted.push(rec);
            }

            // Recalculate attendanceRate for updated students
            for (const sid of studentIds) {
                const allRecs = await tx.attendanceRecord.findMany({
                    where: { studentId: sid },
                    select: { status: true },
                });
                if (allRecs.length > 0) {
                    const attended = allRecs.filter(
                        (r) => r.status === 'present' || r.status === 'late'
                    ).length;
                    const rate = Math.round((attended / allRecs.length) * 100);
                    await tx.student.update({
                        where: { id: sid },
                        data: { attendanceRate: rate },
                    });
                }
            }

            return upserted;
        });

        const summary = { present: 0, late: 0, excused: 0, absent: 0 };
        for (const r of saved) {
            if (summary[r.status] !== undefined) summary[r.status] += 1;
        }

        res.json({
            message: `Đã lưu điểm danh lớp ${cls.name} (${classId}) ngày ${date}`,
            classId,
            date,
            savedCount: saved.length,
            summary,
            records: saved.map((r) => ({
                id: r.id,
                studentId: r.studentId,
                status: r.status,
                note: r.note,
                topic: r.topic,
            })),
        });
    } catch (err) {
        next(err);
    }
});

export default router;
