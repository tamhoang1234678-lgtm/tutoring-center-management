import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { generateNextId } from '../lib/id.js';
import { currentTimeVN, formatDateISO, parseDateOnly, todayDateOnly } from '../lib/date.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Chỉ Admin mới được phép truy cập phân hệ Giáo viên & Chấm công
router.use(authenticate, requireRole('admin'));

const createTeacherSchema = z.object({
    name: z.string().trim().min(2, 'Tên giáo viên cần ít nhất 2 ký tự'),
    shortName: z.string().trim().optional(),
    role: z.string().trim().min(2, 'Vui lòng nhập vai trò / bộ môn'),
    subjects: z
        .union([z.array(z.string().trim().min(1)), z.string().trim()])
        .transform((val) =>
            Array.isArray(val)
                ? val
                : val
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
        ),
    phone: z.string().trim().min(6, 'Số điện thoại không hợp lệ'),
    email: z.string().trim().email('Email không hợp lệ'),
    sessionsTarget: z.coerce.number().int().min(1).default(16),
    ratePerSession: z.coerce.number().int().min(0).default(350000),
    todayShift: z.string().trim().optional().nullable(),
});

const updateTeacherSchema = createTeacherSchema.partial().extend({
    status: z.enum(['teaching', 'checked_in', 'pending', 'off']).optional(),
    sessionsDone: z.coerce.number().int().min(0).optional(),
    lateCount: z.coerce.number().int().min(0).optional(),
    leaveCount: z.coerce.number().int().min(0).optional(),
    rating: z.coerce.number().min(0).max(5).optional(),
});

const checkinSchema = z.object({
    date: z.string().optional(),
    checkinTime: z.string().trim().optional(),
    shift: z.string().trim().optional(),
    status: z.enum(['teaching', 'checked_in', 'late', 'off']).default('checked_in'),
    note: z.string().trim().optional().default(''),
});

function normalizeSubjects(value) {
    if (Array.isArray(value)) {
        return value.map((s) => String(s).trim()).filter(Boolean);
    }
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) {
                return parsed.map((s) => String(s).trim()).filter(Boolean);
            }
        } catch {
            return value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
        }
    }
    return [];
}

function formatTeacher(t) {
    return {
        id: t.id,
        name: t.name,
        shortName: t.shortName,
        role: t.role,
        subjects: normalizeSubjects(t.subjects),
        phone: t.phone,
        email: t.email,
        sessionsDone: t.sessionsDone,
        sessionsTarget: t.sessionsTarget,
        lateCount: t.lateCount,
        leaveCount: t.leaveCount,
        ratePerSession: t.ratePerSession,
        estimatedSalary: t.sessionsDone * t.ratePerSession,
        status: t.status,
        rating: t.rating,
        todayShift: t.todayShift || 'Chưa xếp ca',
        checkinTime: t.checkinTime || '—',
    };
}

router.get('/', async (req, res, next) => {
    try {
        const search = String(req.query.search || '').trim();
        const status = String(req.query.status || '').trim();

        const where = {
            ...(status && status !== 'all' ? { status } : {}),
        };

        const rows = await prisma.teacher.findMany({
            where,
            orderBy: { id: 'asc' },
        });

        const keyword = search.toLowerCase();
        const filteredRows = keyword
            ? rows.filter(
                  (t) =>
                      t.id.toLowerCase().includes(keyword) ||
                      t.name.toLowerCase().includes(keyword) ||
                      t.shortName.toLowerCase().includes(keyword) ||
                      t.role.toLowerCase().includes(keyword)
              )
            : rows;

        const teachers = filteredRows.map(formatTeacher);
        const done = teachers.reduce((s, t) => s + t.sessionsDone, 0);
        const target = teachers.reduce((s, t) => s + t.sessionsTarget, 0);
        const late = teachers.reduce((s, t) => s + t.lateCount, 0);
        const leave = teachers.reduce((s, t) => s + t.leaveCount, 0);

        res.json({
            totalCompletionRate: target > 0 ? Math.round((done / target) * 100) : 0,
            attendanceChart: [
                { name: 'Đúng giờ', value: Math.max(done - late, 0), color: '#0F4C5C' },
                { name: 'Đi muộn', value: late, color: '#F59E0B' },
                { name: 'Nghỉ phép', value: leave, color: '#94A3B8' },
            ],
            data: teachers,
        });
    } catch (err) {
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const teacher = await prisma.teacher.findUnique({
            where: { id: req.params.id },
            include: {
                classes: { select: { id: true, name: true, status: true, schedule: true } },
                checkins: { orderBy: { checkinDate: 'desc' }, take: 30 },
            },
        });
        if (!teacher) {
            throw new AppError(404, 'TEACHER_NOT_FOUND', `Không tìm thấy giáo viên ${req.params.id}`);
        }

        res.json({
            ...formatTeacher(teacher),
            classes: teacher.classes,
            checkins: teacher.checkins.map((c) => ({
                id: c.id,
                date: formatDateISO(c.checkinDate),
                checkinTime: c.checkinTime,
                shift: c.shift,
                status: c.status,
                note: c.note,
            })),
        });
    } catch (err) {
        next(err);
    }
});

router.post('/', validate(createTeacherSchema), async (req, res, next) => {
    try {
        const created = await prisma.$transaction(async (tx) => {
            const id = await generateNextId(tx, 'GV', { useAdvisoryLock: true });
            return tx.teacher.create({
                data: {
                    id,
                    name: req.body.name,
                    shortName: req.body.shortName || req.body.name,
                    role: req.body.role,
                    subjects: req.body.subjects,
                    phone: req.body.phone,
                    email: req.body.email.toLowerCase(),
                    sessionsTarget: req.body.sessionsTarget,
                    ratePerSession: req.body.ratePerSession,
                    todayShift: req.body.todayShift || 'Chưa xếp ca',
                    status: 'pending',
                },
            });
        });

        res.status(201).json(formatTeacher(created));
    } catch (err) {
        next(err);
    }
});

router.patch('/:id', validate(updateTeacherSchema), async (req, res, next) => {
    try {
        const existing = await prisma.teacher.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'TEACHER_NOT_FOUND', `Không tìm thấy giáo viên ${req.params.id}`);
        }

        const updated = await prisma.teacher.update({
            where: { id: req.params.id },
            data: {
                ...req.body,
                ...(req.body.email ? { email: req.body.email.toLowerCase() } : {}),
            },
        });

        res.json(formatTeacher(updated));
    } catch (err) {
        next(err);
    }
});

router.post('/:id/checkin', validate(checkinSchema), async (req, res, next) => {
    try {
        const teacherId = req.params.id;
        const checkinDate = req.body.date ? parseDateOnly(req.body.date) : todayDateOnly();
        if (!checkinDate) {
            throw new AppError(400, 'INVALID_DATE', 'Định dạng ngày chấm công không hợp lệ');
        }

        const checkinTime = req.body.checkinTime || currentTimeVN();

        const result = await prisma.$transaction(async (tx) => {
            const teacher = await tx.teacher.findUnique({ where: { id: teacherId } });
            if (!teacher) {
                throw new AppError(404, 'TEACHER_NOT_FOUND', `Không tìm thấy giáo viên ${teacherId}`);
            }

            const existingCheckin = await tx.teacherCheckin.findUnique({
                where: {
                    teacherId_checkinDate: { teacherId, checkinDate },
                },
            });
            if (existingCheckin) {
                throw new AppError(
                    409,
                    'ALREADY_CHECKED_IN',
                    `Giáo viên ${teacher.name} đã chấm công ngày ${formatDateISO(checkinDate)}`
                );
            }

            const checkin = await tx.teacherCheckin.create({
                data: {
                    teacherId,
                    checkinDate,
                    checkinTime,
                    shift: req.body.shift || teacher.todayShift,
                    status: req.body.status,
                    note: req.body.note,
                },
            });

            const updatedTeacher = await tx.teacher.update({
                where: { id: teacherId },
                data: {
                    status: req.body.status === 'late' ? 'checked_in' : req.body.status,
                    checkinTime,
                    sessionsDone: { increment: 1 },
                    ...(req.body.status === 'late' ? { lateCount: { increment: 1 } } : {}),
                },
            });

            return { teacher: updatedTeacher, checkin };
        });

        res.status(201).json({
            teacher: formatTeacher(result.teacher),
            checkin: {
                id: result.checkin.id,
                teacherId: result.checkin.teacherId,
                date: formatDateISO(result.checkin.checkinDate),
                checkinTime: result.checkin.checkinTime,
                shift: result.checkin.shift,
                status: result.checkin.status,
                note: result.checkin.note,
            },
        });
    } catch (err) {
        next(err);
    }
});

export default router;
