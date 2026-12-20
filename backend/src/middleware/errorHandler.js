import { ZodError } from 'zod';

export class AppError extends Error {
    constructor(statusCode, error, message, details = undefined) {
        super(message);
        this.statusCode = statusCode;
        this.error = error;
        this.details = details;
    }
}

export function notFoundHandler(req, res) {
    res.status(404).json({
        error: 'NOT_FOUND',
        message: `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`,
    });
}

export function errorHandler(err, req, res, _next) {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            error: err.error,
            message: err.message,
            ...(err.details !== undefined ? { details: err.details } : {}),
        });
    }

    if (err instanceof ZodError) {
        return res.status(400).json({
            error: 'VALIDATION_ERROR',
            message: 'Dữ liệu đầu vào không hợp lệ',
            details: err.issues.map((issue) => ({
                path: issue.path.join('.'),
                message: issue.message,
            })),
        });
    }

    if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
        return res.status(401).json({
            error: 'UNAUTHORIZED',
            message:
                err.name === 'TokenExpiredError'
                    ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại'
                    : 'Token xác thực không hợp lệ',
        });
    }

    // Prisma Known Request Errors
    if (err?.code === 'P2002') {
        const fields = Array.isArray(err.meta?.target) ? err.meta.target : undefined;
        return res.status(409).json({
            error: 'CONFLICT',
            message: 'Dữ liệu đã tồn tại (vi phạm ràng buộc duy nhất)',
            ...(fields ? { details: { fields } } : {}),
        });
    }

    if (err?.code === 'P2025') {
        return res.status(404).json({
            error: 'NOT_FOUND',
            message: 'Không tìm thấy bản ghi yêu cầu',
        });
    }

    if (err?.code === 'P2003') {
        return res.status(400).json({
            error: 'FOREIGN_KEY_CONSTRAINT',
            message: 'Dữ liệu liên kết không tồn tại hoặc bản ghi đang được tham chiếu',
        });
    }

    if (err?.type === 'entity.parse.failed') {
        return res.status(400).json({
            error: 'INVALID_JSON',
            message: 'Nội dung JSON trong request body không hợp lệ',
        });
    }

    console.error('[UnhandledError]', err);
    return res.status(err?.statusCode || 500).json({
        error: 'INTERNAL_SERVER_ERROR',
        message: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau',
    });
}
