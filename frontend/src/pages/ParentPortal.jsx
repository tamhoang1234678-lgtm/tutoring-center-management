import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    CheckCircle2,
    Clock,
    BookOpen,
    Wallet,
    QrCode,
    ArrowRightLeft,
    Calendar,
    Award,
    Users,
    Building2,
} from 'lucide-react';
import { parentApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';
import { formatVND } from '../utils/format';

export default function ParentPortal({ user }) {
    const [childrenList, setChildrenList] = useState([]);
    const [bankConfig, setBankConfig] = useState(null);
    const [selectedChildId, setSelectedChildId] = useState('');
    const [payAmount, setPayAmount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const noticeTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
        };
    }, []);

    const [reloadTick, setReloadTick] = useState(0);

    const loadChildren = useCallback(() => {
        setLoading(true);
        setError('');
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        parentApi
            .listChildren()
            .then((res) => {
                if (cancelled) return;
                const list = res?.children || [];
                setChildrenList(list);
                if (res?.bankConfig) setBankConfig(res.bankConfig);
                setError('');

                setSelectedChildId((prev) => {
                    const chosen =
                        prev && list.some((c) => c.id === prev)
                            ? list.find((c) => c.id === prev)
                            : list[0];
                    if (chosen) {
                        setPayAmount(chosen.balance < 0 ? Math.abs(chosen.balance) : chosen.feePerCycle);
                    }
                    return chosen?.id || '';
                });
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải thông tin học tập của học viên.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [reloadTick]);

    const activeChild = useMemo(
        () => childrenList.find((c) => c.id === selectedChildId) || childrenList[0] || null,
        [childrenList, selectedChildId]
    );

    const presetAmounts = useMemo(() => {
        if (!activeChild) return [];
        const raw = [
            ...(activeChild.balance < 0 ? [Math.abs(activeChild.balance)] : []),
            1000000,
            activeChild.feePerCycle,
            3000000,
        ];
        return Array.from(new Set(raw.filter((v) => v > 0)));
    }, [activeChild]);

    const handleSelectChild = (child) => {
        setSelectedChildId(child.id);
        setPayAmount(child.balance < 0 ? Math.abs(child.balance) : child.feePerCycle);
        setNotice('');
    };

    const projectedBalance = (activeChild?.balance || 0) + (Number(payAmount) || 0);

    const handlePayTuition = async (e) => {
        e.preventDefault();
        if (!activeChild) return;
        const amount = Number(payAmount) || 0;
        if (amount <= 0) return;

        setSubmitting(true);
        setError('');
        try {
            const res = await parentApi.payTuition(activeChild.id, {
                mode: 'topup',
                amountPaid: amount,
                method: 'VietQR / Chuyển khoản',
                note: 'Phụ huynh nộp học phí trực tuyến',
            });
            const nextBalance = res.balanceAfter;
            const detail =
                nextBalance < 0
                    ? `Còn nợ: ${formatVND(nextBalance, { abs: true })} (cộng dồn kỳ sau)`
                    : nextBalance > 0
                        ? `Ví trả trước: +${formatVND(nextBalance)} (tự trừ kỳ sau)`
                        : 'Đã tất toán cân bằng 0đ';

            setNotice(`Thanh toán thành công ${formatVND(amount)} cho ${activeChild.name}. ${detail}.`);
            if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
            noticeTimerRef.current = setTimeout(() => setNotice(''), 5000);
            await loadChildren(true);
        } catch (err) {
            setError(err.message || 'Thanh toán thất bại. Vui lòng thử lại.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading && childrenList.length === 0) {
        return <LoadingState message="Đang tải cổng thông tin phụ huynh..." />;
    }

    if (!activeChild) {
        return (
            <div className="space-y-4">
                <ErrorBanner message={error} onRetry={() => loadChildren(false)} />
                <div className="bg-white rounded-xl border border-[#DCE8E5] p-8 text-center text-sm text-slate-600">
                    Tài khoản phụ huynh chưa được liên kết với học viên nào.
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <ErrorBanner message={error} onRetry={() => loadChildren(true)} />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <Users size={16} className="text-[#0F4C5C]" />
                    <span>Chọn con để xem tiến độ & học phí:</span>
                </div>

                <div className="flex flex-wrap gap-2">
                    {childrenList.map((child) => {
                        const isSelected = child.id === activeChild.id;
                        return (
                            <button
                                key={child.id}
                                type="button"
                                onClick={() => handleSelectChild(child)}
                                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition cursor-pointer flex items-center gap-2 ${
                                    isSelected
                                        ? 'bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-xs'
                                        : 'bg-white text-[#0F172A] border-[#DCE8E5] hover:border-[#0F4C5C]/40'
                                }`}
                            >
                                <span>{child.name}</span>
                                <span
                                    className={`text-[11px] px-2 py-0.5 rounded-full ${
                                        isSelected
                                            ? 'bg-white/20 text-white'
                                            : child.balance < 0
                                                ? 'bg-red-50 text-red-700'
                                                : 'bg-emerald-50 text-emerald-700'
                                    }`}
                                >
                                    {child.balance < 0 ? 'Có nợ' : child.balance > 0 ? 'Dư ví' : 'Đủ'}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="bg-[#0F4C5C] text-white rounded-xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-white/70">
                        Cổng phụ huynh • Xin chào {user?.name || 'Phụ huynh'}
                    </p>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
                        Tiến độ học tập của {activeChild.name}
                    </h1>
                    <p className="text-sm text-white/80">
                        {activeChild.className} • Giáo viên phụ trách: {activeChild.teacherName}
                    </p>
                </div>

                <div className="grid grid-cols-3 gap-3 tabular-nums">
                    <div className="bg-white/10 rounded-xl px-4 py-3 text-center">
                        <p className="text-[11px] text-white/70 uppercase">Tiến độ lớp</p>
                        <p className="text-lg font-bold mt-0.5">{activeChild.classSession}</p>
                    </div>
                    <div className="bg-white/10 rounded-xl px-4 py-3 text-center">
                        <p className="text-[11px] text-white/70 uppercase">Chuyên cần</p>
                        <p className="text-lg font-bold mt-0.5">{activeChild.attendanceRate}%</p>
                    </div>
                    <div className="bg-white/10 rounded-xl px-4 py-3 text-center">
                        <p className="text-[11px] text-white/70 uppercase">Điểm TB</p>
                        <p className="text-lg font-bold text-[#FCD34D] mt-0.5">{activeChild.avgScore}</p>
                    </div>
                </div>
            </div>

            {notice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    {notice}
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-8 space-y-6">
                    <div className="bg-white rounded-xl border border-[#DCE8E5] p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="font-serif text-lg font-semibold text-[#0F172A] flex items-center gap-2">
                                <Calendar size={18} className="text-[#0F4C5C]" />
                                Nhật ký buổi học gần đây
                            </h2>
                            <span className="text-xs font-semibold bg-[#ECF3F1] text-[#0F4C5C] px-2.5 py-1 rounded-full tabular-nums">
                                {activeChild.classSession} ({activeChild.progressPercent}%)
                            </span>
                        </div>

                        <div className="w-full h-2 bg-[#ECF3F1] rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[#0F4C5C] rounded-full transition-all"
                                style={{ width: `${Math.min(activeChild.progressPercent, 100)}%` }}
                            />
                        </div>

                        <div className="divide-y divide-[#DCE8E5]">
                            {!activeChild.sessionLogs || activeChild.sessionLogs.length === 0 ? (
                                <p className="py-4 text-sm text-slate-500">Chưa có nhật ký buổi học gần đây.</p>
                            ) : (
                                activeChild.sessionLogs.map((log, idx) => (
                                    <div
                                        key={`${log.id}-${log.dateIso || idx}`}
                                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                    >
                                        <div className="space-y-0.5">
                                            <p className="text-sm font-semibold text-[#0F172A]">
                                                Buổi {log.id}: {log.topic}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {log.date} {log.note ? `• ${log.note}` : ''}
                                            </p>
                                        </div>
                                        {log.status === 'present' ? (
                                            <span className="inline-flex items-center gap-1 self-start sm:self-center text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                                                <CheckCircle2 size={12} /> Có mặt
                                            </span>
                                        ) : log.status === 'late' ? (
                                            <span className="inline-flex items-center gap-1 self-start sm:self-center text-xs font-semibold bg-[#FEF3C7] text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
                                                <Clock size={12} /> Đi muộn
                                            </span>
                                        ) : log.status === 'excused' ? (
                                            <span className="inline-flex items-center gap-1 self-start sm:self-center text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-full">
                                                <Clock size={12} /> Nghỉ có phép
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 self-start sm:self-center text-xs font-semibold bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full">
                                                Vắng không phép
                                            </span>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-[#DCE8E5] p-5 space-y-4">
                        <h2 className="font-serif text-lg font-semibold text-[#0F172A] flex items-center gap-2">
                            <BookOpen size={18} className="text-[#0F4C5C]" />
                            Bài tập & Điểm số của {activeChild.name}
                        </h2>

                        <div className="divide-y divide-[#DCE8E5] tabular-nums">
                            {!activeChild.homeworkLogs || activeChild.homeworkLogs.length === 0 ? (
                                <p className="py-4 text-sm text-slate-500">Chưa có bài tập được giao.</p>
                            ) : (
                                activeChild.homeworkLogs.map((hw) => (
                                    <div key={hw.id} className="py-3 flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-sm font-semibold text-[#0F172A]">{hw.title}</p>
                                            <p className="text-xs text-slate-500">Hạn nộp: {hw.dueDate}</p>
                                        </div>
                                        {hw.score !== null && hw.score !== undefined ? (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold bg-[#ECF3F1] text-[#0F4C5C] px-3 py-1 rounded-full">
                                                <Award size={13} /> {hw.score} điểm
                                            </span>
                                        ) : hw.status === 'submitted' ? (
                                            <span className="text-xs font-semibold bg-sky-50 text-sky-700 px-3 py-1 rounded-full">
                                                Đã nộp (chờ chấm)
                                            </span>
                                        ) : (
                                            <span className="text-xs font-semibold bg-red-50 text-red-700 px-3 py-1 rounded-full">
                                                Chưa nộp
                                            </span>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                <form
                    onSubmit={handlePayTuition}
                    className="xl:col-span-4 bg-white rounded-xl border border-[#DCE8E5] p-5 space-y-5 sticky top-20 tabular-nums"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Học phí • {activeChild.name}
                            </p>
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A] mt-0.5">
                                Nộp học phí online
                            </h2>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#ECF3F1] text-[#0F4C5C]">
                            <QrCode size={22} />
                        </div>
                    </div>

                    <div
                        className={`rounded-xl p-4 space-y-1 ${
                            activeChild.balance < 0
                                ? 'bg-red-50 border border-red-200 text-red-800'
                                : activeChild.balance > 0
                                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                                    : 'bg-[#F4F8F7] border border-[#DCE8E5] text-[#0F4C5C]'
                        }`}
                    >
                        <p className="text-xs font-medium flex items-center gap-1.5 opacity-80">
                            <Wallet size={13} /> Số dư học phí hiện tại
                        </p>
                        <p className="text-2xl font-bold">
                            {activeChild.balance < 0
                                ? `Đang nợ ${formatVND(activeChild.balance, { abs: true })}`
                                : activeChild.balance > 0
                                    ? `Trả trước +${formatVND(activeChild.balance)}`
                                    : 'Đã đóng đủ (0đ)'}
                        </p>
                    </div>

                    {bankConfig && (
                        <div className="bg-[#F4F8F7] border border-[#DCE8E5] rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 text-slate-600">
                            <Building2 size={14} className="text-[#0F4C5C] shrink-0" />
                            <span className="truncate">
                                CK: <strong className="text-[#0F172A]">{bankConfig.bankName}</strong> • {bankConfig.accountNumber} ({bankConfig.accountHolder})
                            </span>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                            Số tiền muốn nộp (VNĐ)
                        </label>
                        <input
                            type="number"
                            min={1000}
                            step={1000}
                            required
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-base font-bold text-[#0F4C5C] rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                        />
                        <div className="flex flex-wrap gap-1.5 mt-2">
                            {presetAmounts.map((preset) => {
                                const isPayDebt =
                                    activeChild.balance < 0 && preset === Math.abs(activeChild.balance);
                                return (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => setPayAmount(preset)}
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

                    <div className="bg-[#F4F8F7] rounded-xl p-3.5 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 text-slate-600 font-medium">
                            <ArrowRightLeft size={13} /> Dự kiến sau nộp
                        </span>
                        <span
                            className={`font-bold text-sm ${
                                projectedBalance < 0
                                    ? 'text-red-700'
                                    : projectedBalance > 0
                                        ? 'text-emerald-700'
                                        : 'text-[#0F4C5C]'
                            }`}
                        >
                            {projectedBalance < 0
                                ? `Nợ ${formatVND(projectedBalance, { abs: true })}`
                                : projectedBalance > 0
                                    ? `Trả trước +${formatVND(projectedBalance)}`
                                    : '0đ'}
                        </span>
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A46] disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
                    >
                        {submitting ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
                    </button>
                </form>
            </div>
        </div>
    );
}
