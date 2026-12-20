import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireRole('admin', 'teacher'));

router.get('/', async (req, res, next) => {
    try {
        const q = String(req.query.q || '').trim();
        if (!q) {
            return res.json({ query: '', classes: [], students: [], results: [] });
        }

        const keyword = q.toLowerCase();

        const [allClasses, allStudents] = await Promise.all([
            prisma.class.findMany({
                include: { teacher: { select: { id: true, name: true, shortName: true } } },
                orderBy: { id: 'asc' },
            }),
            prisma.student.findMany({
                include: { class: { select: { id: true, name: true } } },
                orderBy: { id: 'asc' },
            }),
        ]);

        const matchedClasses = allClasses
            .filter(
                (c) =>
                    c.id.toLowerCase().includes(keyword) ||
                    c.name.toLowerCase().includes(keyword) ||
                    c.subject.toLowerCase().includes(keyword) ||
                    c.room.toLowerCase().includes(keyword) ||
                    (c.teacher?.name || '').toLowerCase().includes(keyword) ||
                    (c.teacher?.shortName || '').toLowerCase().includes(keyword)
            )
            .slice(0, 10);

        const matchedStudents = allStudents
            .filter(
                (s) =>
                    s.id.toLowerCase().includes(keyword) ||
                    s.name.toLowerCase().includes(keyword) ||
                    s.phone.toLowerCase().includes(keyword) ||
                    s.parentName.toLowerCase().includes(keyword) ||
                    s.classId.toLowerCase().includes(keyword) ||
                    (s.class?.name || '').toLowerCase().includes(keyword)
            )
            .slice(0, 10);

        const classes = matchedClasses.map((c) => ({
            key: `class-${c.id}`,
            id: c.id,
            title: c.name,
            subtitle: `${c.id} • ${c.teacher.shortName} • ${c.room}`,
            targetMenu: 'classes',
            navParams: { classId: c.id },
            type: 'class',
        }));

        const students = matchedStudents.map((s) => ({
            key: `student-${s.id}`,
            id: s.id,
            title: s.name,
            subtitle: `${s.id} • ${s.class.name}`,
            targetMenu: 'students',
            navParams: { studentId: s.id },
            type: 'student',
        }));

        return res.json({
            query: q,
            classes,
            students,
            results: [...classes, ...students],
        });
    } catch (err) {
        return next(err);
    }
});

export default router;
