import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { allocateIdSequence, generateNextId } from '../lib/id.js';
import { formatDateISO, formatDateVN, parseDateOnly, todayDateOnly } from '../lib/date.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate, requireRole('admin', 'teacher'));

const createStudentSchema = z.object({
    name: z.string().trim().min(2, 'Tên học viên cần ít nhất 2 ký tự'),
    classId: z.string().trim().min(1, 'Vui lòng chọn lớp học'),
    parentId: z.string().trim().optional().nullable(),
    dob: z.string().optional().nullable(),
    phone: z.string().trim().min(6, 'Số điện thoại không hợp lệ'),
    email: z.string().trim().email('Email không hợp lệ').optional().nullable().or(z.literal('')),
    parentName: z.string().trim().default('Chưa cập nhật'),
    parentPhone: z.string().trim().optional(),
    address: z.string().trim().default('Đà Nẵng'),
    totalSessions: z.coerce.number().int().min(1).max(200).optional(),
    feePerCycle: z.coerce.number().int().min(0).optional(),
    joinDate: z.string().optional(),
});

// Không cho phép sửa trực tiếp balance tại PATCH /students/:id — mọi biến động số dư đi qua tuitionService
const updateStudentSchema = z.object({
    name: z.string().trim().min(2).optional(),
    classId: z.string().trim().min(1).optional(),
    parentId: z.string().trim().optional().nullable(),
    dob: z.string().optional().nullable(),
    phone: z.string().trim().min(6).optional(),
    email: z.string().trim().email().optional().nullable().or(z.literal('')),
    parentName: z.string().trim().optional(),
    parentPhone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    completedSessions: z.coerce.number().int().min(0).optional(),
    totalSessions: z.coerce.number().int().min(1).max(200).optional(),
    feePerCycle: z.coerce.number().int().min(0).optional(),
    status: z.enum(['active', 'withdrawn', 'reserved']).optional(),
});

function buildAttendanceStats(records = []) {
    const counts = { present: 0, late: 0, excused: 0, absent: 0 };
    for (const r of records) {
        if (counts[r.status] !== undefined) counts[r.status] += 1;
    }
    return [
        { name: 'Đúng giờ', value: counts.present, color: '#0F4C5C' },
        { name: 'Đi muộn', value: counts.late, color: '#F59E0B' },
        { name: 'Có phép', value: counts.excused, color: '#64748B' },
        { name: 'Không phép', value: counts.absent, color: '#EF4444' },
    ];
}

function formatStudentListItem(st) {
    const remainingSessions = st.remainingSettled
        ? 0
        : Math.max(st.totalSessions - st.completedSessions, 0);
    const tuitionDebt = st.balance < 0 ? Math.abs(st.balance) : 0;
    const tuitionPaid = Math.max(st.feePerCycle + st.balance, 0);

    return {
        id: st.id,
        name: st.name,
        classId: st.classId,
        className: st.class?.name || '',
        parentId: st.parentId,
        dob: formatDateVN(st.dob),
        dobIso: formatDateISO(st.dob),
        phone: st.phone,
        email: st.email || '',
        parentName: st.parentName,
        parentPhone: st.parentPhone,
        address: st.address || '',
        completedSessions: st.completedSessions,
        remainingSessions,
        totalSessions: st.totalSessions,
        feePerCycle: st.feePerCycle,
        tuitionStatus: st.tuitionStatus,
        tuitionPaid,
        tuitionDebt,
        balance: st.balance,
        status: st.status,
        remainingSettled: st.remainingSettled,
        settledRemainingSessions: st.settledRemainingSessions,
        joinDate: formatDateVN(st.joinDate),
        joinDateIso: formatDateISO(st.joinDate),
        avgScore: st.avgScore,
        attendanceRate: st.attendanceRate,
    };
}

router.get('/', async (req, res, next) => {
    try {
        const search = String(req.query.search || '').trim();
        const classId = String(req.query.classId || '').trim();
        const tuitionStatus = String(req.query.tuitionStatus || '').trim();
        const status = String(req.query.status || '').trim();

        const where = {
            ...(classId && classId !== 'all' ? { classId } : {}),
            ...(tuitionStatus && tuitionStatus !== 'all' ? { tuitionStatus } : {}),
            ...(status && status !== 'all' ? { status } : {}),
        };

        const rows = await prisma.student.findMany({
            where,
            include: { class: { select: { id: true, name: true } } },
            orderBy: { id: 'asc' },
        });

        const keyword = search.toLowerCase();
        const filteredRows = keyword
            ? rows.filter(
                  (s) =>
                      s.id.toLowerCase().includes(keyword) ||
                      s.name.toLowerCase().includes(keyword) ||
                      s.phone.toLowerCase().includes(keyword) ||
                      s.parentName.toLowerCase().includes(keyword) ||
                      (s.class?.name || '').toLowerCase().includes(keyword)
              )
            : rows;

        const data = filteredRows.map(formatStudentListItem);
        res.json({
            summary: {
                total: data.length,
                paid: data.filter((s) => s.tuitionStatus === 'paid').length,
                expiring: data.filter((s) => s.status === 'active' && s.remainingSessions <= 3).length,
                overdue: data.filter((s) => s.tuitionStatus === 'overdue').length,
            },
            data,
        });
    } catch (err) {
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const student = await prisma.student.findUnique({
            where: { id: req.params.id },
            include: {
                class: {
                    include: {
                        teacher: { select: { id: true, name: true, shortName: true } },
                    },
                },
                attendanceRecords: { orderBy: { sessionDate: 'desc' } },
                submissions: {
                    include: { assignment: true },
                    orderBy: { assignment: { dueDate: 'desc' } },
                },
                feedbacks: {
                    include: { teacher: { select: { id: true, name: true, shortName: true } } },
                    orderBy: { date: 'desc' },
                },
                ledgerTransactions: {
                    orderBy: [{ txDate: 'desc' }, { createdAt: 'desc' }],
                    take: 20,
                },
            },
        });

        if (!student) {
            throw new AppError(404, 'STUDENT_NOT_FOUND', `Không tìm thấy học viên ${req.params.id}`);
        }

        res.json({
            ...formatStudentListItem(student),
            teacherName: student.class?.teacher?.shortName || '',
            attendanceStats: buildAttendanceStats(student.attendanceRecords),
            notes: student.feedbacks.map((fb) => ({
                id: fb.id,
                date: formatDateVN(fb.date),
                teacher: fb.teacher.shortName,
                tag: fb.tag,
                tagType: fb.tagType,
                text: fb.content,
            })),
            sessionLogs: student.attendanceRecords.map((rec, idx) => ({
                id: rec.sessionNumber ?? student.attendanceRecords.length - idx,
                recordId: rec.id,
                date: formatDateVN(rec.sessionDate),
                dateIso: formatDateISO(rec.sessionDate),
                topic: rec.topic || 'Buổi học chính khóa',
                status: rec.status,
                note: rec.note,
            })),
            homeworkLogs: student.submissions.map((sub) => ({
                id: sub.assignment.id,
                title: sub.assignment.title,
                dueDate: formatDateVN(sub.assignment.dueDate),
                status: sub.status,
                score: sub.score,
                comment: sub.comment,
            })),
            recentTransactions: student.ledgerTransactions.map((tx) => ({
                id: tx.id,
                date: formatDateVN(tx.txDate),
                type: tx.type,
                direction: tx.direction,
                amount: tx.amount,
                balanceAfter: tx.balanceAfter,
                note: tx.note,
            })),
        });
    } catch (err) {
        next(err);
    }
});

router.post('/', requireRole('admin'), validate(createStudentSchema), async (req, res, next) => {
    try {
        const cls = await prisma.class.findUnique({ where: { id: req.body.classId } });
        if (!cls) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${req.body.classId}`);
        }

        if (req.body.parentId) {
            const parentUser = await prisma.user.findUnique({ where: { id: req.body.parentId } });
            if (!parentUser || parentUser.role !== 'parent') {
                throw new AppError(400, 'INVALID_PARENT', 'Tài khoản phụ huynh liên kết không tồn tại');
            }
        }

        const totalSessions = req.body.totalSessions ?? cls.totalSessions;
        const feePerCycle = req.body.feePerCycle ?? cls.tuitionFee;
        const joinDate = req.body.joinDate ? parseDateOnly(req.body.joinDate) : todayDateOnly();
        const dob = req.body.dob ? parseDateOnly(req.body.dob) : null;

        if (!joinDate) {
            throw new AppError(400, 'INVALID_DATE', 'Định dạng ngày nhập học không hợp lệ');
        }

        const created = await prisma.$transaction(async (tx) => {
            const id = await generateNextId(tx, 'HV', { useAdvisoryLock: true });
            const nextGdId = await allocateIdSequence(tx, 'GD', { useAdvisoryLock: true });
            const initialBalance = -feePerCycle;

            const student = await tx.student.create({
                data: {
                    id,
                    name: req.body.name,
                    classId: cls.id,
                    parentId: req.body.parentId || null,
                    dob,
                    phone: req.body.phone,
                    email: req.body.email || null,
                    parentName: req.body.parentName,
                    parentPhone: req.body.parentPhone || req.body.phone,
                    address: req.body.address,
                    completedSessions: 0,
                    totalSessions,
                    feePerCycle,
                    tuitionStatus: feePerCycle > 0 ? 'pending' : 'paid',
                    balance: initialBalance,
                    status: 'active',
                    joinDate,
                    avgScore: 0,
                    attendanceRate: 100,
                },
                include: { class: { select: { id: true, name: true } } },
            });

            if (feePerCycle > 0) {
                await tx.ledgerTransaction.create({
                    data: {
                        id: nextGdId(),
                        txDate: joinDate,
                        type: 'cycle_charge',
                        direction: 'adjustment',
                        category: 'Học phí',
                        title: `Ghi danh & phát sinh học phí kỳ đầu - ${student.name}`,
                        amount: feePerCycle,
                        balanceAfter: initialBalance,
                        note: `Ghi danh lớp ${cls.name} (${totalSessions} buổi)`,
                        studentId: student.id,
                        classId: cls.id,
                        createdById: req.user.id,
                    },
                });
            }

            return student;
        });

        res.status(201).json(formatStudentListItem(created));
    } catch (err) {
        next(err);
    }
});

router.patch('/:id', requireRole('admin'), validate(updateStudentSchema), async (req, res, next) => {
    try {
        const existing = await prisma.student.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'STUDENT_NOT_FOUND', `Không tìm thấy học viên ${req.params.id}`);
        }

        if (req.body.classId) {
            const cls = await prisma.class.findUnique({ where: { id: req.body.classId } });
            if (!cls) {
                throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${req.body.classId}`);
            }
        }

        const updateData = { ...req.body };
        if (req.body.dob !== undefined) {
            updateData.dob = req.body.dob ? parseDateOnly(req.body.dob) : null;
        }
        if (req.body.email === '') {
            updateData.email = null;
        }

        const updated = await prisma.student.update({
            where: { id: req.params.id },
            data: updateData,
            include: { class: { select: { id: true, name: true } } },
        });

        res.json(formatStudentListItem(updated));
    } catch (err) {
        next(err);
    }
});

router.delete('/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const existing = await prisma.student.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'STUDENT_NOT_FOUND', `Không tìm thấy học viên ${req.params.id}`);
        }

        await prisma.student.delete({ where: { id: req.params.id } });
        res.json({ message: `Đã xóa học viên ${req.params.id}`, id: req.params.id });
    } catch (err) {
        next(err);
    }
});

export default router;
