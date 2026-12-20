import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { generateNextId } from '../lib/id.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate, requireRole('admin', 'teacher'));

const createScheduleSchema = z.object({
    classId: z.string().trim().min(1, 'Vui lòng chọn lớp học'),
    teacherId: z.string().trim().optional(),
    day: z.enum(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']),
    shift: z.enum(['morning', 'afternoon', 'evening']),
    time: z.string().trim().min(3, 'Vui lòng nhập khung giờ học'),
    room: z.string().trim().min(1, 'Vui lòng nhập phòng học'),
    status: z.enum(['ongoing', 'upcoming', 'completed']).default('upcoming'),
});

const updateScheduleSchema = createScheduleSchema.partial();

function formatSlot(slot) {
    return {
        id: slot.id,
        day: slot.day,
        shift: slot.shift,
        time: slot.time,
        classId: slot.classId,
        className: slot.class?.name || '',
        teacherId: slot.teacherId,
        teacher: slot.teacher?.shortName || slot.teacher?.name || '',
        room: slot.room,
        students: slot.class?._count?.students ?? 0,
        maxStudents: slot.class?.maxStudents ?? 20,
        status: slot.status,
    };
}

router.get('/', async (req, res, next) => {
    try {
        const teacherId = String(req.query.teacherId || '').trim();
        const teacher = String(req.query.teacher || '').trim();
        const day = String(req.query.day || '').trim();
        const shift = String(req.query.shift || '').trim();
        const classId = String(req.query.classId || '').trim();

        const where = {
            ...(teacherId && teacherId !== 'all' ? { teacherId } : {}),
            ...(day && day !== 'all' ? { day } : {}),
            ...(shift && shift !== 'all' ? { shift } : {}),
            ...(classId && classId !== 'all' ? { classId } : {}),
        };

        const slots = await prisma.scheduleSlot.findMany({
            where,
            include: {
                class: {
                    include: { _count: { select: { students: true } } },
                },
                teacher: { select: { id: true, name: true, shortName: true } },
            },
            orderBy: { id: 'asc' },
        });

        const teacherKeyword = teacher && teacher !== 'all' ? teacher.toLowerCase() : '';
        const filteredSlots = teacherKeyword
            ? slots.filter(
                  (s) =>
                      (s.teacher?.shortName || '').toLowerCase() === teacherKeyword ||
                      (s.teacher?.name || '').toLowerCase().includes(teacherKeyword)
              )
            : slots;

        const data = filteredSlots.map(formatSlot);
        res.json({
            summary: {
                totalSessions: data.length,
                activeRooms: new Set(data.map((s) => s.room)).size,
            },
            data,
        });
    } catch (err) {
        next(err);
    }
});

router.post('/', requireRole('admin'), validate(createScheduleSchema), async (req, res, next) => {
    try {
        const cls = await prisma.class.findUnique({ where: { id: req.body.classId } });
        if (!cls) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${req.body.classId}`);
        }

        const resolvedTeacherId = req.body.teacherId || cls.teacherId;
        const teacher = await prisma.teacher.findUnique({ where: { id: resolvedTeacherId } });
        if (!teacher) {
            throw new AppError(404, 'TEACHER_NOT_FOUND', `Không tìm thấy giáo viên ${resolvedTeacherId}`);
        }

        const created = await prisma.$transaction(async (tx) => {
            const id = await generateNextId(tx, 'SK', { useAdvisoryLock: true });
            return tx.scheduleSlot.create({
                data: {
                    id,
                    classId: cls.id,
                    teacherId: resolvedTeacherId,
                    day: req.body.day,
                    shift: req.body.shift,
                    time: req.body.time,
                    room: req.body.room,
                    status: req.body.status,
                },
                include: {
                    class: { include: { _count: { select: { students: true } } } },
                    teacher: { select: { id: true, name: true, shortName: true } },
                },
            });
        });

        res.status(201).json(formatSlot(created));
    } catch (err) {
        next(err);
    }
});

router.patch('/:id', requireRole('admin'), validate(updateScheduleSchema), async (req, res, next) => {
    try {
        const existing = await prisma.scheduleSlot.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'SCHEDULE_NOT_FOUND', `Không tìm thấy lịch dạy ${req.params.id}`);
        }

        const updated = await prisma.scheduleSlot.update({
            where: { id: req.params.id },
            data: req.body,
            include: {
                class: { include: { _count: { select: { students: true } } } },
                teacher: { select: { id: true, name: true, shortName: true } },
            },
        });

        res.json(formatSlot(updated));
    } catch (err) {
        next(err);
    }
});

router.delete('/:id', requireRole('admin'), async (req, res, next) => {
    try {
        const existing = await prisma.scheduleSlot.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'SCHEDULE_NOT_FOUND', `Không tìm thấy lịch dạy ${req.params.id}`);
        }

        await prisma.scheduleSlot.delete({ where: { id: req.params.id } });
        res.json({ message: `Đã xóa lịch dạy ${req.params.id}`, id: req.params.id });
    } catch (err) {
        next(err);
    }
});

export default router;
