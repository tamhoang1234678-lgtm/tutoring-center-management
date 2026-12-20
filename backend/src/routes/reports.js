import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { generateNextId } from '../lib/id.js';
import { formatDateISO, formatDateVN, parseDateOnly, todayDateOnly } from '../lib/date.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Chỉ Admin được phép xem báo cáo doanh thu và ghi sổ cái thu/chi trung tâm
router.use(authenticate, requireRole('admin'));

const SUBJECT_COLORS = {
    'Toán học': '#0F4C5C',
    'Tiếng Anh': '#1F6E7A',
    'Tin học': '#F59E0B',
    'Vật lý': '#64748B',
};
const FALLBACK_COLORS = ['#0F4C5C', '#1F6E7A', '#F59E0B', '#64748B', '#0EA5E9', '#10B981'];

const createLedgerSchema = z.object({
    txDate: z.string().optional(),
    type: z.enum(['expense', 'salary', 'adjustment']).default('expense'),
    direction: z.enum(['in', 'out']),
    category: z.string().trim().min(1, 'Vui lòng nhập danh mục'),
    title: z.string().trim().min(2, 'Vui lòng nhập tiêu đề giao dịch'),
    amount: z.coerce.number().int().positive('Số tiền phải lớn hơn 0'),
    method: z.string().trim().optional().default('Chuyển khoản'),
    note: z.string().trim().optional().default(''),
    classId: z.string().trim().optional().nullable(),
});

function toMillions(vnd) {
    return Number((vnd / 1_000_000).toFixed(1));
}

function getTrailingMonthKeys(anchorYear, anchorMonth, count) {
    const keys = [];
    for (let i = count - 1; i >= 0; i -= 1) {
        const d = new Date(Date.UTC(anchorYear, anchorMonth - 1 - i, 1));
        const y = d.getUTCFullYear();
        const m = d.getUTCMonth() + 1;
        keys.push({
            key: `${y}-${String(m).padStart(2, '0')}`,
            year: y,
            monthNum: m,
            label: `T${m}`,
        });
    }
    return keys;
}

router.get('/', async (req, res, next) => {
    try {
        const period = String(req.query.period || '6m').trim();
        const ledgerType = String(req.query.ledgerType || 'all').trim();

        if (!['3m', '6m', '1y'].includes(period)) {
            throw new AppError(
                400,
                'INVALID_PERIOD',
                'Tham số period chỉ chấp nhận một trong các giá trị: 3m, 6m, 1y'
            );
        }

        const [transactions, classes, students] = await Promise.all([
            prisma.ledgerTransaction.findMany({
                include: {
                    class: { select: { id: true, name: true, subject: true } },
                    student: { select: { id: true, name: true } },
                },
                orderBy: [{ txDate: 'desc' }, { createdAt: 'desc' }],
            }),
            prisma.class.findMany({
                orderBy: { id: 'asc' },
            }),
            prisma.student.findMany({
                select: { id: true, classId: true, balance: true, status: true },
            }),
        ]);

        // Anchor 12-month window at latest transaction date (or today if DB has no transactions)
        const anchorDate =
            transactions.length > 0 ? new Date(transactions[0].txDate) : todayDateOnly();
        const anchorYear = anchorDate.getUTCFullYear();
        const anchorMonth = anchorDate.getUTCMonth() + 1;

        const all12Months = getTrailingMonthKeys(anchorYear, anchorMonth, 12);
        const monthlyAgg = new Map(
            all12Months.map((m) => [
                m.key,
                {
                    key: m.key,
                    month: m.label,
                    year: m.year,
                    revenueVnd: 0,
                    expenseVnd: 0,
                },
            ])
        );

        for (const tx of transactions) {
            const d = new Date(tx.txDate);
            const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
            const bucket = monthlyAgg.get(key);
            if (!bucket) continue;
            if (tx.direction === 'in') bucket.revenueVnd += tx.amount;
            else if (tx.direction === 'out') bucket.expenseVnd += tx.amount;
        }

        const fullTrend = all12Months.map((m) => {
            const bucket = monthlyAgg.get(m.key);
            const profitVnd = bucket.revenueVnd - bucket.expenseVnd;
            return {
                key: bucket.key,
                month: bucket.month,
                year: bucket.year,
                revenue: toMillions(bucket.revenueVnd),
                expense: toMillions(bucket.expenseVnd),
                profit: toMillions(profitVnd),
                revenueVnd: bucket.revenueVnd,
                expenseVnd: bucket.expenseVnd,
                profitVnd,
            };
        });

        let selectedTrend;
        let currentForGrowth;
        let prevForGrowth;

        if (period === '3m') {
            selectedTrend = fullTrend.slice(-3);
            currentForGrowth = selectedTrend;
            prevForGrowth = fullTrend.slice(-6, -3);
        } else if (period === '6m') {
            selectedTrend = fullTrend.slice(-6);
            currentForGrowth = selectedTrend;
            prevForGrowth = fullTrend.slice(0, 6);
        } else {
            selectedTrend = fullTrend;
            currentForGrowth = fullTrend.slice(-6);
            prevForGrowth = fullTrend.slice(0, 6);
        }

        const selectedKeySet = new Set(selectedTrend.map((m) => m.key));

        const totalRevenueVnd = selectedTrend.reduce((s, m) => s + m.revenueVnd, 0);
        const totalExpenseVnd = selectedTrend.reduce((s, m) => s + m.expenseVnd, 0);
        const totalProfitVnd = totalRevenueVnd - totalExpenseVnd;

        const profitMargin =
            totalRevenueVnd > 0 ? Number(((totalProfitVnd / totalRevenueVnd) * 100).toFixed(1)) : 0;

        const curProfit = currentForGrowth.reduce((s, m) => s + m.profitVnd, 0);
        const prevProfit = prevForGrowth.reduce((s, m) => s + m.profitVnd, 0);
        const profitGrowth =
            prevProfit !== 0
                ? Number((((curProfit - prevProfit) / Math.abs(prevProfit)) * 100).toFixed(1))
                : 0;

        // bySubject: sum revenue (direction === 'in') within selected period grouped by Class.subject
        const subjectMap = new Map();
        const classCollectedMap = new Map();

        for (const tx of transactions) {
            if (tx.direction !== 'in') continue;
            const d = new Date(tx.txDate);
            const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
            if (!selectedKeySet.has(key)) continue;

            const subject = tx.class?.subject || 'Khác';
            subjectMap.set(subject, (subjectMap.get(subject) || 0) + tx.amount);

            if (tx.classId) {
                classCollectedMap.set(tx.classId, (classCollectedMap.get(tx.classId) || 0) + tx.amount);
            }
        }

        const totalSubjectRevenueVnd = Array.from(subjectMap.values()).reduce((s, v) => s + v, 0);
        const bySubject = Array.from(subjectMap.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([subject, amountVnd], idx) => ({
                subject,
                amount: toMillions(amountVnd),
                amountVnd,
                percent:
                    totalSubjectRevenueVnd > 0
                        ? Math.round((amountVnd / totalSubjectRevenueVnd) * 100)
                        : 0,
                color: SUBJECT_COLORS[subject] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
            }));

        // byClass: collected in selected period vs current student debt per class
        const classDebtMap = new Map();
        for (const st of students) {
            if (st.balance < 0) {
                classDebtMap.set(st.classId, (classDebtMap.get(st.classId) || 0) + Math.abs(st.balance));
            }
        }

        const byClass = classes.map((cls) => {
            const collectedVnd = classCollectedMap.get(cls.id) || 0;
            const debtVnd = classDebtMap.get(cls.id) || 0;
            return {
                classId: cls.id,
                name: cls.name,
                subject: cls.subject,
                collected: toMillions(collectedVnd),
                collectedVnd,
                debt: toMillions(debtVnd),
                debtVnd,
            };
        });

        // Recent cashflow ledger (in/out)
        const cashflowEntries = transactions
            .filter((tx) => {
                if (ledgerType === 'in') return tx.direction === 'in';
                if (ledgerType === 'out') return tx.direction === 'out';
                return tx.direction === 'in' || tx.direction === 'out';
            })
            .slice(0, 20)
            .map((tx) => ({
                id: tx.id,
                date: formatDateVN(tx.txDate),
                txDate: formatDateISO(tx.txDate),
                title: tx.title,
                category: tx.category,
                type: tx.direction, // 'in' | 'out' matching Reports.jsx
                txType: tx.type,
                amount: tx.amount,
                method: tx.method,
                note: tx.note,
            }));

        res.json({
            period,
            summary: {
                totalRevenue: toMillions(totalRevenueVnd),
                totalExpense: toMillions(totalExpenseVnd),
                totalProfit: toMillions(totalProfitVnd),
                totalRevenueVnd,
                totalExpenseVnd,
                totalProfitVnd,
                profitMargin,
                profitGrowth,
            },
            monthlyTrend: selectedTrend,
            bySubject,
            byClass,
            ledger: cashflowEntries,
        });
    } catch (err) {
        next(err);
    }
});

router.post('/ledger', validate(createLedgerSchema), async (req, res, next) => {
    try {
        const txDate = req.body.txDate ? parseDateOnly(req.body.txDate) : todayDateOnly();
        if (!txDate) {
            throw new AppError(400, 'INVALID_DATE', 'Định dạng ngày giao dịch không hợp lệ');
        }

        const created = await prisma.$transaction(async (tx) => {
            const id = await generateNextId(tx, 'GD', { useAdvisoryLock: true });
            return tx.ledgerTransaction.create({
                data: {
                    id,
                    txDate,
                    type: req.body.type,
                    direction: req.body.direction,
                    category: req.body.category,
                    title: req.body.title,
                    amount: req.body.amount,
                    balanceAfter: null,
                    method: req.body.method,
                    note: req.body.note,
                    classId: req.body.classId || null,
                    createdById: req.user.id,
                },
            });
        });

        res.status(201).json({
            id: created.id,
            date: formatDateVN(created.txDate),
            txDate: formatDateISO(created.txDate),
            title: created.title,
            category: created.category,
            type: created.direction,
            txType: created.type,
            amount: created.amount,
            method: created.method,
            note: created.note,
        });
    } catch (err) {
        next(err);
    }
});

export default router;
