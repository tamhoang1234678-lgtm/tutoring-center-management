import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Plus,
    Clock,
    MapPin,
    Users,
    X,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { classesApi, schedulesApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';

const days = [
    { key: 'T2', label: 'Thứ 2', date: '14/12' },
    { key: 'T3', label: 'Thứ 3', date: '15/12' },
    { key: 'T4', label: 'Thứ 4', date: '16/12' },
    { key: 'T5', label: 'Thứ 5', date: '17/12' },
    { key: 'T6', label: 'Thứ 6', date: '18/12', isToday: true },
    { key: 'T7', label: 'Thứ 7', date: '19/12' },
    { key: 'CN', label: 'Chủ nhật', date: '20/12' },
];

const shifts = [
    { key: 'morning', label: 'Ca sáng', time: '07:30 - 11:30' },
    { key: 'afternoon', label: 'Ca chiều', time: '13:30 - 17:00' },
    { key: 'evening', label: 'Ca tối', time: '17:30 - 21:00' },
];

const statusBadgeMap = {
    ongoing: {
        label: 'Đang diễn ra',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
    },
    upcoming: {
        label: 'Sắp tới',
        className: 'bg-[#FEF3C7] text-amber-800 border-amber-200',
        dot: 'bg-[#F59E0B]',
    },
    completed: {
        label: 'Đã kết thúc',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
        dot: 'bg-slate-400',
    },
};

export default function Schedule({ user, onNavigate }) {
    const isAdmin = !user || user.role === 'admin';

    const [schedules, setSchedules] = useState([]);
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [teacherFilter, setTeacherFilter] = useState('all');
    const [selectedSession, setSelectedSession] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [form, setForm] = useState({
        classId: '',
        day: 'T2',
        shift: 'evening',
        time: '17:30 - 19:00',
        room: 'P.201',
    });

    const [reloadTick, setReloadTick] = useState(0);

    const loadData = useCallback(() => {
        setLoading(true);
        setError('');
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        Promise.all([schedulesApi.list(), classesApi.list()])
            .then(([schedRes, clsRes]) => {
                if (cancelled) return;
                const schedList = schedRes?.data || [];
                const classList = clsRes?.data || [];
                setSchedules(schedList);
                setClasses(classList);
                setError('');
                setForm((prev) => {
                    if (prev.classId || classList.length === 0) return prev;
                    const first = classList[0];
                    return {
                        ...prev,
                        classId: first.id,
                        room: first.room || 'P.201',
                    };
                });
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải lịch dạy.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [reloadTick]);

    const teacherOptions = useMemo(() => {
        return Array.from(new Set(schedules.map((s) => s.teacher).filter(Boolean)));
    }, [schedules]);

    const filteredSchedules = useMemo(() => {
        return schedules.filter((item) => {
            if (teacherFilter !== 'all' && item.teacher !== teacherFilter) return false;
            return true;
        });
    }, [schedules, teacherFilter]);

    const totalSessions = filteredSchedules.length;
    const todaySessions = filteredSchedules.filter((s) => s.day === 'T6').length;
    const activeRooms = new Set(filteredSchedules.map((s) => s.room)).size;

    const selectedClassForForm = useMemo(
        () => classes.find((c) => c.id === form.classId) || null,
        [classes, form.classId]
    );

    const handleClassSelectChange = (classId) => {
        const matched = classes.find((c) => c.id === classId);
        setForm((prev) => ({
            ...prev,
            classId,
            room: matched?.room || prev.room,
        }));
    };

    const handleAddSchedule = async (e) => {
        e.preventDefault();
        if (!form.classId) return;
        setSubmitting(true);
        setError('');
        try {
            await schedulesApi.create({
                classId: form.classId,
                teacherId: selectedClassForForm?.teacherId,
                day: form.day,
                shift: form.shift,
                time: form.time.trim(),
                room: form.room.trim(),
                status: 'upcoming',
            });
            setIsModalOpen(false);
            await loadData();
        } catch (err) {
            setError(err.message || 'Không thể thêm lịch dạy mới.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Lịch dạy & Thời khóa biểu
                    </h1>
                    <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        Tuần 14/12/2026 – 20/12/2026 • {totalSessions} ca dạy • {todaySessions} ca hôm nay • {activeRooms} phòng học
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center bg-white border border-[#DCE8E5] rounded-xl overflow-hidden">
                        <button
                            type="button"
                            disabled
                            aria-label="Tuần trước"
                            title="Thời khóa biểu cố định theo tuần"
                            className="p-2 text-slate-400 opacity-60 cursor-not-allowed"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <span className="px-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                            14/12 – 20/12
                        </span>
                        <button
                            type="button"
                            disabled
                            aria-label="Tuần sau"
                            title="Thời khóa biểu cố định theo tuần"
                            className="p-2 text-slate-400 opacity-60 cursor-not-allowed"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>

                    <select
                        value={teacherFilter}
                        onChange={(e) => setTeacherFilter(e.target.value)}
                        className="text-sm font-medium text-[#0F172A] bg-white border border-[#DCE8E5] px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 cursor-pointer"
                    >
                        <option value="all">Tất cả giáo viên</option>
                        {teacherOptions.map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>

                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(true)}
                            className="inline-flex items-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-xs transition cursor-pointer"
                        >
                            <Plus size={16} />
                            Thêm lịch dạy
                        </button>
                    )}
                </div>
            </div>

            <ErrorBanner message={error} onRetry={loadData} />

            {loading && schedules.length === 0 ? (
                <LoadingState message="Đang tải thời khóa biểu..." />
            ) : (
                <div className="bg-white rounded-xl border border-[#DCE8E5] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[980px] border-collapse table-fixed">
                            <thead>
                                <tr className="bg-[#F4F8F7] border-b border-[#DCE8E5]">
                                    <th className="w-28 px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider border-r border-[#DCE8E5]">
                                        Ca học
                                    </th>
                                    {days.map((d) => (
                                        <th
                                            key={d.key}
                                            className={`px-2 py-3 text-center border-r last:border-r-0 border-[#DCE8E5] ${
                                                d.isToday ? 'bg-[#0F4C5C]/8' : ''
                                            }`}
                                        >
                                            <p
                                                className={`text-xs font-semibold ${
                                                    d.isToday ? 'text-[#0F4C5C]' : 'text-[#0F172A]'
                                                }`}
                                            >
                                                {d.label}
                                            </p>
                                            <p className="text-[11px] text-slate-500 tabular-nums mt-0.5 flex items-center justify-center gap-1">
                                                {d.date}
                                                {d.isToday && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
                                                )}
                                            </p>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {shifts.map((shift) => (
                                    <tr key={shift.key} className="border-b last:border-b-0 border-[#DCE8E5]">
                                        <td className="px-3 py-4 align-top bg-[#F4F8F7]/60 border-r border-[#DCE8E5]">
                                            <p className="text-xs font-semibold text-[#0F4C5C]">{shift.label}</p>
                                            <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">{shift.time}</p>
                                        </td>
                                        {days.map((d) => {
                                            const cellItems = filteredSchedules.filter(
                                                (s) => s.day === d.key && s.shift === shift.key
                                            );
                                            return (
                                                <td
                                                    key={`${shift.key}-${d.key}`}
                                                    className={`p-2 align-top border-r last:border-r-0 border-[#DCE8E5] min-h-[120px] ${
                                                        d.isToday ? 'bg-[#0F4C5C]/[0.03]' : ''
                                                    }`}
                                                >
                                                    <div className="space-y-2 min-h-[96px]">
                                                        {cellItems.map((item) => {
                                                            const isOngoing = item.status === 'ongoing';
                                                            return (
                                                                <button
                                                                    key={item.id}
                                                                    type="button"
                                                                    onClick={() => setSelectedSession(item)}
                                                                    className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                                                                        isOngoing
                                                                            ? 'bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-xs'
                                                                            : 'bg-[#F4F8F7] hover:bg-[#ECF3F1] text-[#0F172A] border-[#DCE8E5]'
                                                                    }`}
                                                                >
                                                                    <p
                                                                        className={`text-[11px] font-semibold tabular-nums flex items-center gap-1 ${
                                                                            isOngoing ? 'text-[#FCD34D]' : 'text-[#0F4C5C]'
                                                                        }`}
                                                                    >
                                                                        <Clock size={11} />
                                                                        {item.time}
                                                                    </p>
                                                                    <p className="text-xs font-semibold mt-1 leading-snug line-clamp-2">
                                                                        {item.className}
                                                                    </p>
                                                                    <p
                                                                        className={`text-[11px] mt-1 truncate ${
                                                                            isOngoing ? 'text-white/80' : 'text-slate-500'
                                                                        }`}
                                                                    >
                                                                        {item.room} • {item.teacher}
                                                                    </p>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {selectedSession && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                    {selectedSession.classId} • {days.find((d) => d.key === selectedSession.day)?.label}
                                </p>
                                <h2 className="font-serif text-xl font-semibold text-[#0F172A] mt-0.5">
                                    {selectedSession.className}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedSession(null)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] transition cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 tabular-nums">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-500">Trạng thái</span>
                                <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                        (statusBadgeMap[selectedSession.status] || statusBadgeMap.upcoming).className
                                    }`}
                                >
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                            (statusBadgeMap[selectedSession.status] || statusBadgeMap.upcoming).dot
                                        }`}
                                    />
                                    {(statusBadgeMap[selectedSession.status] || statusBadgeMap.upcoming).label}
                                </span>
                            </div>

                            <div className="bg-[#F4F8F7] rounded-xl p-4 space-y-2.5 text-sm">
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Clock size={14} /> Khung giờ
                                    </span>
                                    <span className="font-semibold text-[#0F172A]">{selectedSession.time}</span>
                                </p>
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <MapPin size={14} /> Phòng học
                                    </span>
                                    <span className="font-semibold text-[#0F172A]">{selectedSession.room}</span>
                                </p>
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Users size={14} /> Sĩ số
                                    </span>
                                    <span className="font-semibold text-[#0F172A]">
                                        {selectedSession.students}/{selectedSession.maxStudents} học viên
                                    </span>
                                </p>
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500">Giáo viên</span>
                                    <span className="font-semibold text-[#0F4C5C]">{selectedSession.teacher}</span>
                                </p>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setSelectedSession(null)}
                                    className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-[#ECF3F1] transition cursor-pointer"
                                >
                                    Đóng
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const classId = selectedSession.classId;
                                        setSelectedSession(null);
                                        onNavigate?.('attendance', { classId });
                                    }}
                                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#0F4C5C] hover:bg-[#0B3A46] text-white transition cursor-pointer"
                                >
                                    Điểm danh ca này
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">Thêm lịch dạy mới</h2>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] transition cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleAddSchedule} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Lớp học</label>
                                <select
                                    required
                                    value={form.classId}
                                    onChange={(e) => handleClassSelectChange(e.target.value)}
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                >
                                    {classes.map((cls) => (
                                        <option key={cls.id} value={cls.id}>
                                            {cls.id} — {cls.name} ({cls.teacher})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Thứ</label>
                                    <select
                                        value={form.day}
                                        onChange={(e) => setForm({ ...form, day: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    >
                                        {days.map((d) => (
                                            <option key={d.key} value={d.key}>
                                                {d.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Ca học</label>
                                    <select
                                        value={form.shift}
                                        onChange={(e) => setForm({ ...form, shift: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    >
                                        {shifts.map((s) => (
                                            <option key={s.key} value={s.key}>
                                                {s.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Khung giờ</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.time}
                                        onChange={(e) => setForm({ ...form, time: e.target.value })}
                                        placeholder="17:30 - 19:00"
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 tabular-nums"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phòng học</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.room}
                                        onChange={(e) => setForm({ ...form, room: e.target.value })}
                                        placeholder="P.201"
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                            </div>

                            {selectedClassForForm && (
                                <div className="bg-[#ECF3F1] rounded-xl px-3.5 py-2.5 text-xs text-[#0F4C5C]">
                                    Giáo viên phụ trách: <strong>{selectedClassForForm.teacher}</strong> • Sĩ số tối đa:{' '}
                                    <strong>{selectedClassForForm.maxStudents} HV</strong>
                                </div>
                            )}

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
                                    {submitting ? 'Đang lưu...' : 'Lưu lịch dạy'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
