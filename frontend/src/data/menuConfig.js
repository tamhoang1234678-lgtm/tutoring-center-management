import {
    LayoutDashboard,
    CalendarDays,
    Users,
    BookOpen,
    CalendarCheck,
    ClipboardList,
    CreditCard,
    UserCog,
    BarChart3,
    Settings,
} from 'lucide-react';

export const menuGroups = [
    {
        title: 'Điều hành',
        items: [
            { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, roles: ['admin', 'teacher'] },
            { id: 'schedule', label: 'Lịch dạy & TKB', icon: CalendarDays, roles: ['admin', 'teacher'] },
        ],
    },
    {
        title: 'Đào tạo',
        items: [
            { id: 'students', label: 'Học viên', icon: Users, roles: ['admin', 'teacher'] },
            { id: 'classes', label: 'Lớp học', icon: BookOpen, roles: ['admin', 'teacher'] },
            { id: 'attendance', label: 'Điểm danh', icon: CalendarCheck, roles: ['admin', 'teacher'] },
            { id: 'assignments', label: 'Bài tập & Nhận xét', icon: ClipboardList, roles: ['admin', 'teacher'] },
        ],
    },
    {
        title: 'Tài chính & Nhân sự',
        items: [
            { id: 'tuition', label: 'Học phí & Công nợ', icon: CreditCard, roles: ['admin'] },
            { id: 'teachers', label: 'Giáo viên & Chấm công', icon: UserCog, roles: ['admin'] },
            { id: 'reports', label: 'Báo cáo doanh thu', icon: BarChart3, roles: ['admin'] },
        ],
    },
    {
        title: 'Hệ thống',
        items: [
            { id: 'settings', label: 'Cài đặt trung tâm', icon: Settings, roles: ['admin'] },
        ],
    },
];
