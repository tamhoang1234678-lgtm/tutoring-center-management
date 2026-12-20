import { useCallback, useEffect, useState } from 'react';
import {
    Download,
    TrendingUp,
    TrendingDown,
    ArrowUpRight,
    ArrowDownRight,
    Calendar,
} from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from 'recharts';
import { reportsApi } from '../services/api';
import { ErrorBanner, LoadingState } from '../components/ApiState';
import { formatVND } from '../utils/format';

const PERIOD_META = {
    '3m': {
        label: '3 tháng',
        heading: 'Lợi nhuận ròng 3 tháng gần nhất',
        compareNote: 'so với 3 tháng liền trước',
    },
    '6m': {
        label: '6 tháng',
        heading: 'Lợi nhuận ròng 6 tháng gần nhất',
        compareNote: 'so với 6 tháng đầu kỳ',
    },
    '1y': {
        label: '12 tháng',
        heading: 'Lợi nhuận ròng 12 tháng gần nhất',
        compareNote: 'nửa cuối kỳ so với nửa đầu kỳ',
    },
};

export default function Reports() {
    const [period, setPeriod] = useState('6m');
    const [ledgerFilter, setLedgerFilter] = useState('all');
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadTick, setReloadTick] = useState(0);

    const loadReport = useCallback(() => {
        setLoading(true);
        setError('');
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        reportsApi
            .getReport(period, ledgerFilter)
            .then((res) => {
                if (!cancelled) {
                    setReport(res);
                    setError('');
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Không thể tải báo cáo tài chính.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [period, ledgerFilter, reloadTick]);

    const periodInfo = PERIOD_META[period];
    const summary = report?.summary || {
        totalRevenue: 0,
        totalExpense: 0,
        totalProfit: 0,
        profitMargin: 0,
        profitGrowth: 0,
    };
    const periodTrend = report?.monthlyTrend || [];
    const bySubject = report?.bySubject || [];
    const byClass = report?.byClass || [];
    const ledger = report?.ledger || [];
    const isGrowthPositive = (summary.profitGrowth || 0) >= 0;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Báo cáo doanh thu
                    </h1>
                    <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                        <Calendar size={14} />
                        Phân tích tài chính, lợi nhuận ròng và cơ cấu nguồn thu theo từng môn học
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex bg-white border border-[#DCE8E5] p-1 rounded-xl">
                        {[
                            { key: '3m', label: '3 tháng' },
                            { key: '6m', label: '6 tháng' },
                            { key: '1y', label: '12 tháng' },
                        ].map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => setPeriod(item.key)}
                                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                    period === item.key
                                        ? 'bg-[#0F4C5C] text-white'
                                        : 'text-slate-600 hover:text-[#0F172A]'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        disabled
                        title="Chưa có tính năng xuất Excel"
                        className="inline-flex items-center gap-2 bg-[#F4F8F7] text-[#64748B] border border-[#DCE8E5] px-4 py-2 rounded-xl text-sm font-semibold opacity-75 cursor-not-allowed"
                    >
                        <Download size={15} />
                        Xuất Excel
                    </button>
                </div>
            </div>

            <ErrorBanner message={error} onRetry={loadReport} />

            {loading && !report ? (
                <LoadingState message="Đang tổng hợp báo cáo tài chính..." />
            ) : (
                <>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 tabular-nums">
                        <div className="lg:col-span-5 bg-[#0F4C5C] text-white rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-white/70">
                                    {periodInfo.heading}
                                </p>
                                <div className="flex items-baseline gap-3 mt-2">
                                    <span className="text-4xl sm:text-5xl font-bold tracking-tight">
                                        {summary.totalProfit}tr
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold bg-[#F59E0B] text-[#0F172A] px-2.5 py-0.5 rounded-full">
                                        {isGrowthPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                        {isGrowthPositive ? '+' : ''}
                                        {summary.profitGrowth}%
                                    </span>
                                </div>
                                <p className="text-xs text-white/75 mt-2">
                                    Biên lợi nhuận đạt <strong className="text-white">{summary.profitMargin}%</strong> ({periodInfo.compareNote}).
                                </p>
                            </div>

                            <div className="grid grid-cols-2 divide-x divide-white/15 pt-4 border-t border-white/15">
                                <div className="pr-4">
                                    <p className="text-[11px] text-white/70 uppercase tracking-wider">Tổng thu</p>
                                    <p className="text-2xl font-bold mt-1">{summary.totalRevenue}tr</p>
                                </div>
                                <div className="pl-4">
                                    <p className="text-[11px] text-white/70 uppercase tracking-wider">Tổng chi</p>
                                    <p className="text-2xl font-bold mt-1">{summary.totalExpense}tr</p>
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-7 bg-white rounded-xl border border-[#DCE8E5] p-6 flex flex-col">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                                <div>
                                    <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                                        Xu hướng Thu – Chi – Lợi nhuận ({periodInfo.label})
                                    </h2>
                                    <p className="text-xs text-slate-500 mt-0.5">Đơn vị: Triệu đồng (VNĐ)</p>
                                </div>
                                <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#0F4C5C]" /> Doanh thu
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> Lợi nhuận
                                    </span>
                                </div>
                            </div>

                            <div className="h-56 w-full flex-1">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={periodTrend}>
                                        <defs>
                                            <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#0F4C5C" stopOpacity={0.22} />
                                                <stop offset="95%" stopColor="#0F4C5C" stopOpacity={0} />
                                            </linearGradient>
                                            <linearGradient id="profFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.22} />
                                                <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#DCE8E5" vertical={false} />
                                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12 }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12 }} />
                                        <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #DCE8E5', fontSize: '12px' }} />
                                        <Area
                                            type="monotone"
                                            dataKey="revenue"
                                            name="Doanh thu (tr)"
                                            stroke="#0F4C5C"
                                            strokeWidth={2.5}
                                            fill="url(#revFill)"
                                            isAnimationActive={false}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="profit"
                                            name="Lợi nhuận (tr)"
                                            stroke="#F59E0B"
                                            strokeWidth={2.5}
                                            fill="url(#profFill)"
                                            isAnimationActive={false}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 tabular-nums">
                        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DCE8E5] p-6 space-y-5">
                            <div>
                                <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                                    Cơ cấu doanh thu theo môn học
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Kỳ {periodInfo.label} • Tổng {summary.totalRevenue}tr
                                </p>
                            </div>

                            <div className="space-y-4">
                                {bySubject.length === 0 ? (
                                    <p className="text-xs text-slate-500">Chưa có dữ liệu nguồn thu theo môn học.</p>
                                ) : (
                                    bySubject.map((item) => (
                                        <div key={item.subject} className="space-y-1.5">
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="font-semibold text-[#0F172A]">{item.subject}</span>
                                                <span className="text-slate-600">
                                                    <strong className="text-[#0F4C5C]">{item.amount}tr</strong> ({item.percent}%)
                                                </span>
                                            </div>
                                            <div className="w-full h-2.5 bg-[#ECF3F1] rounded-full overflow-hidden">
                                                <div
                                                    className="h-full rounded-full transition-all"
                                                    style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                                                />
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="lg:col-span-7 bg-white rounded-xl border border-[#DCE8E5] p-6 flex flex-col">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                                        Thực thu & Công nợ theo lớp
                                    </h2>
                                    <p className="text-xs text-slate-500 mt-0.5">Đơn vị: Triệu đồng (VNĐ)</p>
                                </div>
                                <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-sm bg-[#0F4C5C]" /> Đã thu
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" /> Còn nợ
                                    </span>
                                </div>
                            </div>

                            <div className="h-60 w-full flex-1">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={byClass} barGap={6}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#DCE8E5" vertical={false} />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 11 }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12 }} />
                                        <Tooltip
                                            cursor={{ fill: '#ECF3F1' }}
                                            contentStyle={{ borderRadius: '10px', border: '1px solid #DCE8E5', fontSize: '12px' }}
                                        />
                                        <Bar dataKey="collected" name="Đã thu (tr)" fill="#0F4C5C" radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                                        <Bar dataKey="debt" name="Còn nợ (tr)" fill="#F59E0B" radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-[#DCE8E5] overflow-hidden tabular-nums">
                        <div className="px-6 py-4 border-b border-[#DCE8E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                                Sổ cái thu / chi gần đây
                            </h2>

                            <div className="flex items-center gap-2">
                                {[
                                    { key: 'all', label: 'Tất cả' },
                                    { key: 'in', label: 'Khoản thu' },
                                    { key: 'out', label: 'Khoản chi' },
                                ].map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setLedgerFilter(tab.key)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                            ledgerFilter === tab.key
                                                ? 'bg-[#0F4C5C] text-white'
                                                : 'bg-[#F4F8F7] text-slate-600 hover:bg-[#DCE8E5]/70'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="divide-y divide-[#DCE8E5]">
                            {ledger.length === 0 ? (
                                <p className="px-6 py-8 text-center text-sm text-slate-500">
                                    Không có giao dịch nào phù hợp với bộ lọc.
                                </p>
                            ) : (
                                ledger.map((item) => {
                                    const isIncome = item.type === 'in';
                                    return (
                                        <div
                                            key={item.id}
                                            className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F4F8F7]/60 transition"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div
                                                    className={`p-2 rounded-xl shrink-0 ${
                                                        isIncome
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-[#FEF3C7] text-amber-800'
                                                    }`}
                                                >
                                                    {isIncome ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-[#0F172A] truncate">{item.title}</p>
                                                    <p className="text-xs text-slate-500">
                                                        {item.id} • {item.category} • {item.date}
                                                    </p>
                                                </div>
                                            </div>

                                            <span
                                                className={`text-sm font-bold whitespace-nowrap ${
                                                    isIncome ? 'text-emerald-700' : 'text-[#0F172A]'
                                                }`}
                                            >
                                                {isIncome ? '+' : '-'}
                                                {formatVND(item.amount, { abs: true })}
                                            </span>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
