import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { generateNextId } from '../lib/id.js';
import { formatDateISO, formatDateVN, parseDateOnly, todayDateOnly } from '../lib/date.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate, requireRole('admin', 'teacher'));

const createClassSchema = z.object({
    name: z.string().trim().min(2, 'Tên lớp cần ít nhất 2 ký tự'),
    subject: z.string().trim().min(1, 'Vui lòng chọn môn học'),
    teacherId: z.string().trim().min(1, 'Vui lòng chọn giáo viên phụ trách'),
    room: z.string().trim().min(1, 'Vui lòng nhập phòng học'),
    schedule: z.string().trim().min(1, 'Vui lòng nhập lịch học'),
    maxStudents: z.coerce.number().int().min(1).max(200).default(20),
    totalSessions: z.coerce.number().int().min(1).max(200).default(24),
    completedSessions: z.coerce.number().int().min(0).default(0),
    tuitionFee: z.coerce.number().int().min(0),
    startDate: z.string().optional(),
    status: z.enum(['active', 'upcoming', 'completed']).default('upcoming'),
    description: z.string().trim().default(''),
});

const updateClassSchema = createClassSchema.partial();

function formatClass(cls) {
    return {
        id: cls.id,
        name: cls.name,
        subject: cls.subject,
        teacherId: cls.teacherId,
        teacher: cls.teacher?.shortName || cls.teacher?.name || '',
        teacherFullName: cls.teacher?.name || '',
        room: cls.room,
        schedule: cls.schedule,
        students: cls._count?.students ?? (Array.isArray(cls.students) ? cls.students.length : 0),
        maxStudents: cls.maxStudents,
        completedSessions: cls.completedSessions,
        totalSessions: cls.totalSessions,
        tuitionFee: cls.tuitionFee,
        startDate: formatDateVN(cls.startDate),
        startDateIso: formatDateISO(cls.startDate),
        status: cls.status,
        description: cls.description,
    };
}

router.get('/', async (req, res, next) => {
    try {
        const search = String(req.query.search || '').trim();
        const status = String(req.query.status || '').trim();
        const teacherId = String(req.query.teacherId || '').trim();
        const subject = String(req.query.subject || '').trim();

        const where = {
            ...(status && status !== 'all' ? { status } : {}),
            ...(teacherId && teacherId !== 'all' ? { teacherId } : {}),
            ...(subject && subject !== 'all' ? { subject } : {}),
        };

        const rows = await prisma.class.findMany({
            where,
            include: {
                teacher: { select: { id: true, name: true, shortName: true } },
                _count: { select: { students: true } },
            },
            orderBy: { id: 'asc' },
        });

        const keyword = search.toLowerCase();
        const filteredRows = keyword
            ? rows.filter(
                  (c) =>
                      c.id.toLowerCase().includes(keyword) ||
                      c.name.toLowerCase().includes(keyword) ||
                      c.subject.toLowerCase().includes(keyword) ||
                      c.room.toLowerCase().includes(keyword) ||
                      (c.teacher?.name || '').toLowerCase().includes(keyword) ||
                      (c.teacher?.shortName || '').toLowerCase().includes(keyword)
              )
            : rows;

        const data = filteredRows.map(formatClass);
        const totalStudents = data.reduce((s, c) => s + c.students, 0);
        const totalCapacity = data.reduce((s, c) => s + c.maxStudents, 0);

        res.json({
            summary: {
                total: data.length,
                active: data.filter((c) => c.status === 'active').length,
                upcoming: data.filter((c) => c.status === 'upcoming').length,
                completed: data.filter((c) => c.status === 'completed').length,
                fillRate: totalCapacity > 0 ? Math.round((totalStudents / totalCapacity) * 100) : 0,
            },
            data,
        });
    } catch (err) {
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const cls = await prisma.class.findUnique({
            where: { id: req.params.id },
            include: {
                teacher: { select: { id: true, name: true, shortName: true, phone: true, email: true } },
                students: {
                    select: {
                        id: true,
                        name: true,
                        phone: true,
                        status: true,
                        tuitionStatus: true,
                        balance: true,
                        completedSessions: true,
                        totalSessions: true,
                    },
                    orderBy: { id: 'asc' },
                },
                scheduleSlots: { orderBy: { id: 'asc' } },
                _count: { select: { students: true } },
            },
        });

        if (!cls) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${req.params.id}`);
        }

        res.json({
            ...formatClass(cls),
            teacherInfo: cls.teacher,
            studentList: cls.students,
            scheduleSlots: cls.scheduleSlots,
        });
    } catch (err) {
        next(err);
    }
});

router.post('/', requireRole('admin'), validate(createClassSchema), async (req, res, next) => {
    try {
        const teacher = await prisma.teacher.findUnique({ where: { id: req.body.teacherId } });
        if (!teacher) {
            throw new AppError(404, 'TEACHER_NOT_FOUND', `Không tìm thấy giáo viên ${req.body.teacherId}`);
        }

        const startDate = req.body.startDate ? parseDateOnly(req.body.startDate) : todayDateOnly();
        if (!startDate) {
            throw new AppError(400, 'INVALID_DATE', 'Định dạng ngày khai giảng không hợp lệ');
        }

        const created = await prisma.$transaction(async (tx) => {
            const id = await generateNextId(tx, 'L', { useAdvisoryLock: true });
            return tx.class.create({
                data: {
                    id,
                    name: req.body.name,
                    subject: req.body.subject,
                    teacherId: req.body.teacherId,
                    room: req.body.room,
                    schedule: req.body.schedule,
                    maxStudents: req.body.maxStudents,
                    completedSessions: req.body.completedSessions,
                    totalSessions: req.body.totalSessions,
                    tuitionFee: req.body.tuitionFee,
                    startDate,
                    status: req.body.status,
                    description: req.body.description,
                },
                include: {
                    teacher: { select: { id: true, name: true, shortName: true } },
                    _count: { select: { students: true } },
                },
            });
        });

        res.status(201).json(formatClass(created));
    } catch (err) {
        next(err);
    }
});

router.patch('/:id', requireRole('admin'), validate(updateClassSchema), async (req, res, next) => {
    try {
        const existing = await prisma.class.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${req.params.id}`);
        }

        if (req.body.teacherId) {
            const teacher = await prisma.teacher.findUnique({ where: { id: req.body.teacherId } });
            if (!teacher) {
                throw new AppError(404, 'TEACHER_NOT_FOUND', `Không tìm thấy giáo viên ${req.body.teacherId}`);
            }
        }

        const updateData = { ...req.body };
        if (req.body.startDate !== undefined) {
            const parsed = parseDateOnly(req.body.startDate);
            if (!parsed) {
                throw new AppError(400, 'INVALID_DATE', 'Định dạng ngày khai giảng không hợp lệ');
            }
            updateData.startDate = parsed;
        }

        const updated = await prisma.class.update({
            where: { id: req.params.id },
            data: updateData,
            include: {
                teacher: { select: { id: true, name: true, shortName: true } },
                _count: { select: { students: true } },
            },
        });

        res.json(formatClass(updated));
    } catch (err) {
        next(err);
    }
});

router.delete('/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const existing = await prisma.class.findUnique({
            where: { id: req.params.id },
            include: { _count: { select: { students: true } } },
        });
        if (!existing) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${req.params.id}`);
        }
        if (existing._count.students > 0) {
            throw new AppError(
                409,
                'CLASS_HAS_STUDENTS',
                'Không thể xóa lớp học đang có học viên ghi danh'
            );
        }

        await prisma.class.delete({ where: { id: req.params.id } });
        res.json({ message: `Đã xóa lớp học ${req.params.id}`, id: req.params.id });
    } catch (err) {
        next(err);
    }
});

export default router;
