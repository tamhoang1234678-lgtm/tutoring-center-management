import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth.js';
import searchRoutes from './routes/search.js';
import dashboardRoutes from './routes/dashboard.js';
import classesRoutes from './routes/classes.js';
import schedulesRoutes from './routes/schedules.js';
import studentsRoutes from './routes/students.js';
import attendanceRoutes from './routes/attendance.js';
import assignmentsRoutes from './routes/assignments.js';
import feedbacksRoutes from './routes/feedbacks.js';
import tuitionRoutes from './routes/tuition.js';
import teachersRoutes from './routes/teachers.js';
import reportsRoutes from './routes/reports.js';
import settingsRoutes from './routes/settings.js';
import parentRoutes from './routes/parent.js';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

app.use(
    cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(
                new AppError(403, 'CORS_FORBIDDEN', `Origin ${origin} không được phép truy cập API`)
            );
        },
        credentials: true,
    })
);

app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

// Mount API routers
app.use('/api/auth', authRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/schedules', schedulesRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/assignments', assignmentsRoutes);
app.use('/api/feedbacks', feedbacksRoutes);
app.use('/api/tuition', tuitionRoutes);
app.use('/api/teachers', teachersRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/parent', parentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
