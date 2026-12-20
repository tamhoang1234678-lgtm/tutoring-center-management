export function formatVND(value, { abs = false } = {}) {
    const numeric = Number(value);
    const safe = Number.isFinite(numeric) ? numeric : 0;
    const normalized = (abs ? Math.abs(safe) : safe) || 0;
    return `${normalized.toLocaleString('vi-VN')}đ`;
}
