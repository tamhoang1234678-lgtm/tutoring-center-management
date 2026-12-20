import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { formatDateVN } from '../lib/date.js';

const router = Router();

router.use(authenticate, requireRole('admin', 'teacher'));

const DAY_KEYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function toMillions(vnd) {
    return Number((vnd / 1_000_000).toFixed(1));
}

router.get('/', async (_req, res, next) => {
    try {
        const [students, classes, attendanceRecords, ledgerEntries, teachers, scheduleSlots] =
            await Promise.all([
                prisma.student.findMany({
                    include: { class: { select: { id: true, name: true } } },
                    orderBy: { id: 'asc' },
                }),
                prisma.class.findMany({
                    include: {
                        teacher: { select: { id: true, name: true, shortName: true } },
                        _count: { select: { students: true } },
                    },
                    orderBy: { id: 'asc' },
                }),
                prisma.attendanceRecord.findMany(),
                prisma.ledgerTransaction.findMany({
                    orderBy: [{ txDate: 'desc' }, { createdAt: 'desc' }],
                }),
                prisma.teacher.findMany({ select: { id: true, status: true } }),
                prisma.scheduleSlot.findMany({
                    include: {
                        class: {
                            include: {
                                _count: { select: { students: true } },
                            },
                        },
                        teacher: { select: { id: true, shortName: true } },
                    },
                    orderBy: { time: 'asc' },
                }),
            ]);

        const totalStudents = students.length;
        const activeClasses = classes.filter((c) => c.status === 'active').length;
        const upcomingClasses = classes.filter((c) => c.status === 'upcoming').length;

        // Attendance breakdown
        const attCounts = { present: 0, late: 0, excused: 0, absent: 0 };
        for (const rec of attendanceRecords) {
            if (attCounts[rec.status] !== undefined) attCounts[rec.status] += 1;
        }
        const totalAtt = attendanceRecords.length;
        const attendanceRate =
            totalAtt > 0
                ? Number((((attCounts.present + attCounts.late) / totalAtt) * 100).toFixed(1))
                : 100;

        const attendanceBreakdown = [
            { name: 'Đúng giờ', value: attCounts.present, color: '#0F4C5C' },
            { name: 'Đi muộn', value: attCounts.late, color: '#F59E0B' },
            { name: 'Có phép', value: attCounts.excused, color: '#64748B' },
            { name: 'Không phép', value: attCounts.absent, color: '#EF4444' },
        ];

        // Debt & latest month revenue
        const debtStudents = students.filter((s) => s.balance < 0);
        const totalDebtVnd = debtStudents.reduce((sum, s) => sum + Math.abs(s.balance), 0);
        const overdueCount = students.filter((s) => s.tuitionStatus === 'overdue').length;

        // Group revenue by YYYY-MM for last 6 months present in ledger
        const monthMap = new Map();
        for (const tx of ledgerEntries) {
            if (tx.direction !== 'in') continue;
            const d = new Date(tx.txDate);
            const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
            monthMap.set(key, (monthMap.get(key) || 0) + tx.amount);
        }
        const sortedMonthKeys = Array.from(monthMap.keys()).sort();
        const last6Keys = sortedMonthKeys.slice(-6);
        const latestMonthKey = last6Keys[last6Keys.length - 1];
        const latestMonthRevenueVnd = latestMonthKey ? monthMap.get(latestMonthKey) || 0 : 0;

        const revenueData = last6Keys.map((key, idx) => {
            const monthNum = Number(key.split('-')[1]);
            const collected = toMillions(monthMap.get(key) || 0);
            const debt = idx === last6Keys.length - 1 ? toMillions(totalDebtVnd) : 0;
            return {
                month: `T${monthNum}`,
                collected,
                debt,
            };
        });

        const stats = [
            {
                id: 1,
                label: 'Tổng học viên',
                value: String(totalStudents),
                change: `${students.filter((s) => s.status === 'active').length} đang học`,
                isPositive: true,
                note: `${classes.length} lớp trong hệ thống`,
                icon: 'users',
            },
            {
                id: 2,
                label: 'Lớp đang mở',
                value: String(activeClasses),
                change: `+${upcomingClasses} sắp mở`,
                isPositive: true,
                note: `${upcomingClasses} lớp chờ khai giảng`,
                icon: 'book',
            },
            {
                id: 3,
                label: 'Chuyên cần',
                value: `${attendanceRate}%`,
                change: `${totalAtt} lượt`,
                isPositive: attendanceRate >= 90,
                note: 'mục tiêu >= 90%',
                icon: 'check',
            },
            {
                id: 4,
                label: 'Doanh thu tháng',
                value: `${toMillions(latestMonthRevenueVnd)}tr`,
                change: latestMonthKey ? `Tháng ${Number(latestMonthKey.split('-')[1])}` : '—',
                isPositive: true,
                note: 'tổng hợp từ sổ cái thu',
                icon: 'wallet',
            },
            {
                id: 5,
                label: 'Học phí chưa thu',
                value: `${toMillions(totalDebtVnd)}tr`,
                change: `${debtStudents.length} HV`,
                isPositive: debtStudents.length === 0,
                note: `${overdueCount} HV quá hạn`,
                icon: 'alert',
            },
        ];

        const expiringStudents = students
            .filter((s) => s.status === 'active' && !s.remainingSettled)
            .map((s) => ({
                id: s.id,
                name: s.name,
                classId: s.classId,
                className: s.class.name,
                remaining: Math.max(s.totalSessions - s.completedSessions, 0),
                parentPhone: s.parentPhone,
            }))
            .filter((s) => s.remaining <= 3)
            .sort((a, b) => a.remaining - b.remaining);

        const pendingCheckinTeachers = teachers.filter((t) => t.status === 'pending').length;
        const pendingTasks = [
            {
                id: 1,
                title: 'Thu học phí quá hạn',
                desc: `${overdueCount} học viên cần nhắc thanh toán`,
                tag: overdueCount > 0 ? 'Khẩn' : 'Ổn',
                tagType: overdueCount > 0 ? 'danger' : 'info',
            },
            {
                id: 2,
                title: 'Học viên sắp hết buổi',
                desc: `${expiringStudents.length} học viên còn từ 3 buổi trở xuống`,
                tag: 'Cần làm',
                tagType: 'warning',
            },
            {
                id: 3,
                title: 'Chấm công giáo viên hôm nay',
                desc: `${pendingCheckinTeachers} giáo viên chưa check-in trên tổng ${teachers.length} GV`,
                tag: pendingCheckinTeachers > 0 ? 'Sắp tới' : 'Hoàn tất',
                tagType: 'info',
            },
            {
                id: 4,
                title: 'Lớp sắp khai giảng',
                desc: `${upcomingClasses} lớp chuẩn bị khai giảng`,
                tag: 'Cần làm',
                tagType: 'warning',
            },
        ];

        // Today classes based on Vietnam day-of-week, fallback to active classes if none today
        const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
        const todayKey = DAY_KEYS[vnNow.getUTCDay()];
        let todaySlots = scheduleSlots.filter((s) => s.day === todayKey);
        if (todaySlots.length === 0) {
            todaySlots = scheduleSlots.slice(0, 4);
        }

        const todayClasses = todaySlots.map((slot) => ({
            id: slot.class.id,
            slotId: slot.id,
            name: slot.class.name,
            teacher: slot.teacher.shortName,
            time: slot.time,
            room: slot.room,
            students: slot.class._count.students,
            maxStudents: slot.class.maxStudents,
            status: slot.status,
        }));

        const recentActivities = ledgerEntries.slice(0, 5).map((tx) => ({
            id: tx.id,
            action: tx.title,
            detail: `${tx.amount.toLocaleString('vi-VN')}đ • ${tx.category}`,
            time: formatDateVN(tx.txDate),
        }));

        res.json({
            stats,
            revenueData,
            attendanceBreakdown,
            expiringStudents,
            pendingTasks,
            todayClasses,
            recentActivities,
        });
    } catch (err) {
        next(err);
    }
});

export default router;
