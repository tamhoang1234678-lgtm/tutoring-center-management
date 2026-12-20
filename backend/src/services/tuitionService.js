import prisma from '../lib/prisma.js';
import { allocateIdSequence } from '../lib/id.js';
import { formatDateISO, formatDateVN, todayDateOnly } from '../lib/date.js';
import { AppError } from '../middleware/errorHandler.js';

function deriveTuitionStatus(nextBalance, student) {
    if (nextBalance >= 0) return 'paid';
    if (student.tuitionStatus === 'overdue' || student.completedSessions >= student.totalSessions) {
        return 'overdue';
    }
    return 'pending';
}

export function formatTuitionAccount(student) {
    const remainingSessions = student.remainingSettled
        ? 0
        : Math.max(student.totalSessions - student.completedSessions, 0);

    return {
        id: student.id,
        name: student.name,
        classId: student.classId,
        className: student.class?.name || '',
        completedSessions: student.completedSessions,
        remainingSessions,
        totalSessions: student.totalSessions,
        feePerCycle: student.feePerCycle,
        balance: student.balance,
        tuitionStatus: student.tuitionStatus,
        tuitionDebt: student.balance < 0 ? Math.abs(student.balance) : 0,
        status: student.status,
        remainingSettled: student.remainingSettled,
        settledRemainingSessions: student.settledRemainingSessions,
    };
}

export function formatLedgerTransaction(tx) {
    return {
        id: tx.id,
        date: formatDateVN(tx.txDate),
        txDate: formatDateISO(tx.txDate),
        type: tx.type,
        direction: tx.direction,
        category: tx.category,
        title: tx.title,
        amount: tx.amount,
        balanceAfter: tx.balanceAfter,
        method: tx.method,
        note: tx.note,
        reason: tx.reason,
        studentId: tx.studentId,
        studentName: tx.student?.name || null,
        classId: tx.classId,
        className: tx.class?.name || null,
        createdById: tx.createdById,
        createdAt: tx.createdAt,
    };
}

/**
 * Thu học phí (dùng chung cho Admin `/api/tuition/payments` và Parent `/api/parent/children/:studentId/pay`).
 */
export async function recordPayment({
    studentId,
    mode = 'topup',
    amountPaid,
    method = 'Chuyển khoản',
    note = '',
    actorId = null,
    verifyParentId = null,
}) {
    return prisma.$transaction(async (tx) => {
        const student = await tx.student.findUnique({
            where: { id: studentId },
            include: { class: { select: { id: true, name: true } } },
        });

        if (!student) {
            throw new AppError(404, 'STUDENT_NOT_FOUND', `Không tìm thấy học viên ${studentId}`);
        }

        if (verifyParentId !== null && student.parentId !== verifyParentId) {
            throw new AppError(
                403,
                'FORBIDDEN',
                'Bạn không có quyền thanh toán học phí cho học viên này'
            );
        }

        if (mode === 'topup' && amountPaid <= 0) {
            throw new AppError(400, 'INVALID_AMOUNT', 'Số tiền nộp phải lớn hơn 0 ở chế độ trả nợ / nạp ví');
        }
        if (mode === 'cycle' && amountPaid < 0) {
            throw new AppError(400, 'INVALID_AMOUNT', 'Số tiền nộp không được âm');
        }

        const chargeAmount = mode === 'cycle' ? student.feePerCycle : 0;
        const balanceAfterCharge = student.balance - chargeAmount;
        const nextBalance = balanceAfterCharge + amountPaid;
        const nextTuitionStatus = deriveTuitionStatus(nextBalance, student);

        const nextGdId = await allocateIdSequence(tx, 'GD', { useAdvisoryLock: true });
        const txDate = todayDateOnly();
        const createdTransactions = [];

        if (mode === 'cycle') {
            const cycleTx = await tx.ledgerTransaction.create({
                data: {
                    id: nextGdId(),
                    txDate,
                    type: 'cycle_charge',
                    direction: 'adjustment',
                    category: 'Học phí',
                    title: `Phát sinh học phí khóa mới - ${student.name}`,
                    amount: chargeAmount,
                    balanceAfter: balanceAfterCharge,
                    method,
                    note: note || `Ghi nhận học phí kỳ mới (${chargeAmount.toLocaleString('vi-VN')}đ)`,
                    studentId: student.id,
                    classId: student.classId,
                    createdById: actorId,
                },
                include: {
                    student: { select: { name: true } },
                    class: { select: { name: true } },
                },
            });
            createdTransactions.push(cycleTx);
        }

        const paymentTx = await tx.ledgerTransaction.create({
            data: {
                id: nextGdId(),
                txDate,
                type: 'tuition_payment',
                direction: 'in',
                category: 'Học phí',
                title: `Thu học phí ${student.name}`,
                amount: amountPaid,
                balanceAfter: nextBalance,
                method,
                note:
                    note ||
                    (mode === 'cycle'
                        ? `Đóng khóa mới (${chargeAmount.toLocaleString('vi-VN')}đ)`
                        : 'Trả nợ / Nạp ví trả trước'),
                studentId: student.id,
                classId: student.classId,
                createdById: actorId,
            },
            include: {
                student: { select: { name: true } },
                class: { select: { name: true } },
            },
        });
        createdTransactions.push(paymentTx);

        const updatedStudent = await tx.student.update({
            where: { id: student.id },
            data: {
                balance: nextBalance,
                tuitionStatus: nextTuitionStatus,
            },
            include: { class: { select: { id: true, name: true } } },
        });

        return {
            student: formatTuitionAccount(updatedStudent),
            chargeAmount,
            amountPaid,
            balanceBefore: student.balance,
            balanceAfter: nextBalance,
            transactions: createdTransactions.map(formatLedgerTransaction),
        };
    });
}

/**
 * Hoàn phí nghỉ học hoặc Bảo lưu số dư (`POST /api/tuition/refund`).
 */
export async function processRefundOrReserve({
    studentId,
    action,
    paidRemainderConfirmed,
    method = 'Chuyển khoản',
    note = '',
    actorId = null,
}) {
    return prisma.$transaction(async (tx) => {
        const student = await tx.student.findUnique({
            where: { id: studentId },
            include: { class: { select: { id: true, name: true } } },
        });

        if (!student) {
            throw new AppError(404, 'STUDENT_NOT_FOUND', `Không tìm thấy học viên ${studentId}`);
        }

        if (student.status !== 'active' || student.remainingSettled === true) {
            throw new AppError(
                409,
                'ALREADY_SETTLED',
                'Học viên đã tất toán hoàn phí/bảo lưu hoặc không còn ở trạng thái đang học'
            );
        }

        const remainingSessions = Math.max(student.totalSessions - student.completedSessions, 0);
        const unusedFee =
            student.totalSessions > 0
                ? Math.round((student.feePerCycle * remainingSessions) / student.totalSessions)
                : 0;
        const finalRefundAmount = student.balance + unusedFee;

        const nextGdId = await allocateIdSequence(tx, 'GD', { useAdvisoryLock: true });
        const txDate = todayDateOnly();

        let nextBalance;
        let nextStatus;
        let nextTuitionStatus;
        let ledgerPayload;

        if (action === 'refund') {
            nextStatus = 'withdrawn';

            if (finalRefundAmount >= 0) {
                nextBalance = 0;
                nextTuitionStatus = 'paid';
                ledgerPayload = {
                    id: nextGdId(),
                    txDate,
                    type: 'refund',
                    direction: 'out',
                    category: 'Hoàn phí',
                    title: `Chi hoàn phí nghỉ học - ${student.name}`,
                    amount: finalRefundAmount,
                    balanceAfter: 0,
                    method,
                    note: note || `Hoàn phí nghỉ học (${remainingSessions} buổi chưa học)`,
                    studentId: student.id,
                    classId: student.classId,
                    createdById: actorId,
                };
            } else {
                if (typeof paidRemainderConfirmed !== 'boolean') {
                    throw new AppError(
                        400,
                        'PAID_REMAINDER_REQUIRED',
                        'Số tiền tất toán âm (còn nợ tồn), cần truyền trường paidRemainderConfirmed (true/false)',
                        {
                            remainingSessions,
                            unusedFee,
                            finalRefundAmount,
                            remainingDebt: Math.abs(finalRefundAmount),
                        }
                    );
                }

                const remainingDebt = Math.abs(finalRefundAmount);
                if (paidRemainderConfirmed) {
                    nextBalance = 0;
                    nextTuitionStatus = 'paid';
                    ledgerPayload = {
                        id: nextGdId(),
                        txDate,
                        type: 'tuition_payment',
                        direction: 'in',
                        category: 'Học phí',
                        title: `Thu nốt công nợ nghỉ học - ${student.name}`,
                        amount: remainingDebt,
                        balanceAfter: 0,
                        method,
                        note:
                            note ||
                            `Thu nốt công nợ ${remainingDebt.toLocaleString('vi-VN')}đ khi nghỉ học (cấn trừ ${remainingSessions} buổi chưa học)`,
                        studentId: student.id,
                        classId: student.classId,
                        createdById: actorId,
                    };
                } else {
                    // GIỮ NGUYÊN nợ tồn, không tự xóa nợ
                    nextBalance = finalRefundAmount;
                    nextTuitionStatus = 'overdue';
                    ledgerPayload = {
                        id: nextGdId(),
                        txDate,
                        type: 'adjustment',
                        direction: 'adjustment',
                        category: 'Chốt nợ nghỉ',
                        title: `Chốt nợ tồn nghỉ học - ${student.name}`,
                        amount: remainingDebt,
                        balanceAfter: finalRefundAmount,
                        method: null,
                        note:
                            note ||
                            `Chốt nợ tồn ${remainingDebt.toLocaleString('vi-VN')}đ khi nghỉ học (chưa thu, cấn trừ ${remainingSessions} buổi chưa học)`,
                        studentId: student.id,
                        classId: student.classId,
                        createdById: actorId,
                    };
                }
            }
        } else {
            // action === 'reserve'
            nextStatus = 'reserved';
            nextBalance = finalRefundAmount;
            nextTuitionStatus = finalRefundAmount >= 0 ? 'paid' : 'pending';
            ledgerPayload = {
                id: nextGdId(),
                txDate,
                type: 'reserve',
                direction: 'adjustment',
                category: 'Bảo lưu',
                title: `Bảo lưu học phí - ${student.name}`,
                amount: Math.abs(finalRefundAmount),
                balanceAfter: finalRefundAmount,
                method: null,
                note:
                    note ||
                    (finalRefundAmount >= 0
                        ? `Bảo lưu số dư +${finalRefundAmount.toLocaleString('vi-VN')}đ (${remainingSessions} buổi chưa học)`
                        : `Bảo lưu kèm nợ tồn ${Math.abs(finalRefundAmount).toLocaleString('vi-VN')}đ (${remainingSessions} buổi chưa học)`),
                studentId: student.id,
                classId: student.classId,
                createdById: actorId,
            };
        }

        const updatedStudent = await tx.student.update({
            where: { id: student.id },
            data: {
                balance: nextBalance,
                status: nextStatus,
                tuitionStatus: nextTuitionStatus,
                remainingSettled: true,
                settledRemainingSessions: remainingSessions,
            },
            include: { class: { select: { id: true, name: true } } },
        });

        const createdTx = await tx.ledgerTransaction.create({
            data: ledgerPayload,
            include: {
                student: { select: { name: true } },
                class: { select: { name: true } },
            },
        });

        return {
            student: formatTuitionAccount(updatedStudent),
            calculation: {
                remainingSessions,
                unusedFee,
                previousBalance: student.balance,
                finalRefundAmount,
            },
            transaction: formatLedgerTransaction(createdTx),
        };
    });
}

/**
 * Trừ buổi trung tâm nghỉ (`POST /api/tuition/class-cancel-credit`).
 */
export async function applyClassCancelCredit({
    classId,
    sessionsCount,
    reason = '',
    actorId = null,
}) {
    return prisma.$transaction(async (tx) => {
        const cls = await tx.class.findUnique({
            where: { id: classId },
            select: { id: true, name: true },
        });

        if (!cls) {
            throw new AppError(404, 'CLASS_NOT_FOUND', `Không tìm thấy lớp học ${classId}`);
        }

        const activeStudents = await tx.student.findMany({
            where: { classId, status: 'active' },
            include: { class: { select: { id: true, name: true } } },
            orderBy: { id: 'asc' },
        });

        if (activeStudents.length === 0) {
            return {
                classId: cls.id,
                className: cls.name,
                sessionsCount,
                reason: reason || null,
                affectedCount: 0,
                totalCredited: 0,
                transactions: [],
                accounts: [],
            };
        }

        const nextGdId = await allocateIdSequence(tx, 'GD', { useAdvisoryLock: true });
        const txDate = todayDateOnly();
        const trimmedReason = reason.trim();
        const reasonSuffix = trimmedReason ? ` • Lý do: ${trimmedReason}` : '';

        let totalCredited = 0;
        const transactions = [];
        const updatedAccounts = [];

        for (const s of activeStudents) {
            const credit =
                s.totalSessions > 0
                    ? Math.round((s.feePerCycle * sessionsCount) / s.totalSessions)
                    : 0;
            const nextBalance = s.balance + credit;
            const nextTuitionStatus = nextBalance >= 0 ? 'paid' : s.tuitionStatus;
            totalCredited += credit;

            const updated = await tx.student.update({
                where: { id: s.id },
                data: {
                    balance: nextBalance,
                    tuitionStatus: nextTuitionStatus,
                },
                include: { class: { select: { id: true, name: true } } },
            });

            const ledger = await tx.ledgerTransaction.create({
                data: {
                    id: nextGdId(),
                    txDate,
                    type: 'class_cancel_credit',
                    direction: 'adjustment',
                    category: 'Bù buổi nghỉ',
                    title: `Cộng bù ${sessionsCount} buổi nghỉ - ${s.name}`,
                    amount: credit,
                    balanceAfter: nextBalance,
                    method: null,
                    reason: trimmedReason || null,
                    note: `Cộng bù ${sessionsCount} buổi trung tâm nghỉ${reasonSuffix}`,
                    studentId: s.id,
                    classId: s.classId,
                    createdById: actorId,
                },
                include: {
                    student: { select: { name: true } },
                    class: { select: { name: true } },
                },
            });

            updatedAccounts.push(formatTuitionAccount(updated));
            transactions.push(formatLedgerTransaction(ledger));
        }

        return {
            classId: cls.id,
            className: cls.name,
            sessionsCount,
            reason: trimmedReason || null,
            affectedCount: updatedAccounts.length,
            totalCredited,
            accounts: updatedAccounts,
            transactions,
        };
    });
}
