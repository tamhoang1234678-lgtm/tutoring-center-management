import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ message = 'Đang tải dữ liệu...' }) {
    return (
        <div className="bg-white rounded-xl border border-[#DCE8E5] p-10 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 size={24} className="animate-spin text-[#0F4C5C]" />
            <p className="text-sm font-medium">{message}</p>
        </div>
    );
}

export function ErrorBanner({ message, onRetry }) {
    if (!message) return null;
    return (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="shrink-0 text-rose-600" />
                <span className="font-medium">{message}</span>
            </div>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-800 text-xs font-semibold transition cursor-pointer shrink-0"
                >
                    <RefreshCw size={13} />
                    Thử lại
                </button>
            )}
        </div>
    );
}
