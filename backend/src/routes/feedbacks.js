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

const TAG_TYPE_MAP = {
    'Tích cực': 'positive',
    'Xuất sắc': 'positive',
    'Cần lưu ý': 'warning',
};

const createFeedbackSchema = z.object({
    studentId: z.string().trim().min(1, 'Vui lòng chọn học viên'),
    classId: z.string().trim().optional(),
    tag: z.string().trim().min(1).default('Tích cực'),
    tagType: z.enum(['positive', 'warning']).optional(),
    content: z.string().trim().min(3, 'Nội dung nhận xét cần ít nhất 3 ký tự'),
    date: z.string().optional(),
});

function formatFeedback(fb) {
    return {
        id: fb.id,
        studentId: fb.studentId,
        studentName: fb.student?.name || '',
        classId: fb.classId,
        className: fb.class?.name || '',
        teacherId: fb.teacherId,
        teacher: fb.teacher?.shortName || fb.teacher?.name || '',
        date: formatDateVN(fb.date),
        dateIso: formatDateISO(fb.date),
        tag: fb.tag,
        tagType: fb.tagType,
        content: fb.content,
    };
}

router.get('/', async (req, res, next) => {
    try {
        const classId = String(req.query.classId || '').trim();
        const studentId = String(req.query.studentId || '').trim();
        const tagType = String(req.query.tagType || '').trim();

        const where = {
            ...(classId && classId !== 'all' ? { classId } : {}),
            ...(studentId && studentId !== 'all' ? { studentId } : {}),
            ...(tagType && tagType !== 'all' ? { tagType } : {}),
        };

        const rows = await prisma.feedback.findMany({
            where,
            include: {
                student: { select: { id: true, name: true } },
                class: { select: { id: true, name: true } },
                teacher: { select: { id: true, name: true, shortName: true } },
            },
            orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        });

        res.json({ data: rows.map(formatFeedback) });
    } catch (err) {
        next(err);
    }
});

router.post('/', validate(createFeedbackSchema), async (req, res, next) => {
    try {
        const student = await prisma.student.findUnique({
            where: { id: req.body.studentId },
            include: { class: true },
        });
        if (!student) {
            throw new AppError(404, 'STUDENT_NOT_FOUND', `Không tìm thấy học viên ${req.body.studentId}`);
        }

        const classId = req.body.classId || student.classId;
        const cls = await prisma.class.findUnique({ where: { id: classId } });
        if (!cls) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${classId}`);
        }

        const teacherId = req.user.teacherId || cls.teacherId;
        const date = req.body.date ? parseDateOnly(req.body.date) : todayDateOnly();
        if (!date) {
            throw new AppError(400, 'INVALID_DATE', 'Định dạng ngày nhận xét không hợp lệ');
        }

        const tagType = req.body.tagType || TAG_TYPE_MAP[req.body.tag] || 'positive';

        const created = await prisma.$transaction(async (tx) => {
            const id = await generateNextId(tx, 'NX', { useAdvisoryLock: true });
            return tx.feedback.create({
                data: {
                    id,
                    studentId: student.id,
                    classId: cls.id,
                    teacherId,
                    date,
                    tag: req.body.tag,
                    tagType,
                    content: req.body.content,
                },
                include: {
                    student: { select: { id: true, name: true } },
                    class: { select: { id: true, name: true } },
                    teacher: { select: { id: true, name: true, shortName: true } },
                },
            });
        });

        res.status(201).json(formatFeedback(created));
    } catch (err) {
        next(err);
    }
});

router.delete('/:id', async (req, res, next) => {
    try {
        const existing = await prisma.feedback.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'FEEDBACK_NOT_FOUND', `Không tìm thấy nhận xét ${req.params.id}`);
        }

        await prisma.feedback.delete({ where: { id: req.params.id } });
        res.json({ message: `Đã xóa nhận xét ${req.params.id}`, id: req.params.id });
    } catch (err) {
        next(err);
    }
});

export default router;
