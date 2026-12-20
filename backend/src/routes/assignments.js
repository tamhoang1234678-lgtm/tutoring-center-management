import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { generateNextId } from '../lib/id.js';
import { formatDateISO, formatDateVN, parseDateOnly } from '../lib/date.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate, requireRole('admin', 'teacher'));

const createAssignmentSchema = z.object({
    title: z.string().trim().min(2, 'Tiêu đề bài tập cần ít nhất 2 ký tự'),
    classId: z.string().trim().min(1, 'Vui lòng chọn lớp học'),
    dueDate: z.string().min(1, 'Vui lòng nhập hạn nộp'),
    status: z.enum(['open', 'grading', 'closed']).default('open'),
    description: z.string().trim().default(''),
});

const updateAssignmentSchema = z.object({
    title: z.string().trim().min(2).optional(),
    dueDate: z.string().optional(),
    status: z.enum(['open', 'grading', 'closed']).optional(),
    description: z.string().trim().optional(),
});

const upsertSubmissionSchema = z.object({
    status: z.enum(['submitted', 'graded', 'missing']),
    score: z.number().min(0).max(10).nullable().optional(),
    comment: z.string().trim().optional().default(''),
});

function formatAssignment(asg) {
    const submittedCount = (asg.submissions || []).filter((s) => s.status !== 'missing').length;
    const totalStudents = asg.class?._count?.students ?? (asg.submissions?.length || 0);

    return {
        id: asg.id,
        title: asg.title,
        classId: asg.classId,
        className: asg.class?.name || '',
        teacherId: asg.teacherId,
        teacher: asg.teacher?.shortName || asg.teacher?.name || '',
        dueDate: formatDateVN(asg.dueDate),
        dueDateIso: formatDateISO(asg.dueDate),
        submitted: submittedCount,
        total: Math.max(totalStudents, submittedCount),
        status: asg.status,
        description: asg.description,
        submissions: (asg.submissions || []).map((sub) => ({
            id: sub.id,
            studentId: sub.studentId,
            studentName: sub.student?.name || '',
            status: sub.status,
            score: sub.score,
            comment: sub.comment,
            submittedAt: sub.submittedAt,
        })),
    };
}

router.get('/', async (req, res, next) => {
    try {
        const classId = String(req.query.classId || '').trim();
        const status = String(req.query.status || '').trim();

        const where = {
            ...(classId && classId !== 'all' ? { classId } : {}),
            ...(status && status !== 'all' ? { status } : {}),
        };

        const rows = await prisma.assignment.findMany({
            where,
            include: {
                class: { include: { _count: { select: { students: true } } } },
                teacher: { select: { id: true, name: true, shortName: true } },
                submissions: {
                    include: { student: { select: { id: true, name: true } } },
                    orderBy: { studentId: 'asc' },
                },
            },
            orderBy: [{ dueDate: 'desc' }, { id: 'desc' }],
        });

        res.json({ data: rows.map(formatAssignment) });
    } catch (err) {
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const asg = await prisma.assignment.findUnique({
            where: { id: req.params.id },
            include: {
                class: { include: { _count: { select: { students: true } } } },
                teacher: { select: { id: true, name: true, shortName: true } },
                submissions: {
                    include: { student: { select: { id: true, name: true } } },
                    orderBy: { studentId: 'asc' },
                },
            },
        });

        if (!asg) {
            throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', `Không tìm thấy bài tập ${req.params.id}`);
        }

        res.json(formatAssignment(asg));
    } catch (err) {
        next(err);
    }
});

router.post('/', validate(createAssignmentSchema), async (req, res, next) => {
    try {
        const cls = await prisma.class.findUnique({ where: { id: req.body.classId } });
        if (!cls) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${req.body.classId}`);
        }

        const dueDate = parseDateOnly(req.body.dueDate);
        if (!dueDate) {
            throw new AppError(400, 'INVALID_DATE', 'Định dạng hạn nộp không hợp lệ (YYYY-MM-DD hoặc DD/MM/YYYY)');
        }

        const teacherId = req.user.teacherId || cls.teacherId;

        const created = await prisma.$transaction(async (tx) => {
            const id = await generateNextId(tx, 'BT', { useAdvisoryLock: true });
            return tx.assignment.create({
                data: {
                    id,
                    title: req.body.title,
                    classId: cls.id,
                    teacherId,
                    dueDate,
                    status: req.body.status,
                    description: req.body.description,
                },
                include: {
                    class: { include: { _count: { select: { students: true } } } },
                    teacher: { select: { id: true, name: true, shortName: true } },
                    submissions: { include: { student: { select: { id: true, name: true } } } },
                },
            });
        });

        res.status(201).json(formatAssignment(created));
    } catch (err) {
        next(err);
    }
});

router.patch('/:id', validate(updateAssignmentSchema), async (req, res, next) => {
    try {
        const existing = await prisma.assignment.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', `Không tìm thấy bài tập ${req.params.id}`);
        }

        const data = { ...req.body };
        if (req.body.dueDate !== undefined) {
            const parsed = parseDateOnly(req.body.dueDate);
            if (!parsed) {
                throw new AppError(400, 'INVALID_DATE', 'Định dạng hạn nộp không hợp lệ');
            }
            data.dueDate = parsed;
        }

        const updated = await prisma.assignment.update({
            where: { id: req.params.id },
            data,
            include: {
                class: { include: { _count: { select: { students: true } } } },
                teacher: { select: { id: true, name: true, shortName: true } },
                submissions: {
                    include: { student: { select: { id: true, name: true } } },
                    orderBy: { studentId: 'asc' },
                },
            },
        });

        res.json(formatAssignment(updated));
    } catch (err) {
        next(err);
    }
});

router.put(
    '/:id/submissions/:studentId',
    validate(upsertSubmissionSchema),
    async (req, res, next) => {
        try {
            const { id: assignmentId, studentId } = req.params;
            const [assignment, student] = await Promise.all([
                prisma.assignment.findUnique({ where: { id: assignmentId } }),
                prisma.student.findUnique({ where: { id: studentId } }),
            ]);

            if (!assignment) {
                throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', `Không tìm thấy bài tập ${assignmentId}`);
            }
            if (!student) {
                throw new AppError(404, 'STUDENT_NOT_FOUND', `Không tìm thấy học viên ${studentId}`);
            }

            const result = await prisma.$transaction(async (tx) => {
                const submission = await tx.submission.upsert({
                    where: {
                        assignmentId_studentId: { assignmentId, studentId },
                    },
                    update: {
                        status: req.body.status,
                        score: req.body.score ?? null,
                        comment: req.body.comment ?? '',
                        submittedAt: req.body.status === 'missing' ? null : new Date(),
                    },
                    create: {
                        assignmentId,
                        studentId,
                        status: req.body.status,
                        score: req.body.score ?? null,
                        comment: req.body.comment ?? '',
                        submittedAt: req.body.status === 'missing' ? null : new Date(),
                    },
                    include: { student: { select: { id: true, name: true } } },
                });

                const gradedSubs = await tx.submission.findMany({
                    where: { studentId, score: { not: null } },
                    select: { score: true },
                });

                if (gradedSubs.length > 0) {
                    const avg =
                        gradedSubs.reduce((sum, s) => sum + Number(s.score), 0) / gradedSubs.length;
                    await tx.student.update({
                        where: { id: studentId },
                        data: { avgScore: Number(avg.toFixed(1)) },
                    });
                }

                return submission;
            });

            res.json({
                id: result.id,
                assignmentId: result.assignmentId,
                studentId: result.studentId,
                studentName: result.student.name,
                status: result.status,
                score: result.score,
                comment: result.comment,
                submittedAt: result.submittedAt,
            });
        } catch (err) {
            next(err);
        }
    }
);

router.delete('/:id', async (req, res, next) => {
    try {
        const existing = await prisma.assignment.findUnique({ where: { id: req.params.id } });
        if (!existing) {
            throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', `Không tìm thấy bài tập ${req.params.id}`);
        }
        await prisma.assignment.delete({ where: { id: req.params.id } });
        res.json({ message: `Đã xóa bài tập ${req.params.id}`, id: req.params.id });
    } catch (err) {
        next(err);
    }
});

export default router;
