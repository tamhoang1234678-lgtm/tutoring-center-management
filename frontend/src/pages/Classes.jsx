import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Plus,
    Search,
    Users,
    Clock,
    MapPin,
    X,
    Calendar,
    Wallet,
} from 'lucide-react';
import { classesApi, teachersApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';
import { formatVND } from '../utils/format';

const statusBadgeMap = {
    active: {
        label: 'Đang mở',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
    },
    upcoming: {
        label: 'Sắp khai giảng',
        className: 'bg-[#FEF3C7] text-amber-800 border-amber-200',
        dot: 'bg-[#F59E0B]',
    },
    completed: {
        label: 'Đã kết thúc',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
        dot: 'bg-slate-400',
    },
};

export default function Classes({ user, onNavigate, initialClassId = null, navTrigger = null }) {
    const isAdmin = !user || user.role === 'admin';

    const [classes, setClasses] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedClass, setSelectedClass] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [prevNavKey, setPrevNavKey] = useState(`${initialClassId || ''}__${navTrigger || ''}`);
    const [reloadTick, setReloadTick] = useState(0);

    const [form, setForm] = useState({
        name: '',
        subject: 'Toán học',
        teacherId: '',
        room: 'P.201',
        schedule: 'T2, T4 • 17:30 - 19:00',
        maxStudents: 20,
        totalSessions: 24,
        tuitionFee: 2000000,
        description: '',
    });

    const navKey = `${initialClassId || ''}__${navTrigger || ''}`;
    if (navKey !== prevNavKey) {
        setPrevNavKey(navKey);
        if (initialClassId) {
            const matched = classes.find((c) => c.id === initialClassId);
            if (matched) {
                setStatusFilter('all');
                setSearchTerm('');
                setSelectedClass(matched);
            }
        }
    }

    const loadData = useCallback(() => {
        setLoading(true);
        setError('');
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            classesApi.list(),
            isAdmin ? teachersApi.list() : Promise.resolve({ data: [] }),
        ])
            .then(([clsRes, teachersRes]) => {
                if (cancelled) return;
                const classList = clsRes?.data || [];
                const teacherList = teachersRes?.data || [];
                setClasses(classList);
                setTeachers(teacherList);
                setError('');
                setForm((prev) => ({
                    ...prev,
                    teacherId: prev.teacherId || teacherList[0]?.id || '',
                }));
                if (initialClassId) {
                    const matched = classList.find((c) => c.id === initialClassId);
                    if (matched) setSelectedClass(matched);
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải danh sách lớp học.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isAdmin, reloadTick, initialClassId]);

    const filteredClasses = useMemo(() => {
        return classes.filter((cls) => {
            const keyword = searchTerm.trim().toLowerCase();
            const matchSearch =
                !keyword ||
                cls.name.toLowerCase().includes(keyword) ||
                cls.id.toLowerCase().includes(keyword) ||
                cls.teacher.toLowerCase().includes(keyword) ||
                cls.subject.toLowerCase().includes(keyword);
            const matchStatus = statusFilter === 'all' || cls.status === statusFilter;
            return matchSearch && matchStatus;
        });
    }, [classes, searchTerm, statusFilter]);

    const summary = useMemo(() => {
        const total = classes.length;
        const active = classes.filter((c) => c.status === 'active').length;
        const upcoming = classes.filter((c) => c.status === 'upcoming').length;
        const totalStudents = classes.reduce((sum, c) => sum + c.students, 0);
        const totalCapacity = classes.reduce((sum, c) => sum + c.maxStudents, 0);
        const fillRate = totalCapacity ? Math.round((totalStudents / totalCapacity) * 100) : 0;
        return { total, active, upcoming, fillRate };
    }, [classes]);

    const handleAddClass = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            await classesApi.create({
                name: form.name.trim(),
                subject: form.subject,
                teacherId: form.teacherId || teachers[0]?.id,
                room: form.room.trim(),
                schedule: form.schedule.trim(),
                maxStudents: Number(form.maxStudents) || 20,
                totalSessions: Number(form.totalSessions) || 24,
                tuitionFee: Number(form.tuitionFee) || 0,
                status: 'upcoming',
                description: form.description.trim() || 'Lớp học mới mở, đang nhận học viên đăng ký.',
            });
            setForm({
                name: '',
                subject: 'Toán học',
                teacherId: teachers[0]?.id || '',
                room: 'P.201',
                schedule: 'T2, T4 • 17:30 - 19:00',
                maxStudents: 20,
                totalSessions: 24,
                tuitionFee: 2000000,
                description: '',
            });
            setIsModalOpen(false);
            await loadData();
        } catch (err) {
            setError(err.message || 'Không thể tạo lớp học mới.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Quản lý lớp học
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Theo dõi sĩ số, tiến độ giảng dạy và phân công giáo viên theo từng lớp
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="inline-flex items-center justify-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xs transition cursor-pointer"
                    >
                        <Plus size={16} />
                        Tạo lớp mới
                    </button>
                )}
            </div>

            <ErrorBanner message={error} onRetry={loadData} />

            {loading && classes.length === 0 ? (
                <LoadingState message="Đang tải danh sách lớp học..." />
            ) : (
                <div className="bg-white rounded-xl border border-[#DCE8E5] overflow-hidden">
                    {/* Inline Summary Strip */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE8E5] border-b border-[#DCE8E5] bg-[#F4F8F7]/60 tabular-nums">
                        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                            <span className="text-xs font-medium text-slate-500">Tổng số lớp</span>
                            <span className="text-xl font-bold text-[#0F172A]">{summary.total}</span>
                        </div>
                        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                            <span className="text-xs font-medium text-slate-500">Đang hoạt động</span>
                            <span className="text-xl font-bold text-[#0F4C5C]">{summary.active}</span>
                        </div>
                        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                            <span className="text-xs font-medium text-slate-500">Sắp khai giảng</span>
                            <span className="text-xl font-bold text-amber-700">{summary.upcoming}</span>
                        </div>
                        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                            <span className="text-xs font-medium text-slate-500">Tỷ lệ lấp đầy</span>
                            <span className="text-xl font-bold text-[#0F172A]">{summary.fillRate}%</span>
                        </div>
                    </div>

                    {/* Toolbar */}
                    <div className="p-4 sm:p-5 border-b border-[#DCE8E5] flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="relative flex-1 max-w-md">
                            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Tìm theo tên lớp, mã lớp hoặc giáo viên..."
                                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {[
                                { key: 'all', label: 'Tất cả' },
                                { key: 'active', label: 'Đang mở' },
                                { key: 'upcoming', label: 'Sắp khai giảng' },
                                { key: 'completed', label: 'Đã kết thúc' },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setStatusFilter(tab.key)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                        statusFilter === tab.key
                                            ? 'bg-[#0F4C5C] text-white'
                                            : 'bg-[#F4F8F7] text-slate-600 hover:bg-[#DCE8E5]/70'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Classes Data Table */}
                    <div className="overflow-x-auto tabular-nums">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-[#F4F8F7] text-slate-600 text-xs uppercase tracking-wider border-b border-[#DCE8E5]">
                                <tr>
                                    <th className="px-5 py-3.5 font-semibold">Lớp học</th>
                                    <th className="px-5 py-3.5 font-semibold">Lịch học & Phòng</th>
                                    <th className="px-5 py-3.5 font-semibold">Giáo viên</th>
                                    <th className="px-5 py-3.5 font-semibold">Sĩ số</th>
                                    <th className="px-5 py-3.5 font-semibold">Tiến độ</th>
                                    <th className="px-5 py-3.5 font-semibold">Trạng thái</th>
                                    <th className="px-5 py-3.5 font-semibold text-right">Học phí</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#DCE8E5]">
                                {filteredClasses.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-12 text-center text-slate-500 text-sm">
                                            Không tìm thấy lớp học phù hợp với bộ lọc hiện tại.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredClasses.map((cls) => {
                                        const badge = statusBadgeMap[cls.status] || statusBadgeMap.active;
                                        const fillPercent =
                                            cls.maxStudents > 0
                                                ? Math.round((cls.students / cls.maxStudents) * 100)
                                                : 0;
                                        const progressPercent =
                                            cls.totalSessions > 0
                                                ? Math.round((cls.completedSessions / cls.totalSessions) * 100)
                                                : 0;

                                        return (
                                            <tr
                                                key={cls.id}
                                                onClick={() => setSelectedClass(cls)}
                                                className="group hover:bg-[#ECF3F1]/60 transition cursor-pointer"
                                            >
                                                <td className="px-5 py-4">
                                                    <p className="font-semibold text-[#0F172A] group-hover:text-[#0F4C5C] transition">
                                                        {cls.name}
                                                    </p>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        {cls.id} • {cls.subject}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p className="text-slate-700 font-medium flex items-center gap-1.5">
                                                        <Clock size={13} className="text-[#0F4C5C] shrink-0" />
                                                        <span>{cls.schedule}</span>
                                                    </p>
                                                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                                                        <MapPin size={13} className="text-slate-400 shrink-0" />
                                                        <span>{cls.room}</span>
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4 font-medium text-[#0F172A]">
                                                    {cls.teacher}
                                                </td>
                                                <td className="px-5 py-4 w-40">
                                                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                                                        <span className="text-[#0F172A]">
                                                            {cls.students}/{cls.maxStudents} HV
                                                        </span>
                                                        <span className="text-slate-500">{fillPercent}%</span>
                                                    </div>
                                                    <div className="w-full h-1.5 bg-[#DCE8E5] rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-[#0F4C5C] rounded-full"
                                                            style={{ width: `${Math.min(fillPercent, 100)}%` }}
                                                        />
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 text-xs text-slate-600">
                                                    <span className="font-semibold text-[#0F172A]">
                                                        {cls.completedSessions}/{cls.totalSessions}
                                                    </span>{' '}
                                                    buổi ({progressPercent}%)
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${badge.className}`}
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                                                        {badge.label}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-right">
                                                    <span className="font-semibold text-[#0F4C5C] whitespace-nowrap">
                                                        {formatVND(cls.tuitionFee)}
                                                    </span>
                                                    <span className="block text-[11px] font-medium text-slate-400 group-hover:text-[#0F4C5C] transition">
                                                        Chi tiết →
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {selectedClass && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                    {selectedClass.id} • {selectedClass.subject}
                                </p>
                                <h2 className="font-serif text-xl font-semibold text-[#0F172A] mt-0.5">
                                    {selectedClass.name}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedClass(null)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] transition cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 tabular-nums">
                            <p className="text-sm text-slate-600 leading-relaxed">{selectedClass.description}</p>

                            <div className="bg-[#F4F8F7] rounded-xl p-4 space-y-2.5 text-sm">
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Clock size={14} /> Lịch học
                                    </span>
                                    <span className="font-semibold text-[#0F172A]">{selectedClass.schedule}</span>
                                </p>
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <MapPin size={14} /> Phòng học
                                    </span>
                                    <span className="font-semibold text-[#0F172A]">{selectedClass.room}</span>
                                </p>
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Calendar size={14} /> Ngày khai giảng
                                    </span>
                                    <span className="font-semibold text-[#0F172A]">{selectedClass.startDate}</span>
                                </p>
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Users size={14} /> Sĩ số
                                    </span>
                                    <span className="font-semibold text-[#0F172A]">
                                        {selectedClass.students}/{selectedClass.maxStudents} học viên
                                    </span>
                                </p>
                                <p className="flex items-center justify-between">
                                    <span className="text-slate-500 flex items-center gap-1.5">
                                        <Wallet size={14} /> Học phí khóa
                                    </span>
                                    <span className="font-semibold text-[#0F4C5C]">
                                        {formatVND(selectedClass.tuitionFee)}
                                    </span>
                                </p>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const classId = selectedClass.id;
                                        setSelectedClass(null);
                                        onNavigate?.('students', { classId });
                                    }}
                                    className="px-4 py-2 rounded-xl text-sm font-semibold text-[#0F4C5C] bg-[#ECF3F1] hover:bg-[#DCE8E5] transition cursor-pointer"
                                >
                                    Xem học viên
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const classId = selectedClass.id;
                                        setSelectedClass(null);
                                        onNavigate?.('attendance', { classId });
                                    }}
                                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#0F4C5C] hover:bg-[#0B3A46] text-white transition cursor-pointer"
                                >
                                    Điểm danh lớp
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
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">Tạo lớp học mới</h2>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] transition cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleAddClass} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tên lớp học</label>
                                <input
                                    type="text"
                                    required
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    placeholder="Ví dụ: Hóa học 12 - Luyện đề"
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Môn học</label>
                                    <select
                                        value={form.subject}
                                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    >
                                        <option value="Toán học">Toán học</option>
                                        <option value="Tiếng Anh">Tiếng Anh</option>
                                        <option value="Vật lý">Vật lý</option>
                                        <option value="Hóa học">Hóa học</option>
                                        <option value="Tin học">Tin học</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Giáo viên</label>
                                    <select
                                        required
                                        value={form.teacherId}
                                        onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    >
                                        {teachers.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.id} — {t.shortName}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phòng học</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.room}
                                        onChange={(e) => setForm({ ...form, room: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Học phí khóa (VNĐ)</label>
                                    <input
                                        type="number"
                                        min={0}
                                        step={50000}
                                        required
                                        value={form.tuitionFee}
                                        onChange={(e) => setForm({ ...form, tuitionFee: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 tabular-nums"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Lịch học</label>
                                <input
                                    type="text"
                                    required
                                    value={form.schedule}
                                    onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 tabular-nums"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Sĩ số tối đa</label>
                                    <input
                                        type="number"
                                        min={1}
                                        required
                                        value={form.maxStudents}
                                        onChange={(e) => setForm({ ...form, maxStudents: e.target.value })}
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 tabular-nums"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tổng số buổi</label>
                                    <input
                                        type="number"
                                        min={1}
                                        required
                                        value={form.totalSessions}
                                        onChange={(e) => setForm({ ...form, totalSessions: e.target.value })}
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
                                    {submitting ? 'Đang lưu...' : 'Lưu lớp học'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
