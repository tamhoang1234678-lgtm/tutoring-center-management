/**
 * Parse 'YYYY-MM-DD', 'DD/MM/YYYY', or Date into a UTC midnight Date suitable for Prisma `@db.Date`.
 */
export function parseDateOnly(input) {
    if (!input) return null;
    if (input instanceof Date) {
        if (Number.isNaN(input.getTime())) return null;
        return new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
    }

    const str = String(input).trim();
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (isoMatch) {
        const [, y, m, d] = isoMatch;
        return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    }

    const vnMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str);
    if (vnMatch) {
        const [, d, m, y] = vnMatch;
        return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    }

    const fallback = new Date(str);
    if (Number.isNaN(fallback.getTime())) return null;
    return new Date(
        Date.UTC(fallback.getUTCFullYear(), fallback.getUTCMonth(), fallback.getUTCDate())
    );
}

/**
 * Current calendar date in Vietnam timezone (UTC+7) normalized to UTC midnight for `@db.Date`.
 */
export function todayDateOnly() {
    const now = new Date();
    const vnMs = now.getTime() + 7 * 60 * 60 * 1000;
    const vn = new Date(vnMs);
    return new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()));
}

/**
 * Current HH:mm in Vietnam timezone (UTC+7).
 */
export function currentTimeVN() {
    const now = new Date();
    const vn = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const hh = String(vn.getUTCHours()).padStart(2, '0');
    const mm = String(vn.getUTCMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

export function formatDateISO(date) {
    if (!date) return null;
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) return null;
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export function formatDateVN(date) {
    if (!date) return null;
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) return null;
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy}`;
}
