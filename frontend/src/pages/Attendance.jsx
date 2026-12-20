import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { attendanceApi, classesApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';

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

function getTodayISO() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export default function Attendance({ initialClassId = null, navTrigger = null }) {
    const [classes, setClasses] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState(() => initialClassId || '');
    const [selectedDate, setSelectedDate] = useState(getTodayISO);
    const [searchTerm, setSearchTerm] = useState('');

    const [rows, setRows] = useState([]);
    const [loadingClasses, setLoadingClasses] = useState(true);
    const [loadingRecords, setLoadingRecords] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [savedNotice, setSavedNotice] = useState('');
    const [classesTick, setClassesTick] = useState(0);
    const [recordsTick, setRecordsTick] = useState(0);
    const [prevNavKey, setPrevNavKey] = useState(`${initialClassId || ''}__${navTrigger || ''}`);

    const noticeTimerRef = useRef(null);

    const navKey = `${initialClassId || ''}__${navTrigger || ''}`;
    if (navKey !== prevNavKey) {
        setPrevNavKey(navKey);
        if (initialClassId && classes.some((c) => c.id === initialClassId)) {
            setSelectedClassId(initialClassId);
            setSavedNotice('');
        }
    }

    useEffect(() => {
        return () => {
            if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
        };
    }, []);

    const loadClasses = useCallback(() => {
        setLoadingClasses(true);
        setError('');
        setClassesTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        classesApi
            .list()
            .then((res) => {
                if (cancelled) return;
                const list = res?.data || [];
                setClasses(list);
                setError('');
                setSelectedClassId((prev) => {
                    if (initialClassId && list.some((c) => c.id === initialClassId)) return initialClassId;
                    if (prev && list.some((c) => c.id === prev)) return prev;
                    return list[0]?.id || '';
                });
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải danh sách lớp học.');
            })
            .finally(() => {
                if (!cancelled) setLoadingClasses(false);
            });
        return () => {
            cancelled = true;
        };
    }, [initialClassId, classesTick]);

    const loadAttendance = useCallback(() => {
        if (!selectedClassId || !selectedDate) return;
        setLoadingRecords(true);
        setError('');
        setRecordsTick((n) => n + 1);
    }, [selectedClassId, selectedDate]);

    useEffect(() => {
        if (!selectedClassId || !selectedDate) return;
        let cancelled = false;
        attendanceApi
            .getByClassAndDate(selectedClassId, selectedDate)
            .then((res) => {
                if (!cancelled) {
                    setRows(res?.records || []);
                    setError('');
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải dữ liệu điểm danh.');
            })
            .finally(() => {
                if (!cancelled) setLoadingRecords(false);
            });
        return () => {
            cancelled = true;
        };
    }, [selectedClassId, selectedDate, recordsTick]);

    const selectedClassObj = useMemo(
        () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
        [classes, selectedClassId]
    );

    const filteredRows = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase();
        if (!keyword) return rows;
        return rows.filter(
            (st) =>
                st.studentName.toLowerCase().includes(keyword) ||
                st.studentId.toLowerCase().includes(keyword)
        );
    }, [rows, searchTerm]);

    const summary = useMemo(() => {
        const counts = { present: 0, late: 0, excused: 0, absent: 0 };
        filteredRows.forEach((st) => {
            const key = st.status || 'present';
            if (counts[key] !== undefined) counts[key] += 1;
        });
        return counts;
    }, [filteredRows]);

    const handleStatusChange = (studentId, status) => {
        setSavedNotice('');
        setRows((prev) =>
            prev.map((row) => (row.studentId === studentId ? { ...row, status } : row))
        );
    };

    const handleNoteChange = (studentId, note) => {
        setSavedNotice('');
        setRows((prev) =>
            prev.map((row) => (row.studentId === studentId ? { ...row, note } : row))
        );
    };

    const handleMarkAllPresent = () => {
        setSavedNotice('');
        const visibleIds = new Set(filteredRows.map((r) => r.studentId));
        setRows((prev) =>
            prev.map((row) =>
                visibleIds.has(row.studentId) ? { ...row, status: 'present' } : row
            )
        );
    };

    const handleSave = async () => {
        if (!selectedClassId || rows.length === 0) return;
        setSaving(true);
        setError('');
        try {
            const res = await attendanceApi.saveBulk({
                classId: selectedClassId,
                date: selectedDate,
                records: rows.map((r) => ({
                    studentId: r.studentId,
                    status: r.status || 'present',
                    note: r.note || '',
                })),
            });
            setSavedNotice(
                res?.message ||
                    `Đã lưu điểm danh lớp ${selectedClassObj?.name || selectedClassId} ngày ${selectedDate}.`
            );
            if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
            noticeTimerRef.current = setTimeout(() => setSavedNotice(''), 4000);
            await loadAttendance();
        } catch (err) {
            setError(err.message || 'Không thể lưu điểm danh.');
        } finally {
            setSaving(false);
        }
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
                        disabled={rows.length === 0 || saving}
                        className="inline-flex items-center gap-2 bg-white hover:bg-[#ECF3F1] disabled:opacity-50 text-[#0F4C5C] border border-[#DCE8E5] px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer"
                    >
                        <CheckCheck size={16} />
                        Có mặt tất cả
                    </button>

                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={rows.length === 0 || saving}
                        className="inline-flex items-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xs transition cursor-pointer"
                    >
                        <Save size={16} />
                        {saving ? 'Đang lưu...' : 'Lưu điểm danh'}
                    </button>
                </div>
            </div>

            <ErrorBanner message={error} onRetry={selectedClassId ? loadAttendance : loadClasses} />

            {savedNotice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    <span>{savedNotice}</span>
                </div>
            )}

            {loadingClasses && classes.length === 0 ? (
                <LoadingState message="Đang tải danh sách lớp học..." />
            ) : (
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
                                value={selectedClassId}
                                onChange={(e) => {
                                    setSelectedClassId(e.target.value);
                                    setSavedNotice('');
                                }}
                                className="text-sm font-medium text-[#0F172A] bg-[#F4F8F7] border border-[#DCE8E5] px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 cursor-pointer"
                            >
                                {classes.map((cls) => (
                                    <option key={cls.id} value={cls.id}>
                                        {cls.id} — {cls.name}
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
                                        setSavedNotice('');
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
                                {loadingRecords ? (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-10 text-center text-slate-500">
                                            Đang tải danh sách điểm danh...
                                        </td>
                                    </tr>
                                ) : filteredRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-10 text-center text-slate-500">
                                            Chưa có học viên nào trong lớp này.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredRows.map((st) => {
                                        const currentStatus = st.status || 'present';
                                        const currentNote = st.note || '';

                                        return (
                                            <tr key={st.studentId} className="hover:bg-[#F4F8F7]/60 transition">
                                                <td className="px-5 py-4 min-w-[200px]">
                                                    <p className="font-semibold text-[#0F172A]">{st.studentName}</p>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        {st.studentId} • Còn {st.remainingSessions}/{st.totalSessions} buổi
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
                                                                    onClick={() => handleStatusChange(st.studentId, opt.key)}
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
                                                        onChange={(e) => handleNoteChange(st.studentId, e.target.value)}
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
            )}
        </div>
    );
}
