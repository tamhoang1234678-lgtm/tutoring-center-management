import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Plus,
    Calendar,
    Users,
    CheckCircle2,
    Clock,
    FileText,
    ArrowRight,
    X,
    MessageSquare,
    ClipboardList,
    Save,
} from 'lucide-react';
import { assignmentsApi, classesApi, feedbacksApi, studentsApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';

const columns = [
    { key: 'open', label: 'Đang giao', badge: 'bg-[#FEF3C7] text-amber-800' },
    { key: 'grading', label: 'Chờ chấm', badge: 'bg-sky-50 text-sky-700' },
    { key: 'closed', label: 'Hoàn thành', badge: 'bg-emerald-50 text-emerald-700' },
];

const FEEDBACK_TAGS = [
    { label: 'Tích cực', tagType: 'positive' },
    { label: 'Xuất sắc', tagType: 'positive' },
    { label: 'Cần lưu ý', tagType: 'warning' },
];

function getDefaultDueDateISO() {
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export default function Assignments() {
    const [activeTab, setActiveTab] = useState('assignments');
    const [items, setItems] = useState([]);
    const [feedbacks, setFeedbacks] = useState([]);
    const [classes, setClasses] = useState([]);
    const [students, setStudents] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [selectedId, setSelectedId] = useState('');
    const [classFilter, setClassFilter] = useState('all');
    const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

    // Inline score editing drafts keyed by `${assignmentId}__${studentId}`
    const [gradeDrafts, setGradeDrafts] = useState({});
    const [savingGradeKey, setSavingGradeKey] = useState('');

    const [form, setForm] = useState({
        title: '',
        classId: '',
        dueDate: getDefaultDueDateISO(),
        description: '',
    });

    const [fbForm, setFbForm] = useState({
        classId: '',
        studentId: '',
        tag: 'Tích cực',
        content: '',
    });

    const [reloadTick, setReloadTick] = useState(0);

    const loadAll = useCallback(() => {
        setLoading(true);
        setError('');
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            assignmentsApi.list(),
            feedbacksApi.list(),
            classesApi.list(),
            studentsApi.list(),
        ])
            .then(([asgRes, fbRes, clsRes, stRes]) => {
                if (cancelled) return;
                const asgList = asgRes?.data || [];
                const fbList = fbRes?.data || [];
                const clsList = clsRes?.data || [];
                const stList = stRes?.data || [];

                setItems(asgList);
                setFeedbacks(fbList);
                setClasses(clsList);
                setStudents(stList);
                setError('');

                setSelectedId((prev) => {
                    if (prev && asgList.some((a) => a.id === prev)) return prev;
                    return asgList[0]?.id || '';
                });

                if (clsList.length > 0) {
                    const firstClassId = clsList[0].id;
                    const firstStudent = stList.find((s) => s.classId === firstClassId) || stList[0];
                    setForm((prev) => ({ ...prev, classId: prev.classId || firstClassId }));
                    setFbForm((prev) => ({
                        ...prev,
                        classId: prev.classId || firstClassId,
                        studentId: prev.studentId || firstStudent?.id || '',
                    }));
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải dữ liệu bài tập & nhận xét.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [reloadTick]);

    const filteredItems = useMemo(() => {
        if (classFilter === 'all') return items;
        return items.filter((item) => item.classId === classFilter);
    }, [items, classFilter]);

    const filteredFeedbacks = useMemo(() => {
        if (classFilter === 'all') return feedbacks;
        return feedbacks.filter((fb) => fb.classId === classFilter);
    }, [feedbacks, classFilter]);

    const activeItem = useMemo(() => {
        if (filteredItems.length === 0) return null;
        return filteredItems.find((i) => i.id === selectedId) || filteredItems[0];
    }, [filteredItems, selectedId]);

    const fbClassStudents = useMemo(
        () => students.filter((s) => s.classId === fbForm.classId),
        [students, fbForm.classId]
    );

    const moveStatus = async (id, nextStatus) => {
        setError('');
        try {
            const updated = await assignmentsApi.updateStatus(id, nextStatus);
            setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
        } catch (err) {
            setError(err.message || 'Không thể cập nhật trạng thái bài tập.');
        }
    };

    const handleAddAssignment = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const created = await assignmentsApi.create({
                title: form.title.trim(),
                classId: form.classId || classes[0]?.id,
                dueDate: form.dueDate,
                description: form.description.trim() || 'Chưa có hướng dẫn thêm.',
            });
            setSelectedId(created.id);
            setForm({
                title: '',
                classId: classes[0]?.id || '',
                dueDate: getDefaultDueDateISO(),
                description: '',
            });
            setIsAssignmentModalOpen(false);
            await loadAll();
        } catch (err) {
            setError(err.message || 'Không thể giao bài tập mới.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSaveSubmissionGrade = async (assignmentId, sub) => {
        const key = `${assignmentId}__${sub.studentId}`;
        const draft = gradeDrafts[key] ?? {
            score: sub.score ?? '',
            comment: sub.comment ?? '',
        };
        const numericScore =
            draft.score === '' || draft.score === null || draft.score === undefined
                ? null
                : Number(draft.score);

        setSavingGradeKey(key);
        setError('');
        try {
            await assignmentsApi.gradeSubmission(assignmentId, sub.studentId, {
                status: numericScore !== null ? 'graded' : 'submitted',
                score: numericScore,
                comment: String(draft.comment || '').trim(),
            });
            await loadAll();
        } catch (err) {
            setError(err.message || 'Không thể lưu điểm bài nộp.');
        } finally {
            setSavingGradeKey('');
        }
    };

    const handleFeedbackClassChange = (nextClassId) => {
        const firstStudent = students.find((s) => s.classId === nextClassId);
        setFbForm((prev) => ({
            ...prev,
            classId: nextClassId,
            studentId: firstStudent?.id || '',
        }));
    };

    const handleAddFeedback = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const tagMeta =
                FEEDBACK_TAGS.find((t) => t.label === fbForm.tag) || FEEDBACK_TAGS[0];
            await feedbacksApi.create({
                classId: fbForm.classId || classes[0]?.id,
                studentId: fbForm.studentId || fbClassStudents[0]?.id || students[0]?.id,
                tag: tagMeta.label,
                tagType: tagMeta.tagType,
                content: fbForm.content.trim(),
            });
            setFbForm((prev) => ({ ...prev, content: '' }));
            setIsFeedbackModalOpen(false);
            await loadAll();
        } catch (err) {
            setError(err.message || 'Không thể lưu nhận xét.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Bài tập & Nhận xét
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Quản lý tiến độ giao bài, chấm điểm theo trạng thái và ghi nhận nhận xét giáo viên
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <select
                        value={classFilter}
                        onChange={(e) => setClassFilter(e.target.value)}
                        className="px-3.5 py-2 text-sm rounded-xl bg-white border border-[#DCE8E5] text-[#0F4C5C] font-medium focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 cursor-pointer"
                    >
                        <option value="all">Tất cả lớp học</option>
                        {classes.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                                {cls.id} — {cls.name}
                            </option>
                        ))}
                    </select>

                    {activeTab === 'assignments' ? (
                        <button
                            type="button"
                            onClick={() => setIsAssignmentModalOpen(true)}
                            className="inline-flex items-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer"
                        >
                            <Plus size={16} />
                            Giao bài mới
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setIsFeedbackModalOpen(true)}
                            className="inline-flex items-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer"
                        >
                            <Plus size={16} />
                            Thêm nhận xét
                        </button>
                    )}
                </div>
            </div>

            <ErrorBanner message={error} onRetry={loadAll} />

            {/* 2-Tab Switcher */}
            <div className="inline-flex bg-white border border-[#DCE8E5] p-1 rounded-xl">
                <button
                    type="button"
                    onClick={() => setActiveTab('assignments')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                        activeTab === 'assignments'
                            ? 'bg-[#0F4C5C] text-white'
                            : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                >
                    <ClipboardList size={15} />
                    Bài tập ({filteredItems.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('feedback')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                        activeTab === 'feedback'
                            ? 'bg-[#0F4C5C] text-white'
                            : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                >
                    <MessageSquare size={15} />
                    Nhận xét giáo viên ({filteredFeedbacks.length})
                </button>
            </div>

            {loading && items.length === 0 && feedbacks.length === 0 ? (
                <LoadingState message="Đang tải bài tập và nhận xét..." />
            ) : activeTab === 'assignments' ? (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4">
                        {columns.map((col) => {
                            const colItems = filteredItems.filter((i) => i.status === col.key);
                            return (
                                <div
                                    key={col.key}
                                    className="bg-[#E6EFEC] rounded-xl p-3 space-y-3 min-h-[420px]"
                                >
                                    <div className="flex items-center justify-between px-1">
                                        <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${col.badge}`}>
                                            {col.label}
                                        </span>
                                        <span className="text-xs font-semibold text-slate-600 tabular-nums">
                                            {colItems.length}
                                        </span>
                                    </div>

                                    <div className="space-y-2.5">
                                        {colItems.map((item) => {
                                            const isSelected = activeItem?.id === item.id;
                                            const percent =
                                                item.total > 0
                                                    ? Math.round((item.submitted / item.total) * 100)
                                                    : 0;
                                            return (
                                                <div
                                                    key={item.id}
                                                    onClick={() => setSelectedId(item.id)}
                                                    className={`bg-white rounded-xl p-3.5 border transition cursor-pointer space-y-2.5 ${
                                                        isSelected
                                                            ? 'border-[#0F4C5C] ring-2 ring-[#0F4C5C]/15'
                                                            : 'border-[#DCE8E5] hover:border-[#0F4C5C]/40'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="text-[11px] font-semibold text-[#0F4C5C] bg-[#ECF3F1] px-2 py-0.5 rounded-md">
                                                            {item.classId} • {item.className}
                                                        </span>
                                                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                                                            {item.id}
                                                        </span>
                                                    </div>

                                                    <p className="text-sm font-semibold text-[#0F172A] leading-snug">
                                                        {item.title}
                                                    </p>

                                                    <div className="space-y-1 tabular-nums">
                                                        <div className="flex justify-between text-[11px] text-slate-500">
                                                            <span className="flex items-center gap-1">
                                                                <Users size={12} /> {item.submitted}/{item.total} bài nộp
                                                            </span>
                                                            <span>{percent}%</span>
                                                        </div>
                                                        <div className="w-full h-1.5 bg-[#ECF3F1] rounded-full overflow-hidden">
                                                            <div
                                                                className="h-full bg-[#0F4C5C] rounded-full"
                                                                style={{ width: `${Math.min(percent, 100)}%` }}
                                                            />
                                                        </div>
                                                    </div>

                                                    <p className="text-[11px] text-slate-500 flex items-center gap-1 tabular-nums">
                                                        <Calendar size={12} /> Hạn: {item.dueDate}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {activeItem ? (
                        <div className="xl:col-span-4 bg-white rounded-xl border border-[#DCE8E5] p-5 space-y-5 sticky top-20">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="text-xs font-semibold text-[#0F4C5C]">
                                        {activeItem.classId} • {activeItem.className} • {activeItem.teacher}
                                    </p>
                                    <h2 className="font-serif text-xl font-semibold text-[#0F172A] mt-0.5">
                                        {activeItem.title}
                                    </h2>
                                </div>
                                <span className="text-xs tabular-nums text-slate-400">{activeItem.id}</span>
                            </div>

                            <div className="bg-[#F4F8F7] rounded-xl p-3.5 text-sm text-slate-700 flex items-start gap-2.5">
                                <FileText size={16} className="text-[#0F4C5C] shrink-0 mt-0.5" />
                                <p>{activeItem.description}</p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {activeItem.status === 'open' && (
                                    <button
                                        type="button"
                                        onClick={() => moveStatus(activeItem.id, 'grading')}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-[#0F4C5C] text-white hover:bg-[#0B3A46] transition cursor-pointer"
                                    >
                                        Chuyển sang Chờ chấm <ArrowRight size={14} />
                                    </button>
                                )}
                                {activeItem.status === 'grading' && (
                                    <button
                                        type="button"
                                        onClick={() => moveStatus(activeItem.id, 'closed')}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
                                    >
                                        <CheckCircle2 size={14} /> Hoàn tất chấm bài
                                    </button>
                                )}
                                {activeItem.status === 'closed' && (
                                    <span className="w-full py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 text-center flex items-center justify-center gap-1.5">
                                        <CheckCircle2 size={14} /> Đã hoàn thành
                                    </span>
                                )}
                            </div>

                            <div className="space-y-3 pt-2 border-t border-[#DCE8E5]">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Danh sách bài nộp & Chấm điểm nhanh
                                </h3>
                                {!activeItem.submissions || activeItem.submissions.length === 0 ? (
                                    <p className="text-xs text-slate-400">Chưa có học viên nào nộp bài.</p>
                                ) : (
                                    activeItem.submissions.map((sub) => {
                                        const isSubmitted = sub.status === 'submitted' || sub.status === 'graded';
                                        const hasScore = sub.score !== '' && sub.score !== null && sub.score !== undefined;
                                        const key = `${activeItem.id}__${sub.studentId}`;
                                        const draft = gradeDrafts[key] ?? {
                                            score: sub.score ?? '',
                                            comment: sub.comment ?? '',
                                        };
                                        const isSavingGrade = savingGradeKey === key;

                                        return (
                                            <div
                                                key={sub.studentId}
                                                className="py-2.5 border-b last:border-b-0 border-[#DCE8E5]/60 space-y-2 tabular-nums"
                                            >
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="font-medium text-[#0F172A]">
                                                        {sub.studentName}{' '}
                                                        <span className="text-xs text-slate-400">({sub.studentId})</span>
                                                    </span>
                                                    {isSubmitted ? (
                                                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                                            {hasScore ? `${sub.score} điểm` : 'Chờ chấm'}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs font-semibold text-amber-700 bg-[#FEF3C7] px-2 py-0.5 rounded-full flex items-center gap-1">
                                                            <Clock size={11} /> Chưa nộp
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        max={10}
                                                        step={0.5}
                                                        placeholder="Điểm"
                                                        value={draft.score}
                                                        onChange={(e) =>
                                                            setGradeDrafts((prev) => ({
                                                                ...prev,
                                                                [key]: { ...draft, score: e.target.value },
                                                            }))
                                                        }
                                                        className="w-16 px-2 py-1 text-xs rounded-lg bg-[#F4F8F7] border border-[#DCE8E5]"
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="Nhận xét bài làm..."
                                                        value={draft.comment}
                                                        onChange={(e) =>
                                                            setGradeDrafts((prev) => ({
                                                                ...prev,
                                                                [key]: { ...draft, comment: e.target.value },
                                                            }))
                                                        }
                                                        className="flex-1 min-w-0 px-2.5 py-1 text-xs rounded-lg bg-[#F4F8F7] border border-[#DCE8E5]"
                                                    />
                                                    <button
                                                        type="button"
                                                        disabled={isSavingGrade}
                                                        onClick={() => handleSaveSubmissionGrade(activeItem.id, sub)}
                                                        title="Lưu điểm bài nộp"
                                                        className="p-1.5 rounded-lg bg-[#ECF3F1] hover:bg-[#0F4C5C] hover:text-white text-[#0F4C5C] transition cursor-pointer shrink-0 disabled:opacity-50"
                                                    >
                                                        <Save size={13} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="xl:col-span-4 bg-white rounded-xl border border-[#DCE8E5] p-6 text-center text-sm text-slate-500">
                            Chưa có bài tập nào cho lớp học đang chọn.
                        </div>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredFeedbacks.length === 0 ? (
                        <div className="md:col-span-2 bg-white rounded-xl border border-[#DCE8E5] p-10 text-center text-sm text-slate-500">
                            Chưa có nhận xét giáo viên nào cho lớp học đang chọn.
                        </div>
                    ) : (
                        filteredFeedbacks.map((fb) => (
                            <div
                                key={fb.id}
                                className="bg-white rounded-xl border border-[#DCE8E5] p-5 space-y-3 hover:border-[#0F4C5C]/40 transition"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-semibold text-[#0F172A] text-base">
                                            {fb.studentName}{' '}
                                            {fb.studentId && (
                                                <span className="text-xs font-medium text-slate-400 tabular-nums">
                                                    ({fb.studentId})
                                                </span>
                                            )}
                                        </p>
                                        <p className="text-xs text-[#0F4C5C] font-medium mt-0.5">
                                            {fb.classId} • {fb.className}
                                        </p>
                                    </div>
                                    <span
                                        className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 border ${
                                            fb.tagType === 'positive'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-[#FEF3C7] text-amber-800 border-amber-200'
                                        }`}
                                    >
                                        {fb.tag}
                                    </span>
                                </div>

                                <p className="text-sm text-slate-700 leading-relaxed bg-[#F4F8F7] rounded-xl p-3.5">
                                    {fb.content}
                                </p>

                                <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums pt-1">
                                    <span className="font-medium text-slate-600">{fb.teacher}</span>
                                    <span>
                                        {fb.id} • {fb.date}
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {isAssignmentModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">Giao bài tập mới</h2>
                            <button
                                type="button"
                                onClick={() => setIsAssignmentModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleAddAssignment} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tiêu đề</label>
                                <input
                                    type="text"
                                    required
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                    placeholder="Ví dụ: Bài tập hàm số chương 1"
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Lớp</label>
                                    <select
                                        value={form.classId}
                                        onChange={(e) => setForm({ ...form, classId: e.target.value })}
                                        className="w-full px-3 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                    >
                                        {classes.map((cls) => (
                                            <option key={cls.id} value={cls.id}>
                                                {cls.id} — {cls.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Hạn nộp</label>
                                    <input
                                        type="date"
                                        required
                                        value={form.dueDate}
                                        onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                                        className="w-full px-3 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] tabular-nums"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Hướng dẫn</label>
                                <textarea
                                    rows={3}
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsAssignmentModalOpen(false)}
                                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-[#ECF3F1] rounded-xl cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 text-sm font-semibold bg-[#0F4C5C] disabled:opacity-60 text-white rounded-xl cursor-pointer"
                                >
                                    {submitting ? 'Đang tạo...' : 'Tạo bài tập'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isFeedbackModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">Thêm nhận xét giáo viên</h2>
                            <button
                                type="button"
                                onClick={() => setIsFeedbackModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleAddFeedback} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Lớp học</label>
                                <select
                                    value={fbForm.classId}
                                    onChange={(e) => handleFeedbackClassChange(e.target.value)}
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                >
                                    {classes.map((cls) => (
                                        <option key={cls.id} value={cls.id}>
                                            {cls.id} — {cls.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Học viên</label>
                                    <select
                                        value={fbForm.studentId}
                                        onChange={(e) => setFbForm({ ...fbForm, studentId: e.target.value })}
                                        className="w-full px-3 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                    >
                                        {(fbClassStudents.length > 0 ? fbClassStudents : students).map((st) => (
                                            <option key={st.id} value={st.id}>
                                                {st.name} ({st.id})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phân loại</label>
                                    <select
                                        value={fbForm.tag}
                                        onChange={(e) => setFbForm({ ...fbForm, tag: e.target.value })}
                                        className="w-full px-3 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                    >
                                        {FEEDBACK_TAGS.map((t) => (
                                            <option key={t.label} value={t.label}>
                                                {t.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Nội dung nhận xét</label>
                                <textarea
                                    rows={3}
                                    required
                                    value={fbForm.content}
                                    onChange={(e) => setFbForm({ ...fbForm, content: e.target.value })}
                                    placeholder="Nhập đánh giá tình hình học tập, thái độ hoặc lưu ý cho phụ huynh..."
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsFeedbackModalOpen(false)}
                                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-[#ECF3F1] rounded-xl cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 text-sm font-semibold bg-[#0F4C5C] disabled:opacity-60 text-white rounded-xl cursor-pointer"
                                >
                                    {submitting ? 'Đang lưu...' : 'Lưu nhận xét'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
