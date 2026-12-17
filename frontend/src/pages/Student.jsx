import { useMemo, useState } from 'react';
import {
    Plus,
    Search,
    Phone,
    X,
    Mail,
    MapPin,
    Calendar,
    BookOpen,
    MessageSquare,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { studentsData } from '../data/mockData';

const tuitionBadgeMap = {
    paid: {
        label: 'Đã đóng',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
    },
    pending: {
        label: 'Chờ đóng',
        className: 'bg-[#FEF3C7] text-amber-800 border-amber-200',
        dot: 'bg-[#F59E0B]',
    },
    overdue: {
        label: 'Quá hạn',
        className: 'bg-red-50 text-red-700 border-red-200',
        dot: 'bg-red-500',
    },
};

const classOptions = [
    'Tất cả lớp',
    'Toán 12 - Luyện đề',
    'Tiếng Anh giao tiếp B1',
    'Lập trình Python cơ bản',
    'Vật lý 11 - Nâng cao',
];

export default function Students({ user }) {
    const [students, setStudents] = useState(studentsData);
    const [searchTerm, setSearchTerm] = useState('');
    const [classFilter, setClassFilter] = useState('Tất cả lớp');
    const [tuitionFilter, setTuitionFilter] = useState('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);

    const [form, setForm] = useState({
        name: '',
        className: 'Toán 12 - Luyện đề',
        phone: '',
        parentName: '',
        totalSessions: 24,
    });

    const isAdmin = !user || user.role === 'admin';

    const filteredStudents = useMemo(() => {
        return students.filter((st) => {
            const keyword = searchTerm.trim().toLowerCase();
            const matchSearch =
                !keyword ||
                st.name.toLowerCase().includes(keyword) ||
                st.id.toLowerCase().includes(keyword) ||
                st.phone.toLowerCase().includes(keyword);
            const matchClass = classFilter === 'Tất cả lớp' || st.className === classFilter;
            const matchTuition = tuitionFilter === 'all' || st.tuitionStatus === tuitionFilter;
            return matchSearch && matchClass && matchTuition;
        });
    }, [students, searchTerm, classFilter, tuitionFilter]);

    const summary = useMemo(() => {
        const total = students.length;
        const paid = students.filter((s) => s.tuitionStatus === 'paid').length;
        const expiring = students.filter((s) => s.remainingSessions <= 3).length;
        const overdue = students.filter((s) => s.tuitionStatus === 'overdue').length;
        return { total, paid, expiring, overdue };
    }, [students]);

    const handleAddStudent = (e) => {
        e.preventDefault();
        const nextNumber = String(students.length + 1).padStart(3, '0');
        const newStudent = {
            id: `HV${nextNumber}`,
            name: form.name.trim(),
            className: form.className,
            dob: '01/01/2009',
            phone: form.phone.trim(),
            email: 'chua-cap-nhat@tutoros.vn',
            parentName: form.parentName.trim() || 'Chưa cập nhật',
            parentPhone: form.phone.trim(),
            address: 'Đà Nẵng',
            remainingSessions: Number(form.totalSessions) || 24,
            totalSessions: Number(form.totalSessions) || 24,
            tuitionStatus: 'pending',
            tuitionPaid: '0đ',
            tuitionDebt: '0đ',
            status: 'active',
            joinDate: '18/12/2026',
            avgScore: 0,
            attendanceRate: 100,
            attendanceStats: [
                { name: 'Đúng giờ', value: 0, color: '#0F4C5C' },
                { name: 'Đi muộn', value: 0, color: '#F59E0B' },
                { name: 'Có phép', value: 0, color: '#64748B' },
                { name: 'Không phép', value: 0, color: '#EF4444' },
            ],
            notes: [],
        };
        setStudents([newStudent, ...students]);
        setForm({
            name: '',
            className: 'Toán 12 - Luyện đề',
            phone: '',
            parentName: '',
            totalSessions: 24,
        });
        setIsModalOpen(false);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Quản lý học viên
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Bấm vào từng học viên để xem hồ sơ chi tiết, biểu đồ chuyên cần và lịch sử nhận xét
                    </p>
                </div>

                {isAdmin && (
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="inline-flex items-center justify-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xs transition cursor-pointer"
                    >
                        <Plus size={16} />
                        Thêm học viên
                    </button>
                )}
            </div>

            <div className="bg-white rounded-xl border border-[#DCE8E5] overflow-hidden">
                {/* Inline Summary Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE8E5] border-b border-[#DCE8E5] bg-[#F4F8F7]/60 tabular-nums">
                    <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">Tổng học viên</span>
                        <span className="text-xl font-bold text-[#0F172A]">{summary.total}</span>
                    </div>
                    <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">Đã đóng học phí</span>
                        <span className="text-xl font-bold text-[#0F4C5C]">{summary.paid}</span>
                    </div>
                    <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">Sắp hết buổi</span>
                        <span className="text-xl font-bold text-amber-700">{summary.expiring}</span>
                    </div>
                    <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">Quá hạn học phí</span>
                        <span className="text-xl font-bold text-rose-700">{summary.overdue}</span>
                    </div>
                </div>
                <div className="p-4 sm:p-5 border-b border-[#DCE8E5] flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm theo tên, mã HV hoặc số điện thoại..."
                            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <select
                            value={classFilter}
                            onChange={(e) => setClassFilter(e.target.value)}
                            className="text-sm font-medium text-[#0F172A] bg-[#F4F8F7] border border-[#DCE8E5] px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 cursor-pointer"
                        >
                            {classOptions.map((cls) => (
                                <option key={cls} value={cls}>
                                    {cls}
                                </option>
                            ))}
                        </select>

                        <select
                            value={tuitionFilter}
                            onChange={(e) => setTuitionFilter(e.target.value)}
                            className="text-sm font-medium text-[#0F172A] bg-[#F4F8F7] border border-[#DCE8E5] px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 cursor-pointer"
                        >
                            <option value="all">Tất cả học phí</option>
                            <option value="paid">Đã đóng</option>
                            <option value="pending">Chờ đóng</option>
                            <option value="overdue">Quá hạn</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto tabular-nums">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#F4F8F7] text-slate-600 text-xs uppercase tracking-wider">
                        <tr>
                            <th className="px-5 py-3.5 font-semibold">Học viên</th>
                            <th className="px-5 py-3.5 font-semibold">Lớp học</th>
                            <th className="px-5 py-3.5 font-semibold">Phụ huynh / Liên hệ</th>
                            <th className="px-5 py-3.5 font-semibold">Số buổi còn lại</th>
                            <th className="px-5 py-3.5 font-semibold">Học phí</th>
                            <th className="px-5 py-3.5 font-semibold text-right">Điểm TB</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DCE8E5]">
                        {filteredStudents.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                                    Không tìm thấy học viên phù hợp với bộ lọc hiện tại.
                                </td>
                            </tr>
                        ) : (
                            filteredStudents.map((st) => {
                                const badge = tuitionBadgeMap[st.tuitionStatus];
                                const percent = Math.round((st.remainingSessions / st.totalSessions) * 100);
                                const isLow = st.remainingSessions <= 3;

                                return (
                                    <tr
                                        key={st.id}
                                        onClick={() => setSelectedStudent(st)}
                                        className="group hover:bg-[#ECF3F1]/60 transition cursor-pointer"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-[#0F172A]">{st.name}</p>
                                            <p className="text-xs text-slate-500 mt-0.5">{st.id}</p>
                                        </td>
                                        <td className="px-5 py-4 font-medium text-[#0F4C5C]">{st.className}</td>
                                        <td className="px-5 py-4">
                                            <p className="text-slate-700 font-medium">{st.parentName}</p>
                                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                                <Phone size={12} /> {st.phone}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4 w-48">
                                            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                          <span className={isLow ? 'text-amber-700' : 'text-[#0F172A]'}>
                            Còn {st.remainingSessions}/{st.totalSessions} buổi
                          </span>
                                                <span className="text-slate-400">{percent}%</span>
                                            </div>
                                            <div className="w-full h-1.5 bg-[#DCE8E5] rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full ${isLow ? 'bg-[#F59E0B]' : 'bg-[#0F4C5C]'}`}
                                                    style={{ width: `${percent}%` }}
                                                />
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                        <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.className}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                        </span>
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <span className="font-bold text-[#0F4C5C]">
                                                {st.avgScore ? st.avgScore.toFixed(1) : '—'}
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

            {selectedStudent && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex justify-end">
                    <div className="w-full max-w-2xl bg-[#ECF3F1] h-full overflow-y-auto shadow-2xl border-l border-[#DCE8E5] flex flex-col">
                        <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                    Hồ sơ học viên • {selectedStudent.id}
                                </p>
                                <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">
                                    {selectedStudent.name}
                                </h2>
                            </div>
                            <button
                                onClick={() => setSelectedStudent(null)}
                                className="p-2 rounded-xl text-slate-500 hover:bg-[#ECF3F1] transition cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-5 tabular-nums">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-[#0F4C5C] text-white rounded-2xl p-5 flex flex-col justify-between">
                                    <p className="text-xs uppercase tracking-wider text-white/75 font-semibold">
                                        Điểm trung bình
                                    </p>
                                    <p className="text-4xl font-bold mt-2">
                                        {selectedStudent.avgScore ? selectedStudent.avgScore.toFixed(1) : '—'}
                                    </p>
                                    <p className="text-xs text-white/75 mt-2">Đánh giá trên thang điểm 10</p>
                                </div>

                                <div className="bg-white rounded-2xl border border-[#DCE8E5] p-5 flex flex-col justify-between">
                                    <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                                        Tỷ lệ chuyên cần
                                    </p>
                                    <p className="text-4xl font-bold text-[#0F4C5C] mt-2">
                                        {selectedStudent.attendanceRate}%
                                    </p>
                                    <div className="w-full h-2 bg-[#DCE8E5] rounded-full overflow-hidden mt-3">
                                        <div
                                            className="h-full bg-[#F59E0B] rounded-full"
                                            style={{ width: `${selectedStudent.attendanceRate}%` }}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-white rounded-2xl border border-[#DCE8E5] p-5 space-y-3">
                                    <h3 className="font-semibold text-[#0F4C5C] text-sm">Thông tin cá nhân</h3>
                                    <div className="space-y-2.5 text-sm">
                                        <p className="flex items-center gap-2 text-slate-700">
                                            <Calendar size={15} className="text-slate-400" />
                                            Ngày sinh: <span className="font-medium text-[#0F172A]">{selectedStudent.dob}</span>
                                        </p>
                                        <p className="flex items-center gap-2 text-slate-700">
                                            <Phone size={15} className="text-slate-400" />
                                            SĐT: <span className="font-medium text-[#0F172A]">{selectedStudent.phone}</span>
                                        </p>
                                        <p className="flex items-center gap-2 text-slate-700">
                                            <Mail size={15} className="text-slate-400" />
                                            <span className="truncate">{selectedStudent.email}</span>
                                        </p>
                                        <p className="flex items-center gap-2 text-slate-700">
                                            <MapPin size={15} className="text-slate-400" />
                                            <span>{selectedStudent.address}</span>
                                        </p>
                                        <p className="flex items-center gap-2 text-slate-700">
                                            <BookOpen size={15} className="text-slate-400" />
                                            <span className="font-medium text-[#0F4C5C]">{selectedStudent.className}</span>
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-white rounded-2xl border border-[#DCE8E5] p-5 space-y-3">
                                    <h3 className="font-semibold text-[#0F4C5C] text-sm">Phụ huynh & Học phí</h3>
                                    <div className="space-y-2.5 text-sm">
                                        <p className="flex justify-between">
                                            <span className="text-slate-500">Người giám hộ</span>
                                            <span className="font-semibold text-[#0F172A]">{selectedStudent.parentName}</span>
                                        </p>
                                        <p className="flex justify-between">
                                            <span className="text-slate-500">SĐT phụ huynh</span>
                                            <span className="font-medium text-[#0F172A]">{selectedStudent.parentPhone}</span>
                                        </p>
                                        <div className="border-t border-[#DCE8E5] pt-2.5 space-y-2">
                                            <p className="flex justify-between">
                                                <span className="text-slate-500">Đã đóng</span>
                                                <span className="font-semibold text-emerald-700">{selectedStudent.tuitionPaid}</span>
                                            </p>
                                            <p className="flex justify-between">
                                                <span className="text-slate-500">Còn nợ</span>
                                                <span className="font-semibold text-amber-700">{selectedStudent.tuitionDebt}</span>
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl border border-[#DCE8E5] p-5">
                                <h3 className="font-semibold text-[#0F4C5C] text-sm mb-3">Thống kê điểm danh</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                                    <div className="h-44">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={selectedStudent.attendanceStats}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    innerRadius={42}
                                                    outerRadius={66}
                                                    paddingAngle={3}
                                                >
                                                    {selectedStudent.attendanceStats.map((entry) => (
                                                        <Cell key={entry.name} fill={entry.color} />
                                                    ))}
                                                </Pie>
                                                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #DCE8E5', fontSize: '12px' }} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div className="space-y-2">
                                        {selectedStudent.attendanceStats.map((item) => (
                                            <div
                                                key={item.name}
                                                className="flex items-center justify-between text-sm bg-[#F4F8F7] px-3 py-2 rounded-xl"
                                            >
                        <span className="flex items-center gap-2 text-slate-600">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                            {item.name}
                        </span>
                                                <span className="font-semibold text-[#0F172A]">{item.value} buổi</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl border border-[#DCE8E5] p-5">
                                <h3 className="font-semibold text-[#0F4C5C] text-sm flex items-center gap-2 mb-3">
                                    <MessageSquare size={16} />
                                    Nhận xét từ giáo viên
                                </h3>
                                {selectedStudent.notes.length === 0 ? (
                                    <p className="text-sm text-slate-500">Chưa có nhận xét nào cho học viên này.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {selectedStudent.notes.map((note, idx) => (
                                            <div key={idx} className="p-3.5 rounded-xl bg-[#F4F8F7]">
                                                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                                                    <span className="font-semibold text-[#0F4C5C]">{note.teacher}</span>
                                                    <span>{note.date}</span>
                                                </div>
                                                <p className="text-sm text-[#0F172A]">{note.text}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-lg">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">Thêm học viên mới</h2>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] transition cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleAddStudent} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Họ và tên học viên
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    placeholder="Ví dụ: Nguyễn Văn An"
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Lớp đăng ký</label>
                                <select
                                    value={form.className}
                                    onChange={(e) => setForm({ ...form, className: e.target.value })}
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                >
                                    {classOptions.slice(1).map((cls) => (
                                        <option key={cls} value={cls}>
                                            {cls}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Tên phụ huynh
                                    </label>
                                    <input
                                        type="text"
                                        value={form.parentName}
                                        onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                                        placeholder="Nguyễn Văn B"
                                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Số điện thoại
                                    </label>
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
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Tổng số buổi đăng ký
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    required
                                    value={form.totalSessions}
                                    onChange={(e) => setForm({ ...form, totalSessions: e.target.value })}
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 tabular-nums"
                                />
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
                                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#0F4C5C] hover:bg-[#0B3A46] text-white transition cursor-pointer"
                                >
                                    Lưu học viên
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
