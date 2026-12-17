import { useMemo, useState } from 'react';
import {
    CheckCircle2,
    Clock,
    FileText,
    XCircle,
    Calendar,
    Save,
    CheckCheck,
    Search,
} from 'lucide-react';
import { classesData, studentsData } from '../data/mockData';

const statusOptions = [
    {
        key: 'present',
        label: 'Có mặt',
        activeClass: 'bg-[#0F4C5C] text-white border-[#0F4C5C]',
        icon: CheckCircle2,
    },
    {
        key: 'late',
        label: 'Đi muộn',
        activeClass: 'bg-[#FEF3C7] text-amber-800 border-amber-300',
        icon: Clock,
    },
    {
        key: 'excused',
        label: 'Có phép',
        activeClass: 'bg-slate-200 text-slate-800 border-slate-300',
        icon: FileText,
    },
    {
        key: 'absent',
        label: 'Không phép',
        activeClass: 'bg-red-50 text-red-700 border-red-200',
        icon: XCircle,
    },
];

export default function Attendance() {
    const [selectedClass, setSelectedClass] = useState(classesData[0]?.name || '');
    const [selectedDate, setSelectedDate] = useState('2026-12-18');
    const [searchTerm, setSearchTerm] = useState('');
    const [savedNotice, setSavedNotice] = useState(false);

    const [records, setRecords] = useState(() => {
        const initial = {};
        studentsData.forEach((st) => {
            initial[st.id] = { status: 'present', note: '' };
        });
        return initial;
    });

    const classStudents = useMemo(() => {
        return studentsData.filter((st) => {
            const matchClass = !selectedClass || st.className === selectedClass;
            const keyword = searchTerm.trim().toLowerCase();
            const matchSearch =
                !keyword ||
                st.name.toLowerCase().includes(keyword) ||
                st.id.toLowerCase().includes(keyword);
            return matchClass && matchSearch;
        });
    }, [selectedClass, searchTerm]);

    const summary = useMemo(() => {
        const counts = { present: 0, late: 0, excused: 0, absent: 0 };
        classStudents.forEach((st) => {
            const status = records[st.id]?.status || 'present';
            counts[status] += 1;
        });
        return counts;
    }, [classStudents, records]);

    const handleStatusChange = (studentId, status) => {
        setSavedNotice(false);
        setRecords((prev) => ({
            ...prev,
            [studentId]: { ...prev[studentId], status },
        }));
    };

    const handleNoteChange = (studentId, note) => {
        setSavedNotice(false);
        setRecords((prev) => ({
            ...prev,
            [studentId]: { ...prev[studentId], note },
        }));
    };

    const handleMarkAllPresent = () => {
        setSavedNotice(false);
        setRecords((prev) => {
            const updated = { ...prev };
            classStudents.forEach((st) => {
                updated[st.id] = { ...updated[st.id], status: 'present' };
            });
            return updated;
        });
    };

    const handleSave = () => {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3000);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Điểm danh học viên
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Ghi nhận tình trạng tham gia buổi học và cập nhật chuyên cần theo từng lớp
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={handleMarkAllPresent}
                        className="inline-flex items-center gap-2 bg-white hover:bg-[#ECF3F1] text-[#0F4C5C] border border-[#DCE8E5] px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer"
                    >
                        <CheckCheck size={16} />
                        Có mặt tất cả
                    </button>

                    <button
                        type="button"
                        onClick={handleSave}
                        className="inline-flex items-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xs transition cursor-pointer"
                    >
                        <Save size={16} />
                        Lưu điểm danh
                    </button>
                </div>
            </div>

            {savedNotice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    Đã lưu điểm danh lớp <strong>{selectedClass}</strong> ngày {selectedDate}.
                </div>
            )}

            <div className="bg-white rounded-xl border border-[#DCE8E5] overflow-hidden">
                {/* Inline Attendance Summary Bar */}
                <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE8E5] border-b border-[#DCE8E5] bg-[#F4F8F7]/60 tabular-nums">
                    <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">Có mặt</span>
                        <span className="text-xl font-bold text-[#0F4C5C]">{summary.present}</span>
                    </div>
                    <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">Đi muộn</span>
                        <span className="text-xl font-bold text-amber-700">{summary.late}</span>
                    </div>
                    <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">Có phép</span>
                        <span className="text-xl font-bold text-slate-700">{summary.excused}</span>
                    </div>
                    <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">Không phép</span>
                        <span className="text-xl font-bold text-rose-700">{summary.absent}</span>
                    </div>
                </div>
                <div className="p-4 sm:p-5 border-b border-[#DCE8E5] flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <select
                            value={selectedClass}
                            onChange={(e) => {
                                setSelectedClass(e.target.value);
                                setSavedNotice(false);
                            }}
                            className="text-sm font-medium text-[#0F172A] bg-[#F4F8F7] border border-[#DCE8E5] px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 cursor-pointer"
                        >
                            {classesData.map((cls) => (
                                <option key={cls.id} value={cls.name}>
                                    {cls.name}
                                </option>
                            ))}
                        </select>

                        <div className="relative">
                            <Calendar
                                size={15}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            />
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => {
                                    setSelectedDate(e.target.value);
                                    setSavedNotice(false);
                                }}
                                className="pl-9 pr-3 py-2 text-sm font-medium text-[#0F172A] bg-[#F4F8F7] border border-[#DCE8E5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 tabular-nums cursor-pointer"
                            />
                        </div>
                    </div>

                    <div className="relative w-full md:w-72">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm tên hoặc mã học viên..."
                            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto tabular-nums">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#F4F8F7] text-slate-600 text-xs uppercase tracking-wider">
                        <tr>
                            <th className="px-5 py-3.5 font-semibold">Học viên</th>
                            <th className="px-5 py-3.5 font-semibold">Trạng thái điểm danh</th>
                            <th className="px-5 py-3.5 font-semibold">Ghi chú buổi học</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DCE8E5]">
                        {classStudents.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="px-5 py-10 text-center text-slate-500">
                                    Chưa có học viên nào trong lớp này.
                                </td>
                            </tr>
                        ) : (
                            classStudents.map((st) => {
                                const currentStatus = records[st.id]?.status || 'present';
                                const currentNote = records[st.id]?.note || '';

                                return (
                                    <tr key={st.id} className="hover:bg-[#F4F8F7]/60 transition">
                                        <td className="px-5 py-4 min-w-[200px]">
                                            <p className="font-semibold text-[#0F172A]">{st.name}</p>
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                {st.id} • Còn {st.remainingSessions}/{st.totalSessions} buổi
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {statusOptions.map((opt) => {
                                                    const Icon = opt.icon;
                                                    const isActive = currentStatus === opt.key;
                                                    return (
                                                        <button
                                                            key={opt.key}
                                                            type="button"
                                                            onClick={() => handleStatusChange(st.id, opt.key)}
                                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                                                isActive
                                                                    ? opt.activeClass
                                                                    : 'bg-white text-slate-500 border-[#DCE8E5] hover:bg-[#ECF3F1]/60'
                                                            }`}
                                                        >
                                                            <Icon size={13} />
                                                            {opt.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 min-w-[220px]">
                                            <input
                                                type="text"
                                                value={currentNote}
                                                onChange={(e) => handleNoteChange(st.id, e.target.value)}
                                                placeholder="Thêm ghi chú..."
                                                className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                            />
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
