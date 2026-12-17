import { useMemo, useState } from 'react';
import {
    Plus,
    Calendar,
    Users,
    CheckCircle2,
    Clock,
    FileText,
    ArrowRight,
    X,
} from 'lucide-react';
import { classesData } from '../data/mockData';

const initialAssignments = [
    {
        id: 'BT01',
        title: 'Đề thi thử THPT Quốc gia số 04',
        className: 'Toán 12 - Luyện đề',
        dueDate: '20/12/2026',
        submitted: 14,
        total: 18,
        status: 'open',
        note: 'Làm phần trắc nghiệm trước, nộp ảnh lời giải câu 45-50.',
        students: [
            { name: 'Nguyễn Minh Quân', submitted: true, score: 8.5 },
            { name: 'Đặng Quốc Bảo', submitted: true, score: 9.0 },
            { name: 'Lê Thảo My', submitted: false, score: null },
        ],
    },
    {
        id: 'BT02',
        title: 'Luyện nghe Part 3 & 4 (Unit 6)',
        className: 'Tiếng Anh giao tiếp B1',
        dueDate: '19/12/2026',
        submitted: 12,
        total: 12,
        status: 'review',
        note: 'Ghi âm đoạn hội thoại 2 phút và nộp link Drive.',
        students: [
            { name: 'Trần Thị Mai', submitted: true, score: null },
            { name: 'Lê Hoàng Yến', submitted: true, score: null },
        ],
    },
    {
        id: 'BT03',
        title: 'Bài tập vòng lặp & List trong Python',
        className: 'Lập trình Python cơ bản',
        dueDate: '15/12/2026',
        submitted: 15,
        total: 15,
        status: 'done',
        note: 'Hoàn thành 5 bài trên hệ thống, chấm tự động.',
        students: [
            { name: 'Phạm Gia Huy', submitted: true, score: 9.5 },
        ],
    },
    {
        id: 'BT04',
        title: 'Chuyên đề Dao động cơ - Mức 3',
        className: 'Vật lý 11 - Nâng cao',
        dueDate: '22/12/2026',
        submitted: 5,
        total: 14,
        status: 'open',
        note: 'Tập trung dạng bài con lắc lò xo treo thẳng đứng.',
        students: [
            { name: 'Võ Thảo Vy', submitted: true, score: null },
        ],
    },
];

const columns = [
    { key: 'open', label: 'Đang giao', badge: 'bg-[#FEF3C7] text-amber-800' },
    { key: 'review', label: 'Chờ chấm', badge: 'bg-sky-50 text-sky-700' },
    { key: 'done', label: 'Hoàn thành', badge: 'bg-emerald-50 text-emerald-700' },
];

export default function Assignments() {
    const [items, setItems] = useState(initialAssignments);
    const [selectedId, setSelectedId] = useState(initialAssignments[0].id);
    const [classFilter, setClassFilter] = useState('all');
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [form, setForm] = useState({
        title: '',
        className: classesData[0]?.name || 'Toán 12 - Luyện đề',
        dueDate: '25/12/2026',
        note: '',
    });

    const filteredItems = useMemo(() => {
        if (classFilter === 'all') return items;
        return items.filter((item) => item.className === classFilter);
    }, [items, classFilter]);

    const activeItem = useMemo(
        () => items.find((i) => i.id === selectedId) || items[0],
        [items, selectedId]
    );

    const moveStatus = (id, nextStatus) => {
        setItems((prev) =>
            prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
        );
    };

    const handleAdd = (e) => {
        e.preventDefault();
        const newItem = {
            id: `BT${String(items.length + 1).padStart(2, '0')}`,
            title: form.title.trim(),
            className: form.className,
            dueDate: form.dueDate,
            submitted: 0,
            total: 15,
            status: 'open',
            note: form.note.trim() || 'Chưa có hướng dẫn thêm.',
            students: [],
        };
        setItems([newItem, ...items]);
        setSelectedId(newItem.id);
        setForm({
            title: '',
            className: classesData[0]?.name || 'Toán 12 - Luyện đề',
            dueDate: '25/12/2026',
            note: '',
        });
        setIsModalOpen(false);
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Bài tập & Đánh giá
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Quản lý tiến độ giao bài và chấm điểm theo từng cột trạng thái
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <select
                        value={classFilter}
                        onChange={(e) => setClassFilter(e.target.value)}
                        className="px-3.5 py-2 text-sm rounded-xl bg-white border border-[#DCE8E5] text-[#0F4C5C] font-medium focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                    >
                        <option value="all">Tất cả lớp học</option>
                        {classesData.map((cls) => (
                            <option key={cls.id} value={cls.name}>
                                {cls.name}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="inline-flex items-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer"
                    >
                        <Plus size={16} />
                        Giao bài mới
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {columns.map((col) => {
                        const colItems = filteredItems.filter((i) => i.status === col.key);
                        return (
                            <div
                                key={col.key}
                                className="bg-[#E6EFEC] rounded-2xl p-3 space-y-3 min-h-[420px]"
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
                                        const percent = Math.round((item.submitted / item.total) * 100);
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
                            {item.className}
                          </span>
                                                    <span className="text-[11px] text-slate-400 tabular-nums">{item.id}</span>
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
                                                            style={{ width: `${percent}%` }}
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

                {activeItem && (
                    <div className="xl:col-span-4 bg-white rounded-2xl border border-[#DCE8E5] p-5 space-y-5 sticky top-20">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="text-xs font-semibold text-[#0F4C5C]">{activeItem.className}</p>
                                <h2 className="font-serif text-xl font-semibold text-[#0F172A] mt-0.5">
                                    {activeItem.title}
                                </h2>
                            </div>
                            <span className="text-xs tabular-nums text-slate-400">{activeItem.id}</span>
                        </div>

                        <div className="bg-[#F4F8F7] rounded-xl p-3.5 text-sm text-slate-700 flex items-start gap-2.5">
                            <FileText size={16} className="text-[#0F4C5C] shrink-0 mt-0.5" />
                            <p>{activeItem.note}</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {activeItem.status === 'open' && (
                                <button
                                    type="button"
                                    onClick={() => moveStatus(activeItem.id, 'review')}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-[#0F4C5C] text-white hover:bg-[#0B3A46] transition cursor-pointer"
                                >
                                    Chuyển sang Chờ chấm <ArrowRight size={14} />
                                </button>
                            )}
                            {activeItem.status === 'review' && (
                                <button
                                    type="button"
                                    onClick={() => moveStatus(activeItem.id, 'done')}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
                                >
                                    <CheckCircle2 size={14} /> Hoàn tất chấm bài
                                </button>
                            )}
                            {activeItem.status === 'done' && (
                                <span className="w-full py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 text-center flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={14} /> Đã hoàn thành
                </span>
                            )}
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-[#DCE8E5]">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Danh sách bài nộp gần đây
                            </h3>
                            {activeItem.students.length === 0 ? (
                                <p className="text-xs text-slate-400">Chưa có học viên nào nộp bài.</p>
                            ) : (
                                activeItem.students.map((st) => (
                                    <div
                                        key={st.name}
                                        className="flex items-center justify-between text-sm py-1.5 tabular-nums"
                                    >
                                        <span className="font-medium text-[#0F172A]">{st.name}</span>
                                        {st.submitted ? (
                                            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {st.score !== null ? `${st.score} điểm` : 'Chờ chấm'}
                      </span>
                                        ) : (
                                            <span className="text-xs font-semibold text-amber-700 bg-[#FEF3C7] px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Clock size={11} /> Chưa nộp
                      </span>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE8E5] shadow-xl">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between">
                            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">Giao bài tập mới</h2>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#ECF3F1] cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleAdd} className="p-6 space-y-4">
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
                                        value={form.className}
                                        onChange={(e) => setForm({ ...form, className: e.target.value })}
                                        className="w-full px-3 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                    >
                                        {classesData.map((cls) => (
                                            <option key={cls.id} value={cls.name}>
                                                {cls.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Hạn nộp</label>
                                    <input
                                        type="text"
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
                                    value={form.note}
                                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-[#ECF3F1] rounded-xl cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 text-sm font-semibold bg-[#0F4C5C] text-white rounded-xl cursor-pointer"
                                >
                                    Tạo bài tập
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
