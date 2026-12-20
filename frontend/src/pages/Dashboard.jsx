import { useCallback, useEffect, useState } from 'react';
import {
    Plus,
    Calendar,
    ArrowRight,
    CalendarClock,
    AlertTriangle,
    BarChart3,
    Phone,
    Clock,
    ChevronDown,
    Activity,
} from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from 'recharts';
import { dashboardApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';

const statusConfig = {
    ongoing: {
        label: 'Đang diễn ra',
        dot: 'bg-[#0F4C5C]',
        className: 'bg-[#ECF3F1] text-[#0F4C5C] ring-1 ring-inset ring-[#0F4C5C]/20',
    },
    upcoming: {
        label: 'Sắp tới',
        dot: 'bg-[#F59E0B]',
        className: 'bg-[#FEF3C7] text-[#0F172A] ring-1 ring-inset ring-[#F59E0B]/35',
    },
    completed: {
        label: 'Đã kết thúc',
        dot: 'bg-[#64748B]',
        className: 'bg-[#DCE8E5]/50 text-[#475569] ring-1 ring-inset ring-[#DCE8E5]',
    },
};

const tagConfig = {
    danger: {
        dot: 'bg-rose-500',
        className: 'bg-rose-50 text-rose-700 border border-rose-200/70',
    },
    warning: {
        dot: 'bg-[#F59E0B]',
        className: 'bg-amber-500/15 text-amber-900 border border-amber-500/30',
    },
    info: {
        dot: 'bg-[#0F4C5C]',
        className: 'bg-[#ECF3F1] text-[#0F4C5C] border border-[#DCE8E5]',
    },
};

const panelClass =
    'bg-white rounded-xl border border-[#DCE8E5] shadow-[0_1px_2px_rgba(15,23,42,0.03)]';

function formatTodayLabelVN() {
    const now = new Date();
    const weekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${weekdays[now.getDay()]}, ${dd}/${mm}/${yyyy}`;
}

function RevenueTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-[#0F172A] text-white rounded-lg px-3.5 py-2.5 shadow-lg border border-white/10 min-w-[156px]">
            <p className="text-[12px] font-medium text-slate-300 mb-1.5">{label}</p>
            <div className="space-y-1">
                {payload.map((entry) => (
                    <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-[13px]">
                        <span className="flex items-center gap-1.5 text-slate-200">
                            <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: entry.color }}
                            />
                            {entry.name.replace(' (tr)', '')}
                        </span>
                        <span className="font-semibold tabular-nums text-white">
                            {entry.value}tr
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function AttendanceTooltip({ active, payload, total }) {
    if (!active || !payload?.length) return null;
    const item = payload[0];
    const percent = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
    return (
        <div className="bg-[#0F172A] text-white rounded-lg px-3.5 py-2.5 shadow-lg border border-white/10">
            <div className="flex items-center gap-1.5 text-[12px] text-slate-200">
                <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.payload?.color }}
                />
                <span>{item.name}</span>
            </div>
            <p className="mt-1 text-[13px] tabular-nums font-semibold text-white">
                {item.value} lượt <span className="text-slate-300 font-normal">({percent}%)</span>
            </p>
        </div>
    );
}

export default function Dashboard({ onNavigate }) {
    const [period, setPeriod] = useState('month');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadTick, setReloadTick] = useState(0);

    const loadDashboard = useCallback(() => {
        setLoading(true);
        setError('');
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        dashboardApi
            .getOverview()
            .then((res) => {
                if (!cancelled) {
                    setData(res);
                    setError('');
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(err.message || 'Không thể tải dữ liệu tổng quan trung tâm.');
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [reloadTick]);

    const dashboardStats = data?.stats || [];
    const revenueData = data?.revenueData || [];
    const attendanceBreakdown = data?.attendanceBreakdown || [];
    const expiringStudents = data?.expiringStudents || [];
    const pendingTasks = data?.pendingTasks || [];
    const todayClasses = data?.todayClasses || [];
    const recentActivities = data?.recentActivities || [];

    const totalAttendance = attendanceBreakdown.reduce((sum, item) => sum + item.value, 0);

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-[#DCE8E5]">
                <div>
                    <h1 className="text-[28px] font-semibold text-[#0F172A] leading-tight">
                        Tổng quan trung tâm
                    </h1>
                    <p className="text-[13.5px] text-[#475569] mt-1 flex items-center gap-2 tabular-nums">
                        <Calendar size={14} className="text-[#0F4C5C]" />
                        <span>{formatTodayLabelVN()}</span>
                        <span className="text-[#DCE8E5]">•</span>
                        <span>Báo cáo điều hành tổng hợp</span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                        <select
                            value={period}
                            disabled
                            title="Số liệu tổng hợp theo tháng hiện tại"
                            onChange={(e) => setPeriod(e.target.value)}
                            className="appearance-none bg-[#F4F8F7] border border-[#DCE8E5] text-[13px] font-medium text-[#64748B] pl-3.5 pr-8 h-9 rounded-lg opacity-75 cursor-not-allowed"
                        >
                            <option value="week">Tuần này</option>
                            <option value="month">Tháng này</option>
                            <option value="quarter">Quý này</option>
                        </select>
                        <ChevronDown
                            size={14}
                            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => onNavigate?.('reports')}
                        className="inline-flex items-center gap-1.5 bg-white hover:bg-[#DCE8E5]/40 text-[#0F172A] border border-[#DCE8E5] hover:border-[#0F4C5C]/40 px-3.5 h-9 rounded-lg text-[13px] font-medium transition cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                    >
                        <BarChart3 size={14} className="text-[#0F4C5C]" />
                        Xem báo cáo
                    </button>

                    <button
                        type="button"
                        onClick={() => onNavigate?.('students')}
                        className="inline-flex items-center gap-1.5 bg-[#0F4C5C] hover:bg-[#0B3A47] text-white px-4 h-9 rounded-lg text-[13px] font-semibold transition cursor-pointer shadow-xs"
                    >
                        <Plus size={15} strokeWidth={2.2} />
                        Thêm học viên
                    </button>
                </div>
            </header>

            <ErrorBanner message={error} onRetry={loadDashboard} />

            {loading && !data ? (
                <LoadingState message="Đang tải dữ liệu tổng quan..." />
            ) : (
                <>
                    {/* Primary Workspace Grid: 8 / 4 Split */}
                    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                        {/* Left 8 cols: Unified KPI Strip + Revenue & Debt 6-Month Chart */}
                        <div className={`lg:col-span-8 ${panelClass} flex flex-col justify-between overflow-hidden`}>
                            {/* Top Inline KPI Bar */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE8E5] border-b border-[#DCE8E5] bg-[#F4F8F7]/50">
                                {dashboardStats.map((stat) => {
                                    const isRevenue = stat.id === 4;
                                    return (
                                        <div
                                            key={stat.id}
                                            className={`p-4 flex flex-col justify-between ${
                                                isRevenue ? 'col-span-2 sm:col-span-1 bg-[#0F4C5C] text-white' : ''
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-1.5">
                                                <span
                                                    className={`text-[11px] font-semibold uppercase tracking-[0.04em] truncate ${
                                                        isRevenue ? 'text-white/80' : 'text-[#64748B]'
                                                    }`}
                                                >
                                                    {stat.label}
                                                </span>
                                            </div>
                                            <div className="mt-2 flex items-baseline justify-between gap-2 tabular-nums">
                                                <span
                                                    className={`text-[22px] font-bold tracking-tight leading-none ${
                                                        isRevenue ? 'text-white' : 'text-[#0F172A]'
                                                    }`}
                                                    style={isRevenue ? { fontFamily: 'var(--font-serif)' } : undefined}
                                                >
                                                    {stat.value}
                                                </span>
                                                <span
                                                    className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                                                        isRevenue
                                                            ? 'bg-white/15 text-white'
                                                            : stat.isPositive
                                                                ? 'bg-[#ECF3F1] text-[#0F4C5C]'
                                                                : 'bg-amber-500/15 text-amber-900'
                                                    }`}
                                                >
                                                    {stat.change}
                                                </span>
                                            </div>
                                            <p
                                                className={`mt-1.5 text-[11.5px] truncate ${
                                                    isRevenue ? 'text-white/75' : 'text-[#64748B]'
                                                }`}
                                            >
                                                {stat.note}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Revenue & Debt Chart */}
                            <div className="p-6 flex-1 flex flex-col justify-between">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                                    <div>
                                        <h2 className="text-[17px] font-semibold text-[#0F172A]">
                                            Doanh thu & Công nợ 6 tháng
                                        </h2>
                                        <p className="text-[13px] text-[#64748B] mt-0.5">
                                            So sánh thực thu và công nợ tồn đọng theo tháng (Triệu đồng)
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-4 text-[13px] text-[#475569]">
                                        <span className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-[#0F4C5C]" />
                                            Đã thu
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                                            Chưa thu
                                        </span>
                                    </div>
                                </div>

                                <div className="h-[250px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={revenueData}
                                            barGap={6}
                                            barCategoryGap="26%"
                                            margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
                                        >
                                            <CartesianGrid stroke="#DCE8E5" strokeDasharray="3 3" vertical={false} />
                                            <XAxis
                                                dataKey="month"
                                                axisLine={false}
                                                tickLine={false}
                                                dy={6}
                                                tick={{ fill: '#475569', fontSize: 12 }}
                                            />
                                            <YAxis
                                                axisLine={false}
                                                tickLine={false}
                                                tickFormatter={(v) => (v === 0 ? '0' : `${v}tr`)}
                                                tick={{ fill: '#475569', fontSize: 12 }}
                                            />
                                            <Tooltip
                                                content={<RevenueTooltip />}
                                                cursor={{ fill: 'rgba(220,232,229,0.35)', radius: 4 }}
                                                wrapperStyle={{ outline: 'none', zIndex: 20 }}
                                            />
                                            <Bar
                                                dataKey="collected"
                                                name="Đã thu (tr)"
                                                fill="#0F4C5C"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={28}
                                                isAnimationActive={false}
                                            />
                                            <Bar
                                                dataKey="debt"
                                                name="Chưa thu (tr)"
                                                fill="#F59E0B"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={28}
                                                isAnimationActive={false}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>

                        {/* Right 4 cols: Attendance Donut + Recent Activities */}
                        <div className={`lg:col-span-4 ${panelClass} p-6 flex flex-col justify-between gap-5`}>
                            <div>
                                <div className="flex items-baseline justify-between gap-2">
                                    <h2 className="text-[17px] font-semibold text-[#0F172A]">
                                        Chuyên cần tuần này
                                    </h2>
                                    <span className="text-[12.5px] font-semibold text-[#0F4C5C] tabular-nums">
                                        {totalAttendance} lượt
                                    </span>
                                </div>

                                <div className="relative h-[168px] w-full my-2">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={attendanceBreakdown}
                                                dataKey="value"
                                                nameKey="name"
                                                innerRadius="68%"
                                                outerRadius="92%"
                                                paddingAngle={2}
                                                cornerRadius={3}
                                                stroke="none"
                                                isAnimationActive={false}
                                            >
                                                {attendanceBreakdown.map((entry) => (
                                                    <Cell key={entry.name} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                content={<AttendanceTooltip total={totalAttendance} />}
                                                wrapperStyle={{ outline: 'none', zIndex: 20 }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>

                                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-[24px] font-bold text-[#0F172A] tracking-tight tabular-nums leading-none">
                                            {totalAttendance}
                                        </span>
                                        <span className="text-[11.5px] text-[#64748B] mt-1">lượt điểm danh</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-2">
                                    {attendanceBreakdown.map((item) => {
                                        const pct =
                                            totalAttendance > 0
                                                ? Math.round((item.value / totalAttendance) * 100)
                                                : 0;
                                        return (
                                            <div key={item.name} className="flex items-center justify-between text-[12.5px]">
                                                <span className="flex items-center gap-1.5 text-[#475569] truncate">
                                                    <span
                                                        className="w-2 h-2 rounded-full shrink-0"
                                                        style={{ backgroundColor: item.color }}
                                                    />
                                                    <span className="truncate">{item.name}</span>
                                                </span>
                                                <span className="tabular-nums font-semibold text-[#0F172A] shrink-0">
                                                    {pct}%
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Recent Activities inside same column */}
                            <div className="pt-4 border-t border-[#DCE8E5]">
                                <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[#475569] flex items-center gap-1.5 mb-3">
                                    <Activity size={14} className="text-[#0F4C5C]" />
                                    Hoạt động gần đây
                                </h3>
                                <div className="space-y-2.5">
                                    {recentActivities.length === 0 ? (
                                        <p className="text-xs text-slate-500">Chưa có hoạt động nào.</p>
                                    ) : (
                                        recentActivities.map((act) => (
                                            <div key={act.id} className="flex items-start justify-between gap-3 text-[12.5px]">
                                                <div className="min-w-0">
                                                    <p className="font-medium text-[#0F172A] truncate">{act.action}</p>
                                                    <p className="text-[11.5px] text-[#64748B] truncate">{act.detail}</p>
                                                </div>
                                                <span className="text-[11px] text-[#64748B] whitespace-nowrap tabular-nums shrink-0">
                                                    {act.time}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Operations Row: 8 / 4 Split */}
                    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Left 8 cols: Today's Classes + Expiring Students */}
                        <div className={`lg:col-span-8 ${panelClass} overflow-hidden`}>
                            <div className="px-6 py-4 border-b border-[#DCE8E5] flex items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-[17px] font-semibold text-[#0F172A]">
                                        Lịch dạy hôm nay
                                    </h2>
                                    <p className="text-[13px] text-[#64748B] mt-0.5">
                                        Theo dõi ca học trực tiếp và chuyển nhanh sang điểm danh
                                    </p>
                                </div>
                                <span className="text-[12.5px] font-semibold bg-[#DCE8E5] text-[#0F4C5C] px-3 py-1 rounded-full tabular-nums shrink-0">
                                    {todayClasses.length} lớp
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-[#F4F8F7] border-b border-[#DCE8E5] text-[12px] font-semibold text-[#475569]">
                                            <th className="px-6 py-3">Lớp học</th>
                                            <th className="px-5 py-3">Thời gian & Phòng</th>
                                            <th className="px-5 py-3">Sĩ số</th>
                                            <th className="px-5 py-3">Trạng thái</th>
                                            <th className="px-6 py-3 text-right">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#DCE8E5]/70">
                                        {todayClasses.map((c) => {
                                            const st = statusConfig[c.status] || statusConfig.completed;
                                            const fillPercent =
                                                c.maxStudents > 0
                                                    ? Math.round((c.students / c.maxStudents) * 100)
                                                    : 0;
                                            const isNearFull = fillPercent >= 90;
                                            return (
                                                <tr key={c.slotId || c.id} className="hover:bg-[#ECF3F1]/45 transition">
                                                    <td className="px-6 py-3.5">
                                                        <p className="text-[13.5px] font-semibold text-[#0F172A]">
                                                            {c.name}
                                                        </p>
                                                        <p className="text-[12.5px] text-[#64748B] mt-0.5">
                                                            <span className="font-semibold text-[#0F4C5C] tabular-nums">{c.id}</span>
                                                            <span className="mx-1.5 text-[#DCE8E5]">•</span>
                                                            <span>{c.teacher}</span>
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        <p className="text-[13.5px] font-medium text-[#0F172A] flex items-center gap-1.5 tabular-nums">
                                                            <Clock size={13} className="text-[#0F4C5C]" />
                                                            {c.time}
                                                        </p>
                                                        <p className="text-[12.5px] text-[#64748B] mt-0.5 pl-[19px]">
                                                            {c.room}
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-3.5 w-36">
                                                        <div className="flex items-center justify-between text-[12.5px] mb-1.5 tabular-nums">
                                                            <span className="font-semibold text-[#0F172A]">
                                                                {c.students}/{c.maxStudents}
                                                            </span>
                                                            <span className="text-[#64748B]">{fillPercent}%</span>
                                                        </div>
                                                        <div className="w-full h-1.5 bg-[#DCE8E5] rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full transition-all ${
                                                                    isNearFull ? 'bg-[#F59E0B]' : 'bg-[#0F4C5C]'
                                                                }`}
                                                                style={{ width: `${Math.min(fillPercent, 100)}%` }}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap ${st.className}`}
                                                        >
                                                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                                                            {st.label}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-3.5 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => onNavigate?.('attendance', { classId: c.id })}
                                                            className={`text-[12.5px] font-semibold h-8 px-3.5 rounded-lg border transition cursor-pointer whitespace-nowrap ${
                                                                c.status === 'completed'
                                                                    ? 'border-[#DCE8E5] bg-white text-[#475569] hover:text-[#0F172A] hover:bg-[#ECF3F1]'
                                                                    : 'border-[#DCE8E5] bg-white text-[#0F4C5C] hover:bg-[#0F4C5C] hover:text-white hover:border-[#0F4C5C]'
                                                            }`}
                                                        >
                                                            {c.status === 'completed' ? 'Xem lại' : 'Điểm danh'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Expiring Students Strip */}
                            <div className="px-6 py-4 border-t border-[#DCE8E5] bg-[#F4F8F7]/60">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[#475569] flex items-center gap-1.5">
                                        <CalendarClock size={14} className="text-[#0F4C5C]" />
                                        Sắp hết buổi / Cần gia hạn ({expiringStudents.length})
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => onNavigate?.('students')}
                                        className="text-[12.5px] font-semibold text-[#0F4C5C] hover:underline cursor-pointer flex items-center gap-1"
                                    >
                                        Quản lý học viên
                                        <ArrowRight size={13} />
                                    </button>
                                </div>
                                {expiringStudents.length === 0 ? (
                                    <p className="text-xs text-slate-500">Không có học viên nào sắp hết buổi.</p>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                        {expiringStudents.map((st) => {
                                            const isOut = st.remaining === 0;
                                            return (
                                                <button
                                                    key={st.id}
                                                    type="button"
                                                    onClick={() => onNavigate?.('students', { studentId: st.id })}
                                                    className="text-left bg-white rounded-lg p-3 border border-[#DCE8E5]/80 hover:border-[#0F4C5C]/40 transition flex flex-col justify-between gap-2 cursor-pointer"
                                                >
                                                    <div className="flex items-start justify-between gap-2 w-full">
                                                        <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                                                            {st.name}
                                                        </p>
                                                        <span
                                                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 tabular-nums ${
                                                                isOut
                                                                    ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                                                                    : 'bg-amber-500/15 text-amber-900 border border-amber-500/30'
                                                            }`}
                                                        >
                                                            Còn {st.remaining}b
                                                        </span>
                                                    </div>
                                                    <p className="text-[12px] text-[#475569] truncate w-full">
                                                        <span className="font-semibold text-[#0F4C5C]">{st.id}</span> • {st.className}
                                                    </p>
                                                    <p className="text-[12px] text-[#64748B] flex items-center gap-1 tabular-nums">
                                                        <Phone size={11} className="text-[#0F4C5C]" />
                                                        {st.parentPhone}
                                                    </p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right 4 cols: Pending Tasks */}
                        <div className={`lg:col-span-4 ${panelClass} p-6 flex flex-col`}>
                            <div className="flex items-center justify-between pb-3.5 mb-1 border-b border-[#DCE8E5]">
                                <h2 className="text-[16.5px] font-semibold text-[#0F172A] flex items-center gap-2">
                                    <AlertTriangle size={16} className="text-[#F59E0B]" />
                                    Công việc & Nhắc hạn
                                </h2>
                                <span className="text-[12px] font-semibold bg-[#DCE8E5] text-[#0F4C5C] px-2.5 py-0.5 rounded-full tabular-nums">
                                    {pendingTasks.length}
                                </span>
                            </div>

                            <div className="divide-y divide-[#DCE8E5]/70 flex-1">
                                {pendingTasks.map((task) => {
                                    const tag = tagConfig[task.tagType] || {
                                        dot: 'bg-[#64748B]',
                                        className: 'bg-[#ECF3F1] text-[#475569] border border-[#DCE8E5]',
                                    };
                                    return (
                                        <div key={task.id} className="py-3.5">
                                            <div className="flex items-start justify-between gap-2.5">
                                                <p className="text-[13.5px] font-semibold text-[#0F172A] leading-snug">
                                                    {task.title}
                                                </p>
                                                <span
                                                    className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${tag.className}`}
                                                >
                                                    <span className={`w-1.5 h-1.5 rounded-full ${tag.dot}`} />
                                                    {task.tag}
                                                </span>
                                            </div>
                                            <p className="text-[13px] text-[#475569] mt-1 leading-relaxed">
                                                {task.desc}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                disabled
                                title="Chưa có trang danh sách công việc riêng"
                                className="mt-4 w-full h-9 text-[13px] font-semibold text-[#64748B] bg-[#F4F8F7] rounded-lg border border-[#DCE8E5] flex items-center justify-center gap-1.5 opacity-70 cursor-not-allowed"
                            >
                                Xem tất cả công việc
                                <ArrowRight size={14} />
                            </button>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
