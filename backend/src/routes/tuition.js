import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
    applyClassCancelCredit,
    formatLedgerTransaction,
    formatTuitionAccount,
    processRefundOrReserve,
    recordPayment,
} from '../services/tuitionService.js';

const router = Router();

// Chỉ Admin mới được phép truy cập phân hệ Học phí & Công nợ
router.use(authenticate, requireRole('admin'));

const paymentSchema = z.object({
    studentId: z.string().trim().min(1, 'Vui lòng chọn học viên'),
    mode: z.enum(['cycle', 'topup']),
    amountPaid: z.coerce.number().int().min(0, 'Số tiền thực nộp phải là số nguyên không âm'),
    method: z.string().trim().optional().default('Chuyển khoản'),
    note: z.string().trim().optional().default(''),
});

const refundSchema = z.object({
    studentId: z.string().trim().min(1, 'Vui lòng chọn học viên'),
    action: z.enum(['refund', 'reserve']),
    paidRemainderConfirmed: z.boolean().optional(),
    method: z.string().trim().optional().default('Chuyển khoản'),
    note: z.string().trim().optional().default(''),
});

const classCancelCreditSchema = z.object({
    classId: z.string().trim().min(1, 'Vui lòng chọn lớp học'),
    sessionsCount: z.coerce.number().int().min(1, 'Số buổi nghỉ phải >= 1').max(50),
    reason: z.string().trim().optional().default(''),
});

router.get('/accounts', async (req, res, next) => {
    try {
        const search = String(req.query.search || '').trim();
        const status = String(req.query.status || '').trim();
        const classId = String(req.query.classId || '').trim();

        const where = {
            ...(status && status !== 'all' ? { status } : {}),
            ...(classId && classId !== 'all' ? { classId } : {}),
        };

        const [allStudents, setting] = await Promise.all([
            prisma.student.findMany({
                where,
                include: { class: { select: { id: true, name: true } } },
                orderBy: { id: 'asc' },
            }),
            prisma.centerSetting.findUnique({ where: { id: 'default' } }),
        ]);

        const keyword = search.toLowerCase();
        const students = keyword
            ? allStudents.filter(
                  (s) =>
                      s.id.toLowerCase().includes(keyword) ||
                      s.name.toLowerCase().includes(keyword) ||
                      s.classId.toLowerCase().includes(keyword) ||
                      (s.class?.name || '').toLowerCase().includes(keyword)
              )
            : allStudents;

        const accounts = students.map(formatTuitionAccount);

        let totalActiveDebt = 0;
        let totalInactiveDebt = 0;
        let totalCredit = 0;
        for (const a of accounts) {
            if (a.balance < 0) {
                if (a.status === 'active') totalActiveDebt += Math.abs(a.balance);
                else totalInactiveDebt += Math.abs(a.balance);
            } else if (a.balance > 0) {
                totalCredit += a.balance;
            }
        }

        res.json({
            summary: {
                totalActiveDebt,
                totalInactiveDebt,
                totalDebt: totalActiveDebt + totalInactiveDebt,
                totalCredit,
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
            accounts,
        });
    } catch (err) {
        next(err);
    }
});

router.get('/transactions', async (req, res, next) => {
    try {
        const studentId = String(req.query.studentId || '').trim();
        const classId = String(req.query.classId || '').trim();
        const type = String(req.query.type || '').trim();
        const direction = String(req.query.direction || '').trim();
        const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);

        const where = {
            ...(studentId ? { studentId } : {}),
            ...(classId ? { classId } : {}),
            ...(type && type !== 'all' ? { type } : {}),
            ...(direction && direction !== 'all' ? { direction } : {}),
        };

        const rows = await prisma.ledgerTransaction.findMany({
            where,
            include: {
                student: { select: { name: true } },
                class: { select: { name: true } },
            },
            orderBy: [{ txDate: 'desc' }, { createdAt: 'desc' }],
            take: limit,
        });

        res.json({
            count: rows.length,
            transactions: rows.map(formatLedgerTransaction),
        });
    } catch (err) {
        next(err);
    }
});

router.post('/payments', validate(paymentSchema), async (req, res, next) => {
    try {
        const result = await recordPayment({
            ...req.body,
            actorId: req.user.id,
        });
        res.status(201).json(result);
    } catch (err) {
        next(err);
    }
});

router.post('/refund', validate(refundSchema), async (req, res, next) => {
    try {
        const result = await processRefundOrReserve({
            ...req.body,
            actorId: req.user.id,
        });
        res.json(result);
    } catch (err) {
        next(err);
    }
});

router.post('/class-cancel-credit', validate(classCancelCreditSchema), async (req, res, next) => {
    try {
        const result = await applyClassCancelCredit({
            ...req.body,
            actorId: req.user.id,
        });
        res.json(result);
    } catch (err) {
        next(err);
    }
});

export default router;
