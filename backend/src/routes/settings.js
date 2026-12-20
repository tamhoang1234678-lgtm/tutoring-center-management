import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Chỉ Admin được phép xem và cập nhật cài đặt trung tâm
router.use(authenticate, requireRole('admin'));

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const updateSettingsSchema = z.object({
    centerInfo: z
        .object({
            name: z.string().trim().min(1).optional(),
            hotline: z.string().trim().min(1).optional(),
            email: z.string().trim().email().optional(),
            address: z.string().trim().min(1).optional(),
            website: z.string().trim().optional(),
        })
        .optional(),
    scheduleConfig: z
        .object({
            morningStart: z.string().regex(timeRegex, 'Giờ phải theo định dạng HH:mm').optional(),
            morningEnd: z.string().regex(timeRegex, 'Giờ phải theo định dạng HH:mm').optional(),
            afternoonStart: z.string().regex(timeRegex, 'Giờ phải theo định dạng HH:mm').optional(),
            afternoonEnd: z.string().regex(timeRegex, 'Giờ phải theo định dạng HH:mm').optional(),
            eveningStart: z.string().regex(timeRegex, 'Giờ phải theo định dạng HH:mm').optional(),
            eveningEnd: z.string().regex(timeRegex, 'Giờ phải theo định dạng HH:mm').optional(),
            defaultDuration: z.coerce.number().int().min(30).max(240).optional(),
        })
        .optional(),
    tuitionConfig: z
        .object({
            bankName: z.string().trim().min(1).optional(),
            accountNumber: z.string().trim().min(1).optional(),
            accountHolder: z.string().trim().min(1).optional(),
            reminderDays: z.coerce.number().int().min(1).max(30).optional(),
            autoReceipt: z.boolean().optional(),
        })
        .optional(),
    notifications: z
        .object({
            lowSessions: z.boolean().optional(),
            overdueTuition: z.boolean().optional(),
            attendanceReport: z.boolean().optional(),
            teacherCheckin: z.boolean().optional(),
        })
        .optional(),
});

function formatSettings(s) {
    return {
        centerInfo: {
            name: s.centerName,
            hotline: s.hotline,
            email: s.email,
            address: s.address,
            website: s.website,
        },
        scheduleConfig: {
            morningStart: s.morningStart,
            morningEnd: s.morningEnd,
            afternoonStart: s.afternoonStart,
            afternoonEnd: s.afternoonEnd,
            eveningStart: s.eveningStart,
            eveningEnd: s.eveningEnd,
            defaultDuration: s.defaultDuration,
        },
        tuitionConfig: {
            bankName: s.bankName,
            accountNumber: s.accountNumber,
            accountHolder: s.accountHolder,
            reminderDays: s.reminderDays,
            autoReceipt: s.autoReceipt,
        },
        notifications: {
            lowSessions: s.notifyLowSessions,
            overdueTuition: s.notifyOverdueTuition,
            attendanceReport: s.notifyAttendanceReport,
            teacherCheckin: s.notifyTeacherCheckin,
        },
        updatedAt: s.updatedAt,
    };
}

async function getOrCreateDefaultSetting() {
    return prisma.centerSetting.upsert({
        where: { id: 'default' },
        update: {},
        create: { id: 'default' },
    });
}

router.get('/', async (_req, res, next) => {
    try {
        const setting = await getOrCreateDefaultSetting();
        res.json(formatSettings(setting));
    } catch (err) {
        next(err);
    }
});

router.put('/', validate(updateSettingsSchema), async (req, res, next) => {
    try {
        await getOrCreateDefaultSetting();

        const { centerInfo, scheduleConfig, tuitionConfig, notifications } = req.body;
        const data = {
            ...(centerInfo?.name !== undefined ? { centerName: centerInfo.name } : {}),
            ...(centerInfo?.hotline !== undefined ? { hotline: centerInfo.hotline } : {}),
            ...(centerInfo?.email !== undefined ? { email: centerInfo.email } : {}),
            ...(centerInfo?.address !== undefined ? { address: centerInfo.address } : {}),
            ...(centerInfo?.website !== undefined ? { website: centerInfo.website } : {}),

            ...(scheduleConfig?.morningStart !== undefined ? { morningStart: scheduleConfig.morningStart } : {}),
            ...(scheduleConfig?.morningEnd !== undefined ? { morningEnd: scheduleConfig.morningEnd } : {}),
            ...(scheduleConfig?.afternoonStart !== undefined ? { afternoonStart: scheduleConfig.afternoonStart } : {}),
            ...(scheduleConfig?.afternoonEnd !== undefined ? { afternoonEnd: scheduleConfig.afternoonEnd } : {}),
            ...(scheduleConfig?.eveningStart !== undefined ? { eveningStart: scheduleConfig.eveningStart } : {}),
            ...(scheduleConfig?.eveningEnd !== undefined ? { eveningEnd: scheduleConfig.eveningEnd } : {}),
            ...(scheduleConfig?.defaultDuration !== undefined ? { defaultDuration: scheduleConfig.defaultDuration } : {}),

            ...(tuitionConfig?.bankName !== undefined ? { bankName: tuitionConfig.bankName } : {}),
            ...(tuitionConfig?.accountNumber !== undefined ? { accountNumber: tuitionConfig.accountNumber } : {}),
            ...(tuitionConfig?.accountHolder !== undefined ? { accountHolder: tuitionConfig.accountHolder } : {}),
            ...(tuitionConfig?.reminderDays !== undefined ? { reminderDays: tuitionConfig.reminderDays } : {}),
            ...(tuitionConfig?.autoReceipt !== undefined ? { autoReceipt: tuitionConfig.autoReceipt } : {}),

            ...(notifications?.lowSessions !== undefined ? { notifyLowSessions: notifications.lowSessions } : {}),
            ...(notifications?.overdueTuition !== undefined ? { notifyOverdueTuition: notifications.overdueTuition } : {}),
            ...(notifications?.attendanceReport !== undefined ? { notifyAttendanceReport: notifications.attendanceReport } : {}),
            ...(notifications?.teacherCheckin !== undefined ? { notifyTeacherCheckin: notifications.teacherCheckin } : {}),
        };

        const updated = await prisma.centerSetting.update({
            where: { id: 'default' },
            data,
        });

        res.json(formatSettings(updated));
    } catch (err) {
        next(err);
    }
});

export default router;
