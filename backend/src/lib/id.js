const PREFIX_META = {
    HV: { model: 'student', pad: 3 },
    L: { model: 'class', pad: 2 },
    GV: { model: 'teacher', pad: 2 },
    BT: { model: 'assignment', pad: 2 },
    NX: { model: 'feedback', pad: 2 },
    SK: { model: 'scheduleSlot', pad: 2 },
    GD: { model: 'ledgerTransaction', pad: 2 },
};

function parseMaxNumericSuffix(rows, prefix) {
    const pattern = new RegExp(`^${prefix}(\\d+)$`);
    let maxNum = 0;
    for (const row of rows) {
        const match = pattern.exec(row.id);
        if (match) {
            const num = Number.parseInt(match[1], 10);
            if (num > maxNum) maxNum = num;
        }
    }
    return maxNum;
}

/**
 * Allocate a safe sequential ID generator for a given prefix inside a Prisma client or transaction.
 * Compatible with SQLite (single-writer transaction isolation) and relational backends.
 */
export async function allocateIdSequence(db, prefix, options = {}) {
    const meta = PREFIX_META[prefix];
    if (!meta) {
        throw new Error(`Unsupported ID prefix: ${prefix}`);
    }

    const pad = options.pad ?? meta.pad;

    const existing = await db[meta.model].findMany({
        where: { id: { startsWith: prefix } },
        select: { id: true },
    });

    let current = parseMaxNumericSuffix(existing, prefix);

    return () => {
        current += 1;
        return `${prefix}${String(current).padStart(pad, '0')}`;
    };
}

/**
 * Generate the next available prefixed ID (HV, L, GV, BT, NX, SK, GD).
 */
export async function generateNextId(db, prefix, options = {}) {
    const next = await allocateIdSequence(db, prefix, options);
    return next();
}
