import { TrendingUp, TrendingDown } from 'lucide-react';

export default function StatCard({ label, value, change, isPositive, note, featured = false }) {
    if (featured) {
        return (
            <div className="p-6 flex flex-col justify-between bg-[#0F4C5C] text-white h-full">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-white/80">
                        {label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-white/15 text-white border border-white/20 tabular-nums">
                        {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {change}
                    </span>
                </div>

                <div className="my-4">
                    <span
                        className="block text-[40px] font-bold text-white tabular-nums tracking-tight leading-none"
                        style={{ fontFamily: 'var(--font-serif)' }}
                    >
                        {value}
                    </span>
                    <div className="mt-3.5 space-y-2">
                        <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                            <div className="h-full w-[90%] bg-[#F59E0B] rounded-full" />
                        </div>
                        <p className="text-[13px] text-white/85">{note}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-5 flex flex-col justify-between bg-white hover:bg-[#ECF3F1]/35 transition">
            <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                    {label}
                </p>
                <span
                    className={`inline-flex items-center gap-1 text-[11.5px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                        isPositive
                            ? 'bg-[#ECF3F1] text-[#0F4C5C] border border-[#DCE8E5]'
                            : 'bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B]/40'
                    }`}
                >
                    {isPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {change}
                </span>
            </div>

            <div className="my-2.5">
                <span className="text-[26px] font-bold text-[#0F172A] tabular-nums tracking-tight leading-none">
                    {value}
                </span>
            </div>

            <p className="text-[13px] text-[#64748B] truncate">{note}</p>
        </div>
    );
}
