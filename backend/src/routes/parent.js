import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { formatDateISO, formatDateVN } from '../lib/date.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordPayment } from '../services/tuitionService.js';

const router = Router();

// Chỉ tài khoản phụ huynh mới được gọi /api/parent/*
router.use(authenticate, requireRole('parent'));

const parentPaymentSchema = z.object({
    mode: z.enum(['cycle', 'topup']).default('topup'),
    amountPaid: z.coerce.number().int().min(0, 'Số tiền thanh toán phải là số nguyên không âm'),
    method: z.string().trim().optional().default('VietQR / Chuyển khoản'),
    note: z.string().trim().optional().default('Phụ huynh nộp học phí trực tuyến'),
});

function formatChildForParent(st) {
    const progressPercent =
        st.totalSessions > 0 ? Math.round((st.completedSessions / st.totalSessions) * 100) : 0;

    return {
        id: st.id,
        name: st.name,
        classId: st.classId,
        className: st.class?.name || '',
        teacherName: st.class?.teacher?.shortName || 'Giáo viên phụ trách',
        completedSessions: st.completedSessions,
        totalSessions: st.totalSessions,
        classSession: `Buổi ${st.completedSessions}/${st.totalSessions}`,
        progressPercent,
        attendanceRate: st.attendanceRate,
        avgScore: st.avgScore,
        feePerCycle: st.feePerCycle,
        balance: st.balance,
        tuitionStatus: st.tuitionStatus,
        status: st.status,
        sessionLogs: (st.attendanceRecords || []).map((rec, idx) => ({
            id: rec.sessionNumber ?? st.attendanceRecords.length - idx,
            date: formatDateVN(rec.sessionDate),
            dateIso: formatDateISO(rec.sessionDate),
            topic: rec.topic || 'Buổi học chính khóa',
            status: rec.status,
            note: rec.note,
        })),
        homeworkLogs: (st.submissions || []).map((sub) => ({
            id: sub.assignment.id,
            title: sub.assignment.title,
            dueDate: formatDateVN(sub.assignment.dueDate),
            status: sub.status,
            score: sub.score,
            comment: sub.comment,
        })),
        feedbacks: (st.feedbacks || []).map((fb) => ({
            id: fb.id,
            date: formatDateVN(fb.date),
            teacher: fb.teacher?.shortName || '',
            tag: fb.tag,
            tagType: fb.tagType,
            content: fb.content,
        })),
    };
}

const childInclude = {
    class: {
        include: {
            teacher: { select: { id: true, name: true, shortName: true } },
        },
    },
    attendanceRecords: { orderBy: { sessionDate: 'desc' }, take: 20 },
    submissions: {
        include: { assignment: true },
        orderBy: { assignment: { dueDate: 'desc' } },
    },
    feedbacks: {
        include: { teacher: { select: { id: true, shortName: true } } },
        orderBy: { date: 'desc' },
        take: 10,
    },
};

router.get('/children', async (req, res, next) => {
    try {
        const [children, setting] = await Promise.all([
            prisma.student.findMany({
                where: { parentId: req.user.id },
                include: childInclude,
                orderBy: { id: 'asc' },
            }),
            prisma.centerSetting.findUnique({ where: { id: 'default' } }),
        ]);

        res.json({
            parent: {
                id: req.user.id,
                name: req.user.name,
                email: req.user.email,
            },
            bankConfig: setting
                ? {
                      bankName: setting.bankName,
                      accountNumber: setting.accountNumber,
                      accountHolder: setting.accountHolder,
                  }
                : {
                      bankName: 'Vietcombank',
                      accountNumber: '0041000123456',
                      accountHolder: 'TUTOROS ACADEMY',
                  },
            children: children.map(formatChildForParent),
        });
    } catch (err) {
        next(err);
    }
});

router.get('/children/:studentId', async (req, res, next) => {
    try {
        const student = await prisma.student.findUnique({
            where: { id: req.params.studentId },
            include: childInclude,
        });

        if (!student) {
            throw new AppError(404, 'STUDENT_NOT_FOUND', `Không tìm thấy học viên ${req.params.studentId}`);
        }

        if (student.parentId !== req.user.id) {
            throw new AppError(
                403,
                'FORBIDDEN',
                'Bạn không có quyền xem thông tin của học viên này'
            );
        }

        res.json(formatChildForParent(student));
    } catch (err) {
        next(err);
    }
});

router.post(
    '/children/:studentId/pay',
    validate(parentPaymentSchema),
    async (req, res, next) => {
        try {
            const result = await recordPayment({
                studentId: req.params.studentId,
                mode: req.body.mode,
                amountPaid: req.body.amountPaid,
                method: req.body.method,
                note: req.body.note,
                actorId: req.user.id,
                verifyParentId: req.user.id,
            });
            res.status(201).json(result);
        } catch (err) {
            next(err);
        }
    }
);

export default router;
