import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';
import { AppError } from './errorHandler.js';

export function signAccessToken(user) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new AppError(500, 'CONFIG_ERROR', 'JWT_SECRET chưa được cấu hình trên máy chủ');
    }
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
            role: user.role,
            name: user.name,
            teacherId: user.teacherId ?? null,
        },
        secret,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
}

export async function authenticate(req, _res, next) {
    try {
        const authHeader = req.headers.authorization || '';
        const [scheme, token] = authHeader.split(' ');
        if (scheme !== 'Bearer' || !token) {
            throw new AppError(401, 'UNAUTHORIZED', 'Thiếu hoặc sai định dạng Bearer token');
        }

        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new AppError(500, 'CONFIG_ERROR', 'JWT_SECRET chưa được cấu hình trên máy chủ');
        }

        const payload = jwt.verify(token, secret);
        const user = await prisma.user.findUnique({
            where: { id: payload.sub },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                teacherId: true,
            },
        });

        if (!user) {
            throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không tồn tại hoặc đã bị vô hiệu hóa');
        }

        req.user = user;
        next();
    } catch (err) {
        next(err);
    }
}

export function requireRole(...roles) {
    return (req, _res, next) => {
        if (!req.user) {
            return next(new AppError(401, 'UNAUTHORIZED', 'Chưa xác thực người dùng'));
        }
        if (!roles.includes(req.user.role)) {
            return next(
                new AppError(
                    403,
                    'FORBIDDEN',
                    'Bạn không có quyền truy cập vào tài nguyên hoặc thao tác này'
                )
            );
        }
        return next();
    };
}
