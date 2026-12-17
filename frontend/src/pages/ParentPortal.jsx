import { useState, useMemo } from 'react';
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
} from 'lucide-react';

const formatVND = (val) => `${Math.abs(Number(val || 0)).toLocaleString('vi-VN')}đ`;

const initialChildren = [
    {
        id: 'HV001',
        name: 'Nguyễn Minh Quân',
        className: 'Toán 12 - Luyện đề',
        teacherName: 'Thầy Nguyễn Minh',
        classSession: 'Buổi 12/20',
        progressPercent: 60,
        attendanceRate: 92,
        avgScore: 8.6,
        feePerCycle: 2400000,
        balance: -600000,
        sessionLogs: [
            { id: 12, date: '16/12/2026', topic: 'Luyện đề THPT Quốc gia số 04', status: 'present', note: 'Tập trung tốt, hoàn thành 45/50 câu.' },
            { id: 11, date: '13/12/2026', topic: 'Tích phân & ứng dụng diện tích', status: 'present', note: 'Làm tốt phần bài tập về nhà.' },
            { id: 10, date: '11/12/2026', topic: 'Nguyên hàm nâng cao', status: 'absent', note: 'Nghỉ có phép (ốm).' },
        ],
        homeworkLogs: [
            { id: 'BT01', title: 'Đề thi thử số 04', dueDate: '20/12/2026', status: 'submitted', score: 8.5 },
            { id: 'BT02', title: 'Bài tập tích phân mức 3', dueDate: '14/12/2026', status: 'graded', score: 9.0 },
            { id: 'BT03', title: 'Chuyên đề logarit', dueDate: '10/12/2026', status: 'missing', score: null },
        ],
    },
    {
        id: 'HV008',
        name: 'Nguyễn Bảo Ngọc',
        className: 'Tiếng Anh giao tiếp B1',
        teacherName: 'Cô Trần Lan',
        classSession: 'Buổi 10/16',
        progressPercent: 63,
        attendanceRate: 100,
        avgScore: 9.1,
        feePerCycle: 2000000,
        balance: 400000,
        sessionLogs: [
            { id: 10, date: '17/12/2026', topic: 'Listening Part 3 & Speaking chủ đề Du lịch', status: 'present', note: 'Phát âm rõ ràng, tự tin giao tiếp nhóm.' },
            { id: 9, date: '14/12/2026', topic: 'Ngữ pháp Mệnh đề quan hệ', status: 'present', note: 'Hoàn thành xuất sắc bài kiểm tra ngắn.' },
        ],
        homeworkLogs: [
            { id: 'BT11', title: 'Ghi âm hội thoại Unit 6', dueDate: '19/12/2026', status: 'graded', score: 9.5 },
            { id: 'BT12', title: 'Từ vựng chủ đề Travel', dueDate: '12/12/2026', status: 'graded', score: 8.8 },
        ],
    },
];

export default function ParentPortal({ user }) {
    const [childrenList, setChildrenList] = useState(initialChildren);
    const [selectedChildId, setSelectedChildId] = useState(initialChildren[0].id);
    const [payAmount, setPayAmount] = useState(initialChildren[0].feePerCycle);
    const [notice, setNotice] = useState('');

    const activeChild = useMemo(
        () => childrenList.find((c) => c.id === selectedChildId) || childrenList[0],
        [childrenList, selectedChildId]
    );

    const handleSelectChild = (child) => {
        setSelectedChildId(child.id);
        setPayAmount(child.balance < 0 ? Math.abs(child.balance) : child.feePerCycle);
        setNotice('');
    };

    const projectedBalance = activeChild.balance + (Number(payAmount) || 0);

    const handlePayTuition = (e) => {
        e.preventDefault();
        const amount = Number(payAmount) || 0;
        if (amount <= 0) return;

        const nextBalance = activeChild.balance + amount;
        setChildrenList((prev) =>
            prev.map((c) => (c.id === activeChild.id ? { ...c, balance: nextBalance } : c))
        );

        const detail =
            nextBalance < 0
                ? `Còn nợ: ${formatVND(nextBalance)} (cộng dồn kỳ sau)`
                : nextBalance > 0
                    ? `Ví trả trước: +${formatVND(nextBalance)} (tự trừ kỳ sau)`
                    : 'Đã tất toán cân bằng 0đ';

        setNotice(`Thanh toán thành công ${formatVND(amount)} cho ${activeChild.name}. ${detail}.`);
        setTimeout(() => setNotice(''), 4500);
    };

    return (
        <div className="space-y-6">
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
                                style={{ width: `${activeChild.progressPercent}%` }}
                            />
                        </div>

                        <div className="divide-y divide-[#DCE8E5]">
                            {activeChild.sessionLogs.map((log) => (
                                <div
                                    key={log.id}
                                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                    <div className="space-y-0.5">
                                        <p className="text-sm font-semibold text-[#0F172A]">
                                            Buổi {log.id}: {log.topic}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {log.date} • {log.note}
                                        </p>
                                    </div>
                                    {log.status === 'present' ? (
                                        <span className="inline-flex items-center gap-1 self-start sm:self-center text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                      <CheckCircle2 size={12} /> Có mặt
                    </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 self-start sm:self-center text-xs font-semibold bg-[#FEF3C7] text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
                      <Clock size={12} /> Nghỉ có phép
                    </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-[#DCE8E5] p-5 space-y-4">
                        <h2 className="font-serif text-lg font-semibold text-[#0F172A] flex items-center gap-2">
                            <BookOpen size={18} className="text-[#0F4C5C]" />
                            Bài tập & Điểm số của {activeChild.name}
                        </h2>

                        <div className="divide-y divide-[#DCE8E5] tabular-nums">
                            {activeChild.homeworkLogs.map((hw) => (
                                <div key={hw.id} className="py-3 flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-semibold text-[#0F172A]">{hw.title}</p>
                                        <p className="text-xs text-slate-500">Hạn nộp: {hw.dueDate}</p>
                                    </div>
                                    {hw.score !== null ? (
                                        <span className="inline-flex items-center gap-1 text-xs font-bold bg-[#ECF3F1] text-[#0F4C5C] px-3 py-1 rounded-full">
                      <Award size={13} /> {hw.score} điểm
                    </span>
                                    ) : (
                                        <span className="text-xs font-semibold bg-red-50 text-red-700 px-3 py-1 rounded-full">
                      Chưa nộp
                    </span>
                                    )}
                                </div>
                            ))}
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
                                ? `Đang nợ ${formatVND(activeChild.balance)}`
                                : activeChild.balance > 0
                                    ? `Trả trước +${formatVND(activeChild.balance)}`
                                    : 'Đã đóng đủ (0đ)'}
                        </p>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                            Số tiền muốn nộp (VNĐ)
                        </label>
                        <input
                            type="number"
                            min={0}
                            step={50000}
                            required
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-base font-bold text-[#0F4C5C] rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                        />
                        <div className="flex flex-wrap gap-1.5 mt-2">
                            {[
                                ...(activeChild.balance < 0 ? [Math.abs(activeChild.balance)] : []),
                                1000000,
                                activeChild.feePerCycle,
                                3000000,
                            ].map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setPayAmount(preset)}
                                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#ECF3F1] hover:bg-[#DCE8E5] text-[#0F4C5C] cursor-pointer"
                                >
                                    {activeChild.balance < 0 && preset === Math.abs(activeChild.balance)
                                        ? 'Trả hết nợ'
                                        : `${(preset / 1000000).toFixed(1)}tr`}
                                </button>
                            ))}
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
                  ? `Nợ ${formatVND(projectedBalance)}`
                  : projectedBalance > 0
                      ? `Trả trước +${formatVND(projectedBalance)}`
                      : '0đ'}
            </span>
                    </div>

                    <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A46] text-white font-semibold text-sm transition cursor-pointer"
                    >
                        Xác nhận thanh toán
                    </button>
                </form>
            </div>
        </div>
    );
}
