import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Plus,
    Search,
    CheckCircle2,
    Clock,
    Phone,
    Mail,
    Star,
    CalendarCheck,
    X,
    ScanFace,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { teachersApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';
import { formatVND } from '../utils/format';

const statusBadgeMap = {
    teaching: {
        label: 'Đang giảng dạy',
        className: 'bg-[#0F4C5C] text-white border-[#0F4C5C]',
        dot: 'bg-[#F59E0B]',
    },
    checked_in: {
        label: 'Đã check-in',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
    },
    pending: {
        label: 'Chưa điểm danh',
        className: 'bg-[#FEF3C7] text-amber-800 border-amber-200',
        dot: 'bg-[#F59E0B]',
    },
    off: {
        label: 'Đã kết thúc ca',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
        dot: 'bg-slate-400',
    },
};

export default function Teachers() {
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedId, setSelectedId] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [form, setForm] = useState({
        name: '',
        role: 'Giáo viên Toán',
        subjects: 'Toán 11',
        phone: '',
        email: '',
        ratePerSession: 350000,
    });

    const [reloadTick, setReloadTick] = useState(0);

    const loadTeachers = useCallback(() => {
        setLoading(true);
        setError('');
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        teachersApi
            .list()
            .then((res) => {
                if (cancelled) return;
                const list = res?.data || [];
                setTeachers(list);
                setError('');
                setSelectedId((prev) => {
                    if (prev && list.some((t) => t.id === prev)) return prev;
                    return list[0]?.id || null;
                });
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải danh sách giáo viên.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [reloadTick]);

    const filteredTeachers = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase();
        return teachers.filter(
            (t) =>
                !keyword ||
                t.name.toLowerCase().includes(keyword) ||
                t.role.toLowerCase().includes(keyword) ||
                t.id.toLowerCase().includes(keyword)
        );
    }, [teachers, searchTerm]);

    const activeTeacher = useMemo(
        () => teachers.find((t) => t.id === selectedId) || teachers[0] || null,
        [teachers, selectedId]
    );

    const attendanceChart = useMemo(() => {
        const done = teachers.reduce((s, t) => s + t.sessionsDone, 0);
        const late = teachers.reduce((s, t) => s + t.lateCount, 0);
        const leave = teachers.reduce((s, t) => s + t.leaveCount, 0);
        return [
            { name: 'Đúng giờ', value: Math.max(done - late, 0), color: '#0F4C5C' },
            { name: 'Đi muộn', value: late, color: '#F59E0B' },
            { name: 'Nghỉ phép', value: leave, color: '#94A3B8' },
        ];
    }, [teachers]);

    const totalRate = useMemo(() => {
        const done = teachers.reduce((s, t) => s + t.sessionsDone, 0);
        const target = teachers.reduce((s, t) => s + t.sessionsTarget, 0);
        return target ? Math.round((done / target) * 100) : 0;
    }, [teachers]);

    const handleCheckIn = async (teacherId) => {
        setSubmitting(true);
        setError('');
        try {
            await teachersApi.checkin(teacherId);
            await loadTeachers();
        } catch (err) {
            setError(err.message || 'Không thể chấm công giáo viên.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAddTeacher = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const created = await teachersApi.create({
                name: form.name.trim(),
                shortName: form.name.trim(),
                role: form.role.trim(),
                subjects: form.subjects
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                phone: form.phone.trim(),
                email: form.email.trim(),
                ratePerSession: Number(form.ratePerSession) || 350000,
            });
            setSelectedId(created.id);
            setForm({
                name: '',
                role: 'Giáo viên Toán',
                subjects: 'Toán 11',
                phone: '',
                email: '',
                ratePerSession: 350000,
            });
            setIsModalOpen(false);
            await loadTeachers();
        } catch (err) {
            setError(err.message || 'Không thể thêm giáo viên mới.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Giáo viên & Chấm công
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Bảng công tháng 12/2026, theo dõi check-in trực tiếp và tính thù lao theo số buổi dạy
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="inline-flex items-center justify-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xs transition cursor-pointer"
                >
                    <Plus size={16} />
                    Thêm giáo viên
                </button>
            </div>

            <ErrorBanner message={error} onRetry={loadTeachers} />

            {loading && teachers.length === 0 ? (
                <LoadingState message="Đang tải danh sách giáo viên..." />
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-8 space-y-6">
                        <div className="bg-white rounded-xl border border-[#DCE8E5] overflow-hidden">
                            <div className="p-4 sm:p-5 border-b border-[#DCE8E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                                    Bảng công giáo viên
                                </h2>
                                <div className="relative w-full sm:w-64">
                                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Tìm giáo viên..."
                                        className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                            </div>

                            <div className="overflow-x-auto tabular-nums">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-[#F4F8F7] text-slate-600 text-xs uppercase tracking-wider">
                                        <tr>
                                            <th className="px-5 py-3 font-semibold">Giáo viên</th>
                                            <th className="px-5 py-3 font-semibold">Số buổi</th>
                                            <th className="px-5 py-3 font-semibold">Tạm tính</th>
                                            <th className="px-5 py-3 font-semibold">Trạng thái hôm nay</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#DCE8E5]">
                                        {filteredTeachers.map((t) => {
                                            const badge = statusBadgeMap[t.status] || statusBadgeMap.pending;
                                            const isSelected = activeTeacher?.id === t.id;
                                            const salary = t.sessionsDone * t.ratePerSession;

                                            return (
                                                <tr
                                                    key={t.id}
                                                    onClick={() => setSelectedId(t.id)}
                                                    className={`transition cursor-pointer ${
                                                        isSelected ? 'bg-[#ECF3F1]' : 'hover:bg-[#F4F8F7]/70'
                                                    }`}
                                                >
                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div
                                                                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                                                    isSelected
                                                                        ? 'bg-[#0F4C5C] text-white'
                                                                        : 'bg-[#DCE8E5] text-[#0F4C5C]'
                                                                }`}
                                                            >
                                                                {t.name
                                                                    .split(' ')
                                                                    .slice(-1)[0]?.[0]
                                                                    ?.toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <p className="font-semibold text-[#0F172A]">{t.name}</p>
                                                                <p className="text-xs text-slate-500">{t.role}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <span className="font-semibold text-[#0F172A]">{t.sessionsDone}</span>
                                                        <span className="text-slate-400">/{t.sessionsTarget}</span>
                                                    </td>
                                                    <td className="px-5 py-4 font-semibold text-[#0F4C5C]">
                                                        {formatVND(salary)}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.className}`}
                                                        >
                                                            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                                                            {badge.label}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-[#DCE8E5] p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center tabular-nums">
                            <div className="md:col-span-5 h-48 relative">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={attendanceChart}
                                            dataKey="value"
                                            nameKey="name"
                                            innerRadius={56}
                                            outerRadius={80}
                                            paddingAngle={3}
                                            isAnimationActive={false}
                                        >
                                            {attendanceChart.map((entry) => (
                                                <Cell key={entry.name} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #DCE8E5', fontSize: '12px' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                    <span className="text-2xl font-bold text-[#0F4C5C]">{totalRate}%</span>
                                    <span className="text-[11px] text-slate-500">Hoàn thành</span>
                                </div>
                            </div>

                            <div className="md:col-span-7 space-y-3">
                                <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
                                    Tổng quan chuyên cần giảng dạy
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Tổng hợp từ {teachers.length} giáo viên đang hoạt động trong tháng 12/2026
                                </p>
                                <div className="grid grid-cols-3 divide-x divide-[#DCE8E5] border border-[#DCE8E5] rounded-xl bg-[#F4F8F7]/60 overflow-hidden mt-2">
                                    {attendanceChart.map((item) => (
                                        <div
                                            key={item.name}
                                            className="p-3.5 flex flex-col justify-between"
                                        >
                                            <span className="flex items-center gap-1.5 text-xs text-slate-600">
                                                <span
                                                    className="w-2 h-2 rounded-full shrink-0"
                                                    style={{ backgroundColor: item.color }}
                                                />
                                                <span className="truncate">{item.name}</span>
                                            </span>
                                            <span className="text-xl font-bold text-[#0F172A] mt-1.5">{item.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {activeTeacher && (
                        <div className="xl:col-span-4 space-y-5 tabular-nums">
                            <div className="bg-[#0F4C5C] text-white rounded-xl p-6 shadow-md space-y-5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-white/75">
                                        Chấm công ca hôm nay
                                    </span>
                                    <CalendarCheck size={18} className="text-[#FCD34D]" />
                                </div>

                                <div className="flex flex-col items-center text-center py-2">
                                    <div className="w-20 h-20 rounded-full bg-white/10 border-2 border-[#FCD34D]/60 flex items-center justify-center mb-3">
                                        <ScanFace size={36} className="text-[#FCD34D]" />
                                    </div>
                                    <p className="font-serif text-xl font-semibold">{activeTeacher.name}</p>
                                    <p className="text-xs text-white/75 mt-0.5">{activeTeacher.todayShift}</p>
                                </div>

                                <div className="bg-white/10 rounded-2xl p-3.5 flex items-center justify-between text-xs">
                                    <span className="text-white/75 flex items-center gap-1.5">
                                        <Clock size={14} /> Giờ check-in
                                    </span>
                                    <span className="font-bold text-sm">{activeTeacher.checkinTime}</span>
                                </div>

                                {activeTeacher.status === 'pending' ? (
                                    <button
                                        type="button"
                                        disabled={submitting}
                                        onClick={() => handleCheckIn(activeTeacher.id)}
                                        className="w-full py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-[#0F172A] font-bold text-sm transition cursor-pointer"
                                    >
                                        {submitting ? 'Đang ghi nhận...' : 'Xác nhận chấm công ngay'}
                                    </button>
                                ) : (
                                    <div className="w-full py-2.5 rounded-xl bg-white/15 text-center text-xs font-semibold flex items-center justify-center gap-1.5">
                                        <CheckCircle2 size={15} className="text-emerald-300" />
                                        Đã ghi nhận công buổi hôm nay
                                    </div>
                                )}
                            </div>

                            <div className="bg-white rounded-xl border border-[#DCE8E5] p-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-semibold text-[#0F4C5C] text-sm">Thông tin & Hiệu suất</h3>
                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-[#FEF3C7] px-2 py-0.5 rounded-full">
                                        <Star size={12} fill="currentColor" /> {activeTeacher.rating}
                                    </span>
                                </div>

                                <div className="space-y-2.5 text-sm">
                                    <p className="flex items-center gap-2 text-slate-700">
                                        <Phone size={14} className="text-slate-400" /> {activeTeacher.phone}
                                    </p>
                                    <p className="flex items-center gap-2 text-slate-700 truncate">
                                        <Mail size={14} className="text-slate-400" /> {activeTeacher.email}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    {(activeTeacher.subjects || []).map((sub) => (
                                        <span
                                            key={sub}
                                            className="text-xs font-medium bg-[#ECF3F1] text-[#0F4C5C] px-2.5 py-1 rounded-lg"
                                        >
                                            {sub}
                                        </span>
                                    ))}
                                </div>

                                <div className="border-t border-[#DCE8E5] pt-3 space-y-2 text-sm">
                                    <p className="flex justify-between">
                                        <span className="text-slate-500">Đơn giá / buổi</span>
                                        <span className="font-semibold text-[#0F172A]">
                                            {formatVND(activeTeacher.ratePerSession)}
                                        </span>
                                    </p>
                                    <p className="flex justify-between">
                                        <span className="text-slate-500">Tạm tính tháng</span>
                                        <span className="font-bold text-[#0F4C5C]">
                                            {formatVND(activeTeacher.sessionsDone * activeTeacher.ratePerSession)}
                                        </span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">Thêm giáo viên mới</h2>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] transition cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleAddTeacher} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Họ và tên</label>
                                <input
                                    type="text"
                                    required
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    placeholder="Ví dụ: Đỗ Thị Hương"
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Vai trò</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.role}
                                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Số điện thoại</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.phone}
                                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        placeholder="0905 xxx xxx"
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email</label>
                                <input
                                    type="email"
                                    required
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    placeholder="huong.do@tutoros.vn"
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Môn phụ trách</label>
                                    <input
                                        type="text"
                                        value={form.subjects}
                                        onChange={(e) => setForm({ ...form, subjects: e.target.value })}
                                        placeholder="Toán 11, Toán 12"
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Thù lao / buổi</label>
                                    <input
                                        type="number"
                                        min={0}
                                        step={10000}
                                        value={form.ratePerSession}
                                        onChange={(e) => setForm({ ...form, ratePerSession: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 tabular-nums"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-[#ECF3F1] transition cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#0F4C5C] hover:bg-[#0B3A46] disabled:opacity-60 text-white transition cursor-pointer"
                                >
                                    {submitting ? 'Đang lưu...' : 'Lưu giáo viên'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
