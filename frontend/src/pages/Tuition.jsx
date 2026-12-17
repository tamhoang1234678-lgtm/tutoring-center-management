import { useMemo, useState } from 'react';
import {
    QrCode,
    Wallet,
    ArrowRightLeft,
    CheckCircle2,
    Search,
    RotateCcw,
    CalendarOff,
    X,
} from 'lucide-react';

const initialAccounts = [
    {
        id: 'HV001',
        name: 'Nguyễn Minh Quân',
        className: 'Toán 12 - Luyện đề',
        completedSessions: 12,
        totalSessions: 20,
        feePerCycle: 2400000,
        balance: -600000,
        status: 'active',
    },
    {
        id: 'HV002',
        name: 'Trần Thị Mai',
        className: 'Tiếng Anh giao tiếp B1',
        completedSessions: 10,
        totalSessions: 16,
        feePerCycle: 2000000,
        balance: 500000,
        status: 'active',
    },
    {
        id: 'HV003',
        name: 'Lê Hoàng Yến',
        className: 'Tiếng Anh giao tiếp B1',
        completedSessions: 10,
        totalSessions: 16,
        feePerCycle: 2000000,
        balance: -800000,
        status: 'active',
    },
    {
        id: 'HV004',
        name: 'Phạm Gia Huy',
        className: 'Lập trình Python cơ bản',
        completedSessions: 8,
        totalSessions: 12,
        feePerCycle: 2400000,
        balance: 0,
        status: 'active',
    },
    {
        id: 'HV005',
        name: 'Võ Thảo Vy',
        className: 'Vật lý 11 - Nâng cao',
        completedSessions: 6,
        totalSessions: 16,
        feePerCycle: 2400000,
        balance: -900000,
        status: 'active',
    },
];

const formatVND = (val) => `${Math.abs(Number(val || 0)).toLocaleString('vi-VN')}đ`;

export default function Tuition() {
    const [accounts, setAccounts] = useState(initialAccounts);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedId, setSelectedId] = useState(initialAccounts[0].id);
    const [paidInput, setPaidInput] = useState(2400000);
    const [mode, setMode] = useState('cycle');
    const [notice, setNotice] = useState('');

    const [refundModalOpen, setRefundModalOpen] = useState(false);
    const [refundAction, setRefundAction] = useState('refund');

    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelClass, setCancelClass] = useState('Tiếng Anh giao tiếp B1');
    const [cancelSessions, setCancelSessions] = useState(1);

    const activeAccount = useMemo(
        () => accounts.find((a) => a.id === selectedId) || accounts[0],
        [accounts, selectedId]
    );

    const uniqueClasses = useMemo(
        () => [...new Set(accounts.map((a) => a.className))],
        [accounts]
    );

    const filteredAccounts = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase();
        return accounts.filter(
            (a) =>
                !keyword ||
                a.name.toLowerCase().includes(keyword) ||
                a.className.toLowerCase().includes(keyword)
        );
    }, [accounts, searchTerm]);

    const totalDebt = useMemo(
        () =>
            accounts
                .filter((a) => a.balance < 0 && a.status === 'active')
                .reduce((s, a) => s + Math.abs(a.balance), 0),
        [accounts]
    );

    const totalCredit = useMemo(
        () => accounts.filter((a) => a.balance > 0).reduce((s, a) => s + a.balance, 0),
        [accounts]
    );

    const showNotice = (text) => {
        setNotice(text);
        setTimeout(() => setNotice(''), 5000);
    };

    const chargeAmount = mode === 'cycle' ? activeAccount.feePerCycle : 0;
    const projectedBalance =
        activeAccount.balance - chargeAmount + (Number(paidInput) || 0);

    const unitPrice = Math.round(activeAccount.feePerCycle / activeAccount.totalSessions);
    const remainingSessions = Math.max(
        activeAccount.totalSessions - activeAccount.completedSessions,
        0
    );
    const unusedFee = remainingSessions * unitPrice;
    const finalRefundAmount = activeAccount.balance + unusedFee;

    const handleConfirmPayment = (e) => {
        e.preventDefault();
        const amountPaid = Number(paidInput) || 0;
        const nextBalance = activeAccount.balance - chargeAmount + amountPaid;

        setAccounts((prev) =>
            prev.map((acc) =>
                acc.id === activeAccount.id ? { ...acc, balance: nextBalance } : acc
            )
        );

        const statusText =
            nextBalance < 0
                ? `Còn nợ ${formatVND(nextBalance)} (chuyển kỳ sau)`
                : nextBalance > 0
                    ? `Dư ví trả trước ${formatVND(nextBalance)} (tự trừ kỳ sau)`
                    : 'Đã tất toán cân bằng 0đ';

        showNotice(`Đã ghi nhận ${formatVND(amountPaid)} cho ${activeAccount.name}. ${statusText}.`);
    };

    const handleConfirmRefund = (e) => {
        e.preventDefault();
        if (refundAction === 'refund') {
            setAccounts((prev) =>
                prev.map((acc) =>
                    acc.id === activeAccount.id
                        ? { ...acc, balance: 0, status: 'withdrawn' }
                        : acc
                )
            );
            showNotice(
                finalRefundAmount >= 0
                    ? `Đã tạo phiếu chi hoàn ${formatVND(finalRefundAmount)} cho ${activeAccount.name} và chuyển trạng thái Đã nghỉ.`
                    : `Đã chốt công nợ cuối cùng ${formatVND(finalRefundAmount)} cho ${activeAccount.name}.`
            );
        } else {
            setAccounts((prev) =>
                prev.map((acc) =>
                    acc.id === activeAccount.id
                        ? { ...acc, balance: finalRefundAmount, status: 'reserved' }
                        : acc
                )
            );
            showNotice(
                `Đã bảo lưu số dư ${formatVND(finalRefundAmount)} trong ví của ${activeAccount.name}.`
            );
        }
        setRefundModalOpen(false);
    };

    const handleApplyClassRefund = (e) => {
        e.preventDefault();
        const count = Math.max(Number(cancelSessions) || 0, 1);
        const sample = accounts.find((a) => a.className === cancelClass);
        if (!sample) return;

        const perSession = Math.round(sample.feePerCycle / sample.totalSessions);
        const creditBack = perSession * count;

        let affectedCount = 0;
        setAccounts((prev) =>
            prev.map((acc) => {
                if (acc.className === cancelClass && acc.status === 'active') {
                    affectedCount += 1;
                    return { ...acc, balance: acc.balance + creditBack };
                }
                return acc;
            })
        );

        showNotice(
            `Đã cộng bù ${formatVND(creditBack)} (${count} buổi nghỉ) cho ${affectedCount} học viên lớp ${cancelClass}.`
        );
        setCancelModalOpen(false);
    };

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
                    className="inline-flex items-center gap-1.5 bg-white hover:bg-[#ECF3F1] text-[#0F4C5C] border border-[#DCE8E5] px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer"
                >
                    <CalendarOff size={15} />
                    Trừ buổi trung tâm nghỉ
                </button>
            </div>

            {notice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    {notice}
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-8 bg-white rounded-xl border border-[#DCE8E5] overflow-hidden">
                    {/* Ledger Financial Summary Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE8E5] border-b border-[#DCE8E5] bg-[#F4F8F7]/60 tabular-nums">
                        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                            <span className="text-xs font-medium text-slate-500">Tổng công nợ cần thu</span>
                            <span className="text-lg font-bold text-rose-700">{formatVND(totalDebt)}</span>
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
                                placeholder="Tìm học viên hoặc lớp..."
                                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="divide-y divide-[#DCE8E5] tabular-nums">
                        {filteredAccounts.map((acc) => {
                            const isSelected = acc.id === activeAccount.id;
                            return (
                                <div
                                    key={acc.id}
                                    onClick={() => {
                                        setSelectedId(acc.id);
                                        setPaidInput(acc.feePerCycle);
                                    }}
                                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer ${
                                        isSelected ? 'bg-[#ECF3F1]' : 'hover:bg-[#F4F8F7]/70'
                                    }`}
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-semibold text-[#0F172A]">{acc.name}</span>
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
                                            {acc.className} • Định mức: {formatVND(acc.feePerCycle)}/khóa
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        {acc.balance < 0 && (
                                            <span className="inline-block text-xs font-bold bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-full">
                        Đang nợ {formatVND(acc.balance)}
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

                <form
                    onSubmit={handleConfirmPayment}
                    className="xl:col-span-4 bg-white rounded-3xl border border-[#DCE8E5] p-5 space-y-5 sticky top-20 tabular-nums"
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

                    <div className="bg-[#0F4C5C] text-white rounded-2xl p-4 space-y-1.5 text-sm">
                        <div className="flex justify-between text-white/75 text-xs">
                            <span>Số dư hiện tại</span>
                            <span className="flex items-center gap-1">
                <Wallet size={12} /> Buổi {activeAccount.completedSessions}/{activeAccount.totalSessions}
              </span>
                        </div>
                        <p className="text-2xl font-bold">
                            {activeAccount.balance < 0
                                ? `Nợ ${formatVND(activeAccount.balance)}`
                                : activeAccount.balance > 0
                                    ? `Dư +${formatVND(activeAccount.balance)}`
                                    : '0đ'}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => setMode('cycle')}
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
                            onClick={() => setMode('topup')}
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
                            step={50000}
                            required
                            value={paidInput}
                            onChange={(e) => setPaidInput(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-base font-bold text-[#0F4C5C] rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                        />
                        <div className="flex flex-wrap gap-1.5 mt-2">
                            {[1000000, 2000000, activeAccount.feePerCycle, 3000000].map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setPaidInput(preset)}
                                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#ECF3F1] hover:bg-[#DCE8E5] text-[#0F4C5C] cursor-pointer"
                                >
                                    {(preset / 1000000).toFixed(1)}tr
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="bg-[#F4F8F7] rounded-xl p-3.5 space-y-1.5 text-xs">
                        <p className="flex justify-between text-slate-600">
                            <span>Phí kỳ này</span>
                            <span className="font-semibold">{formatVND(chargeAmount)}</span>
                        </p>
                        <p className="flex justify-between text-slate-600">
                            <span>Thực nộp</span>
                            <span className="font-semibold text-emerald-700">+{formatVND(paidInput)}</span>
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
                    ? `Nợ ${formatVND(projectedBalance)}`
                    : projectedBalance > 0
                        ? `Trả trước +${formatVND(projectedBalance)}`
                        : '0đ'}
              </span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <button
                            type="submit"
                            className="w-full py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A46] text-white font-semibold text-sm transition cursor-pointer"
                        >
                            Xác nhận thu & Cập nhật số dư
                        </button>

                        <button
                            type="button"
                            onClick={() => setRefundModalOpen(true)}
                            className="w-full py-2 rounded-xl border border-amber-300 bg-[#FEF3C7]/60 hover:bg-[#FEF3C7] text-amber-900 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                            <RotateCcw size={14} />
                            Nghỉ học / Bảo lưu & Hoàn tiền
                        </button>
                    </div>
                </form>
            </div>

            {refundModalOpen && (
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
                    {remainingSessions} buổi × {formatVND(unitPrice)}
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
                    {activeAccount.balance < 0 ? '-' : '+'}
                                        {formatVND(activeAccount.balance)}
                  </span>
                                </p>
                                <div className="border-t border-[#DCE8E5] pt-2 flex justify-between text-sm font-bold">
                                    <span>{finalRefundAmount >= 0 ? 'Tổng tiền hoàn lại' : 'Còn phải thu nốt'}</span>
                                    <span className={finalRefundAmount >= 0 ? 'text-[#0F4C5C]' : 'text-red-700'}>
                    {formatVND(finalRefundAmount)}
                  </span>
                                </div>
                            </div>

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
                                    Hoàn tiền mặt / CK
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
                                    Bảo lưu trong ví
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
                                    className="px-4 py-2 text-sm font-semibold bg-[#0F4C5C] text-white rounded-xl cursor-pointer"
                                >
                                    Xác nhận xử lý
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
                                    value={cancelClass}
                                    onChange={(e) => setCancelClass(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                >
                                    {uniqueClasses.map((cls) => (
                                        <option key={cls} value={cls}>
                                            {cls}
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

                            <div className="bg-[#ECF3F1] rounded-xl p-3.5 text-xs text-[#0F4C5C]">
                                Hệ thống sẽ tự động tính <strong>đơn giá 1 buổi</strong> của lớp và cộng bù thẳng vào số dư ví (giảm nợ hoặc tăng tiền trả trước) cho toàn bộ học viên đang học trong lớp này.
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
                                    className="px-4 py-2 text-sm font-semibold bg-[#0F4C5C] text-white rounded-xl cursor-pointer"
                                >
                                    Cộng bù cho cả lớp
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
