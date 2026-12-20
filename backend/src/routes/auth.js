import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { authenticate, signAccessToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

const loginSchema = z.object({
    email: z.string().trim().email('Email không hợp lệ'),
    password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z.string().min(6, 'Mật khẩu mới cần ít nhất 6 ký tự'),
});

router.post('/login', validate(loginSchema), async (req, res, next) => {
    try {
        const email = req.body.email.toLowerCase();
        const { password } = req.body;

        const user = await prisma.user.findUnique({
            where: { email },
            include: {
                teacher: { select: { id: true, name: true, shortName: true } },
                children: { select: { id: true, name: true, classId: true } },
            },
        });

        if (!user) {
            throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác');
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác');
        }

        const token = signAccessToken(user);

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                teacherId: user.teacherId,
                ...(user.role === 'parent' ? { parentId: user.id, childrenCount: user.children.length } : {}),
                ...(user.teacher ? { teacher: user.teacher } : {}),
            },
        });
    } catch (err) {
        next(err);
    }
});

router.get('/me', authenticate, async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: {
                teacher: { select: { id: true, name: true, shortName: true, role: true } },
                children: { select: { id: true, name: true, classId: true } },
            },
        });

        if (!user) {
            throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không tồn tại');
        }

        res.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                teacherId: user.teacherId,
                ...(user.role === 'parent' ? { parentId: user.id, children: user.children } : {}),
                ...(user.teacher ? { teacher: user.teacher } : {}),
            },
        });
    } catch (err) {
        next(err);
    }
});

router.post(
    '/change-password',
    authenticate,
    validate(changePasswordSchema),
    async (req, res, next) => {
        try {
            const { currentPassword, newPassword } = req.body;
            const user = await prisma.user.findUnique({ where: { id: req.user.id } });
            if (!user) {
                throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không tồn tại');
            }

            const valid = await bcrypt.compare(currentPassword, user.passwordHash);
            if (!valid) {
                throw new AppError(400, 'INVALID_PASSWORD', 'Mật khẩu hiện tại không chính xác');
            }

            const passwordHash = await bcrypt.hash(newPassword, 10);
            await prisma.user.update({
                where: { id: user.id },
                data: { passwordHash },
            });

            res.json({ message: 'Đổi mật khẩu thành công' });
        } catch (err) {
            next(err);
        }
    }
);

router.post('/logout', authenticate, (_req, res) => {
    res.json({ message: 'Đăng xuất thành công' });
});

export default router;
