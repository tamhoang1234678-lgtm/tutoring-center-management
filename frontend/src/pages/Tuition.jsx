import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    QrCode,
    Wallet,
    ArrowRightLeft,
    CheckCircle2,
    Search,
    RotateCcw,
    CalendarOff,
    X,
    History,
    Building2,
} from 'lucide-react';
import { tuitionApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';
import { formatVND } from '../utils/format';

function getSuggestedAmount(account, targetMode) {
    if (!account) return 0;
    if (targetMode === 'cycle') return account.feePerCycle;
    return account.balance < 0 ? Math.abs(account.balance) : 0;
}

const txTypeBadge = {
    tuition_payment: { label: 'Thu học phí', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    cycle_charge: { label: 'Phát sinh kỳ mới', className: 'bg-slate-100 text-slate-700 border-slate-200' },
    refund: { label: 'Chi hoàn phí', className: 'bg-amber-50 text-amber-800 border-amber-200' },
    reserve: { label: 'Bảo lưu ví', className: 'bg-sky-50 text-sky-700 border-sky-200' },
    adjustment: { label: 'Chốt nợ nghỉ', className: 'bg-rose-50 text-rose-700 border-rose-200' },
    class_cancel_credit: { label: 'Bù buổi nghỉ', className: 'bg-[#ECF3F1] text-[#0F4C5C] border-[#DCE8E5]' },
    expense: { label: 'Chi vận hành', className: 'bg-amber-50 text-amber-800 border-amber-200' },
    salary: { label: 'Lương GV', className: 'bg-amber-50 text-amber-800 border-amber-200' },
};

export default function Tuition() {
    const [accounts, setAccounts] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [bankConfig, setBankConfig] = useState({
        bankName: 'Vietcombank',
        accountNumber: '0041000123456',
        accountHolder: 'TUTOROS ACADEMY',
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedId, setSelectedId] = useState('');
    const [mode, setMode] = useState('cycle');
    const [paidInput, setPaidInput] = useState(0);
    const [notice, setNotice] = useState('');

    const [refundModalOpen, setRefundModalOpen] = useState(false);
    const [refundAction, setRefundAction] = useState('refund');
    const [debtSettledOnWithdraw, setDebtSettledOnWithdraw] = useState(false);

    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelClassId, setCancelClassId] = useState('');
    const [cancelSessions, setCancelSessions] = useState(1);
    const [cancelReason, setCancelReason] = useState('');

    const noticeTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
        };
    }, []);

    const showNotice = (text) => {
        setNotice(text);
        if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = setTimeout(() => setNotice(''), 5500);
    };

    const [reloadTick, setReloadTick] = useState(0);

    const loadData = useCallback(() => {
        setLoading(true);
        setError('');
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            tuitionApi.listAccounts(),
            tuitionApi.listTransactions({ limit: 50 }),
        ])
            .then(([accRes, txRes]) => {
                if (cancelled) return;
                const nextAccounts = accRes?.accounts || [];
                setAccounts(nextAccounts);
                if (accRes?.bankConfig) setBankConfig(accRes.bankConfig);

                const allTx = txRes?.transactions || [];
                setTransactions(allTx.filter((t) => Boolean(t.studentId)));
                setError('');

                setSelectedId((prev) => {
                    const chosen =
                        prev && nextAccounts.some((a) => a.id === prev)
                            ? nextAccounts.find((a) => a.id === prev)
                            : nextAccounts[0];
                    if (chosen && !prev) {
                        setPaidInput(getSuggestedAmount(chosen, 'cycle'));
                    }
                    return chosen?.id || '';
                });
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải dữ liệu học phí & công nợ.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [reloadTick]);

    const activeAccount = useMemo(
        () => accounts.find((a) => a.id === selectedId) || accounts[0] || null,
        [accounts, selectedId]
    );

    const availableClasses = useMemo(() => {
        const classMap = new Map();
        accounts.forEach((acc) => {
            if (!classMap.has(acc.classId)) {
                classMap.set(acc.classId, {
                    id: acc.classId,
                    name: acc.className,
                    activeCount: 0,
                });
            }
            if (acc.status === 'active') {
                classMap.get(acc.classId).activeCount += 1;
            }
        });
        return Array.from(classMap.values());
    }, [accounts]);

    const effectiveCancelClassId = cancelClassId || availableClasses[0]?.id || '';

    const filteredAccounts = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase();
        return accounts.filter(
            (a) =>
                !keyword ||
                a.name.toLowerCase().includes(keyword) ||
                a.id.toLowerCase().includes(keyword) ||
                a.className.toLowerCase().includes(keyword) ||
                a.classId.toLowerCase().includes(keyword)
        );
    }, [accounts, searchTerm]);

    const { totalActiveDebt, totalInactiveDebt, totalDebt, totalCredit } = useMemo(() => {
        let activeDebt = 0;
        let inactiveDebt = 0;
        let credit = 0;
        accounts.forEach((a) => {
            if (a.balance < 0) {
                if (a.status === 'active') activeDebt += Math.abs(a.balance);
                else inactiveDebt += Math.abs(a.balance);
            } else if (a.balance > 0) {
                credit += a.balance;
            }
        });
        return {
            totalActiveDebt: activeDebt,
            totalInactiveDebt: inactiveDebt,
            totalDebt: activeDebt + inactiveDebt,
            totalCredit: credit,
        };
    }, [accounts]);

    const presetAmounts = useMemo(() => {
        if (!activeAccount) return [1000000, 2000000, 3000000];
        const raw =
            mode === 'topup' && activeAccount.balance < 0
                ? [Math.abs(activeAccount.balance), 1000000, 2000000, activeAccount.feePerCycle, 3000000]
                : [1000000, 2000000, activeAccount.feePerCycle, 3000000];
        return Array.from(new Set(raw.filter((v) => v > 0)));
    }, [activeAccount, mode]);

    const handleSelectAccount = (acc) => {
        setSelectedId(acc.id);
        setPaidInput(getSuggestedAmount(acc, mode));
    };

    const handleChangeMode = (nextMode) => {
        setMode(nextMode);
        setPaidInput(getSuggestedAmount(activeAccount, nextMode));
    };

    const chargeAmount = activeAccount && mode === 'cycle' ? activeAccount.feePerCycle : 0;
    const numericPaid = Number(paidInput) || 0;
    const projectedBalance = (activeAccount?.balance || 0) - chargeAmount + numericPaid;

    const remainingSessions = activeAccount
        ? activeAccount.remainingSettled
            ? 0
            : Math.max(activeAccount.totalSessions - activeAccount.completedSessions, 0)
        : 0;
    const unusedFee =
        activeAccount && activeAccount.totalSessions > 0
            ? Math.round((activeAccount.feePerCycle * remainingSessions) / activeAccount.totalSessions)
            : 0;
    const avgUnitPrice =
        activeAccount && activeAccount.totalSessions > 0
            ? Math.round(activeAccount.feePerCycle / activeAccount.totalSessions)
            : 0;
    const finalRefundAmount = (activeAccount?.balance || 0) + unusedFee;

    const handleConfirmPayment = async (e) => {
        e.preventDefault();
        if (!activeAccount) return;
        const amountPaid = Number(paidInput) || 0;
        setSubmitting(true);
        setError('');
        try {
            const res = await tuitionApi.recordPayment({
                studentId: activeAccount.id,
                mode,
                amountPaid,
                method: 'Chuyển khoản',
            });
            const nextBalance = res.balanceAfter;
            const statusText =
                nextBalance < 0
                    ? `Còn nợ ${formatVND(nextBalance, { abs: true })} (chuyển kỳ sau)`
                    : nextBalance > 0
                        ? `Dư ví trả trước +${formatVND(nextBalance)} (tự trừ kỳ sau)`
                        : 'Đã tất toán cân bằng 0đ';
            showNotice(`Đã ghi nhận ${formatVND(amountPaid)} cho ${activeAccount.name}. ${statusText}.`);
            await loadData(true);
            setPaidInput(getSuggestedAmount(res.student, mode));
        } catch (err) {
            setError(err.message || 'Không thể ghi nhận thanh toán.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleOpenRefundModal = () => {
        if (!activeAccount || activeAccount.status !== 'active' || activeAccount.remainingSettled) return;
        setRefundAction('refund');
        setDebtSettledOnWithdraw(false);
        setRefundModalOpen(true);
    };

    const handleConfirmRefund = async (e) => {
        e.preventDefault();
        if (!activeAccount) return;
        setSubmitting(true);
        setError('');
        try {
            const payload = {
                studentId: activeAccount.id,
                action: refundAction,
                ...(finalRefundAmount < 0 ? { paidRemainderConfirmed: debtSettledOnWithdraw } : {}),
            };
            const res = await tuitionApi.processRefund(payload);
            setRefundModalOpen(false);
            showNotice(res?.transaction?.note || `Đã xử lý tất toán cho ${activeAccount.name}.`);
            await loadData(true);
        } catch (err) {
            setError(err.message || 'Không thể xử lý hoàn phí / bảo lưu.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleApplyClassRefund = async (e) => {
        e.preventDefault();
        if (!effectiveCancelClassId) return;
        setSubmitting(true);
        setError('');
        try {
            const res = await tuitionApi.applyClassCancelCredit({
                classId: effectiveCancelClassId,
                sessionsCount: Math.max(Number(cancelSessions) || 1, 1),
                reason: cancelReason.trim(),
            });
            showNotice(
                `Đã cộng bù ${res.sessionsCount} buổi nghỉ (tổng ${formatVND(res.totalCredited)}) cho ${res.affectedCount} học viên lớp ${res.className}.`
            );
            setCancelReason('');
            setCancelSessions(1);
            setCancelModalOpen(false);
            loadData();
        } catch (err) {
            setError(err.message || 'Không thể cộng bù buổi nghỉ.');
        } finally {
            setSubmitting(false);
        }
    };

    const isRefundDisabled =
        !activeAccount || activeAccount.status !== 'active' || activeAccount.remainingSettled;

    return (
        <div className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Học phí & Công nợ
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Đồng bộ tiến độ theo lớp • Thu trước, ghi nợ, hoàn phí nghỉ học & giảm trừ buổi trung tâm nghỉ
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setCancelModalOpen(true)}
                    disabled={availableClasses.length === 0}
                    className="inline-flex items-center gap-1.5 bg-white hover:bg-[#ECF3F1] disabled:opacity-50 text-[#0F4C5C] border border-[#DCE8E5] px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer"
                >
                    <CalendarOff size={15} />
                    Trừ buổi trung tâm nghỉ
                </button>
            </div>

            <ErrorBanner message={error} onRetry={() => loadData(true)} />

            {notice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                    <CheckCircle2 size={16} className="shrink-0" />
                    <span>{notice}</span>
                </div>
            )}

            {loading && accounts.length === 0 ? (
                <LoadingState message="Đang tải sổ theo dõi học phí & công nợ..." />
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-8 space-y-5">
                        <div className="bg-white rounded-xl border border-[#DCE8E5] overflow-hidden">
                            {/* Ledger Financial Summary Strip */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE8E5] border-b border-[#DCE8E5] bg-[#F4F8F7]/60 tabular-nums">
                                <div className="px-5 py-3.5">
                                    <div className="flex items-baseline justify-between gap-2">
                                        <span className="text-xs font-medium text-slate-500">Tổng công nợ cần thu</span>
                                        <span className="text-lg font-bold text-rose-700">{formatVND(totalDebt)}</span>
                                    </div>
                                    {totalInactiveDebt > 0 && (
                                        <p className="text-[11px] text-rose-600 mt-0.5 text-right">
                                            Đang học: {formatVND(totalActiveDebt)} • Nợ tồn đã nghỉ/bảo lưu: {formatVND(totalInactiveDebt)}
                                        </p>
                                    )}
                                </div>
                                <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                                    <span className="text-xs font-medium text-slate-500">Tổng ví trả trước</span>
                                    <span className="text-lg font-bold text-[#0F4C5C]">{formatVND(totalCredit)}</span>
                                </div>
                            </div>

                            <div className="p-4 border-b border-[#DCE8E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                                    Sổ theo dõi công nợ & ví học viên
                                </h2>
                                <div className="relative w-full sm:w-64">
                                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Tìm học viên, mã HV hoặc lớp..."
                                        className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="divide-y divide-[#DCE8E5] tabular-nums">
                                {filteredAccounts.map((acc) => {
                                    const isSelected = acc.id === activeAccount?.id;
                                    return (
                                        <div
                                            key={acc.id}
                                            onClick={() => handleSelectAccount(acc)}
                                            className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer ${
                                                isSelected ? 'bg-[#ECF3F1]' : 'hover:bg-[#F4F8F7]/70'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-semibold text-[#0F172A]">{acc.name}</span>
                                                    <span className="text-[11px] font-semibold text-slate-500">
                                                        {acc.id}
                                                    </span>
                                                    <span className="text-[11px] font-semibold bg-white border border-[#DCE8E5] text-[#0F4C5C] px-2 py-0.5 rounded-md">
                                                        Buổi {acc.completedSessions}/{acc.totalSessions}
                                                    </span>
                                                    {acc.status === 'withdrawn' && (
                                                        <span className="text-[11px] font-semibold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                                                            Đã nghỉ học
                                                        </span>
                                                    )}
                                                    {acc.status === 'reserved' && (
                                                        <span className="text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-md">
                                                            Đang bảo lưu
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    {acc.classId} • {acc.className} • Định mức: {formatVND(acc.feePerCycle)}/khóa
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                {acc.balance < 0 && (
                                                    <span className="inline-block text-xs font-bold bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-full">
                                                        {acc.status === 'withdrawn' ? 'Nợ tồn ' : 'Đang nợ '}
                                                        {formatVND(acc.balance, { abs: true })}
                                                    </span>
                                                )}
                                                {acc.balance > 0 && (
                                                    <span className="inline-block text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full">
                                                        Trả trước +{formatVND(acc.balance)}
                                                    </span>
                                                )}
                                                {acc.balance === 0 && (
                                                    <span className="inline-block text-xs font-semibold bg-slate-100 text-slate-600 px-3 py-1 rounded-full">
                                                        Cân bằng 0đ
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Audit Trail / Transaction History */}
                        <div className="bg-white rounded-xl border border-[#DCE8E5] overflow-hidden tabular-nums">
                            <div className="px-5 py-3.5 border-b border-[#DCE8E5] flex items-center justify-between">
                                <h2 className="font-serif text-base font-semibold text-[#0F172A] flex items-center gap-2">
                                    <History size={16} className="text-[#0F4C5C]" />
                                    Lịch sử giao dịch & điều chỉnh
                                </h2>
                                <span className="text-xs font-semibold bg-[#ECF3F1] text-[#0F4C5C] px-2.5 py-0.5 rounded-full">
                                    {transactions.length} giao dịch
                                </span>
                            </div>

                            {transactions.length === 0 ? (
                                <p className="px-5 py-6 text-xs text-slate-500 text-center">
                                    Chưa có giao dịch học phí nào được ghi nhận.
                                </p>
                            ) : (
                                <div className="divide-y divide-[#DCE8E5]">
                                    {transactions.map((tx) => {
                                        const badge = txTypeBadge[tx.type] || txTypeBadge.tuition_payment;
                                        const isOut =
                                            tx.direction === 'out' ||
                                            tx.type === 'cycle_charge' ||
                                            tx.type === 'adjustment';
                                        return (
                                            <div
                                                key={tx.id}
                                                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[#F4F8F7]/60"
                                            >
                                                <div className="space-y-0.5 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className={`px-2 py-0.5 rounded-md font-semibold border text-[11px] ${badge.className}`}>
                                                            {badge.label}
                                                        </span>
                                                        <span className="font-semibold text-[#0F172A]">
                                                            {tx.studentName || tx.title} ({tx.studentId})
                                                        </span>
                                                        {tx.classId && (
                                                            <span className="text-slate-400">• {tx.classId}</span>
                                                        )}
                                                    </div>
                                                    <p className="text-slate-600">{tx.note || tx.title}</p>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <p
                                                        className={`font-bold text-sm ${
                                                            isOut ? 'text-rose-700' : 'text-emerald-700'
                                                        }`}
                                                    >
                                                        {isOut ? '-' : '+'}
                                                        {formatVND(tx.amount, { abs: true })}
                                                    </p>
                                                    <p className="text-[11px] text-slate-500">
                                                        {tx.balanceAfter !== null && tx.balanceAfter !== undefined
                                                            ? `Số dư sau: ${tx.balanceAfter > 0 ? `+${formatVND(tx.balanceAfter)}` : formatVND(tx.balanceAfter)} • `
                                                            : ''}
                                                        {tx.date}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {activeAccount && (
                        <form
                            onSubmit={handleConfirmPayment}
                            className="xl:col-span-4 bg-white rounded-xl border border-[#DCE8E5] p-5 space-y-5 sticky top-20 tabular-nums"
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Quầy thu nhanh & VietQR
                                    </p>
                                    <h2 className="font-serif text-xl font-semibold text-[#0F172A] mt-0.5">
                                        {activeAccount.name}
                                    </h2>
                                </div>
                                <div className="p-2.5 rounded-xl bg-[#ECF3F1] text-[#0F4C5C]">
                                    <QrCode size={22} />
                                </div>
                            </div>

                            <div className="bg-[#0F4C5C] text-white rounded-xl p-4 space-y-1.5 text-sm">
                                <div className="flex justify-between text-white/75 text-xs">
                                    <span>Số dư hiện tại</span>
                                    <span className="flex items-center gap-1">
                                        <Wallet size={12} /> Buổi {activeAccount.completedSessions}/{activeAccount.totalSessions}
                                    </span>
                                </div>
                                <p className="text-2xl font-bold">
                                    {activeAccount.balance < 0
                                        ? `Nợ ${formatVND(activeAccount.balance, { abs: true })}`
                                        : activeAccount.balance > 0
                                            ? `Dư +${formatVND(activeAccount.balance)}`
                                            : '0đ'}
                                </p>
                            </div>

                            <div className="bg-[#F4F8F7] border border-[#DCE8E5] rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 text-slate-600">
                                <Building2 size={14} className="text-[#0F4C5C] shrink-0" />
                                <span className="truncate">
                                    CK: <strong className="text-[#0F172A]">{bankConfig.bankName}</strong> • {bankConfig.accountNumber} ({bankConfig.accountHolder})
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleChangeMode('cycle')}
                                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                        mode === 'cycle'
                                            ? 'bg-[#ECF3F1] border-[#0F4C5C] text-[#0F4C5C]'
                                            : 'border-[#DCE8E5] text-slate-600'
                                    }`}
                                >
                                    Đóng khóa mới
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleChangeMode('topup')}
                                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                        mode === 'topup'
                                            ? 'bg-[#ECF3F1] border-[#0F4C5C] text-[#0F4C5C]'
                                            : 'border-[#DCE8E5] text-slate-600'
                                    }`}
                                >
                                    Trả nợ / Nạp trước
                                </button>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Số tiền học viên thực nộp (VNĐ)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    step={1000}
                                    required
                                    value={paidInput}
                                    onChange={(e) => setPaidInput(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-base font-bold text-[#0F4C5C] rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                />
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {presetAmounts.map((preset) => {
                                        const isPayDebt =
                                            mode === 'topup' &&
                                            activeAccount.balance < 0 &&
                                            preset === Math.abs(activeAccount.balance);
                                        return (
                                            <button
                                                key={preset}
                                                type="button"
                                                onClick={() => setPaidInput(preset)}
                                                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#ECF3F1] hover:bg-[#DCE8E5] text-[#0F4C5C] cursor-pointer"
                                            >
                                                {isPayDebt
                                                    ? 'Trả hết nợ'
                                                    : preset >= 1000000
                                                        ? `${(preset / 1000000).toFixed(1)}tr`
                                                        : formatVND(preset)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="bg-[#F4F8F7] rounded-xl p-3.5 space-y-1.5 text-xs">
                                <p className="flex justify-between text-slate-600">
                                    <span>Phí kỳ này</span>
                                    <span className="font-semibold">{formatVND(chargeAmount)}</span>
                                </p>
                                <p className="flex justify-between text-slate-600">
                                    <span>Thực nộp</span>
                                    <span className="font-semibold text-emerald-700">+{formatVND(numericPaid)}</span>
                                </p>
                                <div className="border-t border-[#DCE8E5] pt-2 flex justify-between items-center font-bold text-sm">
                                    <span className="flex items-center gap-1 text-slate-700">
                                        <ArrowRightLeft size={13} /> Sau giao dịch
                                    </span>
                                    <span
                                        className={
                                            projectedBalance < 0
                                                ? 'text-red-700'
                                                : projectedBalance > 0
                                                    ? 'text-emerald-700'
                                                    : 'text-[#0F4C5C]'
                                        }
                                    >
                                        {projectedBalance < 0
                                            ? `Nợ ${formatVND(projectedBalance, { abs: true })}`
                                            : projectedBalance > 0
                                                ? `Trả trước +${formatVND(projectedBalance)}`
                                                : '0đ'}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A46] disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
                                >
                                    {submitting ? 'Đang xử lý...' : 'Xác nhận thu & Cập nhật số dư'}
                                </button>

                                {isRefundDisabled ? (
                                    <div className="w-full py-2.5 px-3 rounded-xl border border-[#DCE8E5] bg-[#F4F8F7] text-slate-600 font-medium text-xs text-center">
                                        {activeAccount.status === 'withdrawn'
                                            ? 'Đã tất toán nghỉ học — không thể hoàn phí lại'
                                            : 'Đã bảo lưu số dư — không thể tính hoàn phí lại'}
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleOpenRefundModal}
                                        className="w-full py-2 rounded-xl border border-amber-300 bg-[#FEF3C7]/60 hover:bg-[#FEF3C7] text-amber-900 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                                    >
                                        <RotateCcw size={14} />
                                        Nghỉ học / Bảo lưu & Hoàn tiền
                                    </button>
                                )}
                            </div>
                        </form>
                    )}
                </div>
            )}

            {refundModalOpen && activeAccount && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl tabular-nums">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                                Nghỉ học & Hoàn phí
                            </h2>
                            <button
                                type="button"
                                onClick={() => setRefundModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleConfirmRefund} className="p-6 space-y-4">
                            <p className="text-sm text-slate-600">
                                Học viên: <strong className="text-[#0F172A]">{activeAccount.name}</strong> ({activeAccount.className})
                            </p>

                            <div className="bg-[#F4F8F7] rounded-xl p-4 space-y-2 text-xs">
                                <p className="flex justify-between">
                                    <span className="text-slate-500">Số buổi chưa học</span>
                                    <span className="font-semibold text-[#0F172A]">
                                        {remainingSessions}/{activeAccount.totalSessions} buổi (~{formatVND(avgUnitPrice)}/buổi)
                                    </span>
                                </p>
                                <p className="flex justify-between">
                                    <span className="text-slate-500">Tiền các buổi chưa học</span>
                                    <span className="font-semibold text-emerald-700">+{formatVND(unusedFee)}</span>
                                </p>
                                <p className="flex justify-between">
                                    <span className="text-slate-500">Số dư ví hiện tại</span>
                                    <span
                                        className={`font-semibold ${
                                            activeAccount.balance < 0 ? 'text-red-700' : 'text-emerald-700'
                                        }`}
                                    >
                                        {activeAccount.balance > 0
                                            ? `+${formatVND(activeAccount.balance)}`
                                            : formatVND(activeAccount.balance)}
                                    </span>
                                </p>
                                <div className="border-t border-[#DCE8E5] pt-2 flex justify-between text-sm font-bold">
                                    <span>{finalRefundAmount >= 0 ? 'Tổng tiền hoàn lại' : 'Còn phải thu nốt'}</span>
                                    <span className={finalRefundAmount >= 0 ? 'text-[#0F4C5C]' : 'text-red-700'}>
                                        {formatVND(finalRefundAmount, { abs: true })}
                                    </span>
                                </div>
                            </div>

                            {finalRefundAmount < 0 && refundAction === 'refund' && (
                                <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 text-xs text-rose-900 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={debtSettledOnWithdraw}
                                        onChange={(e) => setDebtSettledOnWithdraw(e.target.checked)}
                                        className="mt-0.5 w-4 h-4 accent-[#0F4C5C] cursor-pointer shrink-0"
                                    />
                                    <span>
                                        <strong>Xác nhận phụ huynh đã nộp đủ phần còn thiếu</strong> ({formatVND(finalRefundAmount, { abs: true })}). Nếu chưa đánh dấu, hệ thống sẽ giữ nguyên nợ tồn sau khi chốt.
                                    </span>
                                </label>
                            )}

                            <div className="grid grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setRefundAction('refund')}
                                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                        refundAction === 'refund'
                                            ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                                            : 'border-[#DCE8E5] text-slate-600'
                                    }`}
                                >
                                    {finalRefundAmount >= 0
                                        ? 'Hoàn tiền mặt / CK'
                                        : debtSettledOnWithdraw
                                            ? 'Thu nốt & Cho nghỉ'
                                            : 'Chốt nợ & Cho nghỉ'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRefundAction('reserve')}
                                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                        refundAction === 'reserve'
                                            ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                                            : 'border-[#DCE8E5] text-slate-600'
                                    }`}
                                >
                                    {finalRefundAmount >= 0 ? 'Bảo lưu trong ví' : 'Ghi nợ & Bảo lưu'}
                                </button>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setRefundModalOpen(false)}
                                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-[#ECF3F1] rounded-xl cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 text-sm font-semibold bg-[#0F4C5C] disabled:opacity-60 text-white rounded-xl cursor-pointer"
                                >
                                    {submitting ? 'Đang xử lý...' : 'Xác nhận xử lý'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {cancelModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl tabular-nums">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                                Trừ tiền buổi trung tâm nghỉ
                            </h2>
                            <button
                                type="button"
                                onClick={() => setCancelModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleApplyClassRefund} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Chọn lớp bị nghỉ dạy
                                </label>
                                <select
                                    value={effectiveCancelClassId}
                                    onChange={(e) => setCancelClassId(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                >
                                    {availableClasses.map((cls) => (
                                        <option key={cls.id} value={cls.id}>
                                            {cls.id} — {cls.name} ({cls.activeCount} HV đang học)
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Số buổi trung tâm nghỉ
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={5}
                                    value={cancelSessions}
                                    onChange={(e) => setCancelSessions(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Lý do nghỉ (tùy chọn)
                                </label>
                                <input
                                    type="text"
                                    value={cancelReason}
                                    onChange={(e) => setCancelReason(e.target.value)}
                                    placeholder="Ví dụ: Nghỉ lễ, thời tiết xấu, giáo viên bận..."
                                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                />
                            </div>

                            <div className="bg-[#ECF3F1] rounded-xl p-3.5 text-xs text-[#0F4C5C]">
                                Hệ thống sẽ tính riêng mức bù theo <strong>học phí & số buổi của từng học viên</strong> đang học trong lớp và cộng thẳng vào số dư ví, đồng thời lưu vào lịch sử giao dịch.
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setCancelModalOpen(false)}
                                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-[#ECF3F1] rounded-xl cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 text-sm font-semibold bg-[#0F4C5C] disabled:opacity-60 text-white rounded-xl cursor-pointer"
                                >
                                    {submitting ? 'Đang xử lý...' : 'Cộng bù cho cả lớp'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
