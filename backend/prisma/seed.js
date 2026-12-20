import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { parseDateOnly } from '../src/lib/date.js';

const prisma = new PrismaClient();

const TEACHERS = [
    {
        id: 'GV01',
        name: 'Nguyễn Minh',
        shortName: 'Thầy Minh',
        role: 'Trưởng bộ môn Toán',
        subjects: ['Toán 12', 'Toán 10'],
        phone: '0905 111 222',
        email: 'minh.nguyen@tutoros.vn',
        sessionsDone: 18,
        sessionsTarget: 20,
        lateCount: 0,
        leaveCount: 1,
        ratePerSession: 350000,
        status: 'teaching',
        rating: 4.9,
        todayShift: '17:30 - 19:00 • P.201',
        checkinTime: '17:20',
    },
    {
        id: 'GV02',
        name: 'Trần Lan',
        shortName: 'Cô Lan',
        role: 'Giáo viên Tiếng Anh',
        subjects: ['Giao tiếp B1', 'IELTS 6.5+'],
        phone: '0914 333 444',
        email: 'lan.tran@tutoros.vn',
        sessionsDone: 16,
        sessionsTarget: 18,
        lateCount: 1,
        leaveCount: 0,
        ratePerSession: 380000,
        status: 'checked_in',
        rating: 4.8,
        todayShift: '18:00 - 19:30 • P.102',
        checkinTime: '17:52',
    },
    {
        id: 'GV03',
        name: 'Lê Hùng',
        shortName: 'Thầy Hùng',
        role: 'Giáo viên Tin học',
        subjects: ['Python cơ bản', 'Python nâng cao'],
        phone: '0935 555 666',
        email: 'hung.le@tutoros.vn',
        sessionsDone: 12,
        sessionsTarget: 14,
        lateCount: 0,
        leaveCount: 0,
        ratePerSession: 400000,
        status: 'pending',
        rating: 5.0,
        todayShift: '19:30 - 21:00 • Lab 1',
        checkinTime: null,
    },
    {
        id: 'GV04',
        name: 'Phạm Nam',
        shortName: 'Thầy Nam',
        role: 'Giáo viên Vật lý',
        subjects: ['Vật lý 11'],
        phone: '0908 777 888',
        email: 'nam.pham@tutoros.vn',
        sessionsDone: 14,
        sessionsTarget: 16,
        lateCount: 2,
        leaveCount: 1,
        ratePerSession: 320000,
        status: 'off',
        rating: 4.6,
        todayShift: '14:00 - 15:30 • P.203',
        checkinTime: '13:55',
    },
];

const CLASSES = [
    {
        id: 'L01',
        name: 'Toán 12 - Luyện đề',
        subject: 'Toán học',
        teacherId: 'GV01',
        room: 'P.201',
        schedule: 'T2, T4, T6 • 17:30 - 19:00',
        maxStudents: 20,
        completedSessions: 18,
        totalSessions: 24,
        tuitionFee: 2400000,
        startDate: '2026-09-15',
        status: 'active',
        description: 'Ôn tập trọng tâm và luyện giải đề thi tốt nghiệp THPT Quốc gia môn Toán.',
    },
    {
        id: 'L02',
        name: 'Tiếng Anh giao tiếp B1',
        subject: 'Tiếng Anh',
        teacherId: 'GV02',
        room: 'P.102',
        schedule: 'T3, T5 • 18:00 - 19:30',
        maxStudents: 15,
        completedSessions: 14,
        totalSessions: 20,
        tuitionFee: 2000000,
        startDate: '2026-10-01',
        status: 'active',
        description: 'Phát triển kỹ năng nghe - nói phản xạ tự nhiên theo các chủ đề thực tế.',
    },
    {
        id: 'L03',
        name: 'Lập trình Python cơ bản',
        subject: 'Tin học',
        teacherId: 'GV03',
        room: 'Lab 1',
        schedule: 'T2, T4 • 19:30 - 21:00',
        maxStudents: 20,
        completedSessions: 10,
        totalSessions: 16,
        tuitionFee: 2400000,
        startDate: '2026-10-20',
        status: 'active',
        description: 'Nhập môn tư duy lập trình, cấu trúc dữ liệu cơ bản và làm mini project thực tế.',
    },
    {
        id: 'L04',
        name: 'Vật lý 11 - Nâng cao',
        subject: 'Vật lý',
        teacherId: 'GV04',
        room: 'P.203',
        schedule: 'T3, T5 • 14:00 - 15:30',
        maxStudents: 16,
        completedSessions: 20,
        totalSessions: 24,
        tuitionFee: 1800000,
        startDate: '2026-09-05',
        status: 'active',
        description: 'Chuyên sâu dao động cơ, sóng và các dạng bài tập vận dụng cao lớp 11.',
    },
    {
        id: 'L05',
        name: 'IELTS 6.5+ (Dự bị)',
        subject: 'Tiếng Anh',
        teacherId: 'GV02',
        room: 'P.101',
        schedule: 'T7 • 08:00 - 09:30',
        maxStudents: 14,
        completedSessions: 0,
        totalSessions: 30,
        tuitionFee: 3600000,
        startDate: '2027-01-05',
        status: 'upcoming',
        description: 'Lớp chuẩn bị nền tảng từ vựng học thuật và chiến thuật làm 4 kỹ năng IELTS.',
    },
    {
        id: 'L06',
        name: 'Toán 10 - Cơ bản',
        subject: 'Toán học',
        teacherId: 'GV01',
        room: 'P.202',
        schedule: 'T7 • 09:45 - 11:15',
        maxStudents: 20,
        completedSessions: 24,
        totalSessions: 24,
        tuitionFee: 1600000,
        startDate: '2026-06-01',
        status: 'completed',
        description: 'Củng cố kiến thức đại số và hình học chương trình Toán 10 học kỳ 1.',
    },
    {
        id: 'L07',
        name: 'Lập trình Python nâng cao',
        subject: 'Tin học',
        teacherId: 'GV03',
        room: 'Lab 1',
        schedule: 'CN • 08:30 - 10:30',
        maxStudents: 15,
        completedSessions: 6,
        totalSessions: 16,
        tuitionFee: 2800000,
        startDate: '2026-11-01',
        status: 'active',
        description: 'Chuyên sâu lập trình hướng đối tượng, xử lý dữ liệu và xây dựng dự án Python hoàn chỉnh.',
    },
];

const SCHEDULE_SLOTS = [
    { id: 'SK01', day: 'T2', shift: 'evening', time: '17:30 - 19:00', classId: 'L01', teacherId: 'GV01', room: 'P.201', status: 'ongoing' },
    { id: 'SK02', day: 'T2', shift: 'evening', time: '19:30 - 21:00', classId: 'L03', teacherId: 'GV03', room: 'Lab 1', status: 'upcoming' },
    { id: 'SK03', day: 'T3', shift: 'afternoon', time: '14:00 - 15:30', classId: 'L04', teacherId: 'GV04', room: 'P.203', status: 'upcoming' },
    { id: 'SK04', day: 'T3', shift: 'evening', time: '18:00 - 19:30', classId: 'L02', teacherId: 'GV02', room: 'P.102', status: 'upcoming' },
    { id: 'SK05', day: 'T4', shift: 'evening', time: '17:30 - 19:00', classId: 'L01', teacherId: 'GV01', room: 'P.201', status: 'upcoming' },
    { id: 'SK06', day: 'T4', shift: 'evening', time: '19:30 - 21:00', classId: 'L03', teacherId: 'GV03', room: 'Lab 1', status: 'upcoming' },
    { id: 'SK07', day: 'T5', shift: 'afternoon', time: '14:00 - 15:30', classId: 'L04', teacherId: 'GV04', room: 'P.203', status: 'completed' },
    { id: 'SK08', day: 'T5', shift: 'evening', time: '18:00 - 19:30', classId: 'L02', teacherId: 'GV02', room: 'P.102', status: 'ongoing' },
    { id: 'SK09', day: 'T6', shift: 'evening', time: '17:30 - 19:00', classId: 'L01', teacherId: 'GV01', room: 'P.201', status: 'upcoming' },
    { id: 'SK10', day: 'T7', shift: 'morning', time: '08:00 - 09:30', classId: 'L05', teacherId: 'GV02', room: 'P.101', status: 'upcoming' },
    { id: 'SK11', day: 'T7', shift: 'morning', time: '09:45 - 11:15', classId: 'L06', teacherId: 'GV01', room: 'P.202', status: 'upcoming' },
    { id: 'SK12', day: 'CN', shift: 'morning', time: '08:30 - 10:30', classId: 'L07', teacherId: 'GV03', room: 'Lab 1', status: 'upcoming' },
];

const STUDENTS = [
    {
        id: 'HV001',
        name: 'Nguyễn Minh Quân',
        classId: 'L01',
        parentId: 'PH001',
        dob: '2009-03-14',
        phone: '0905 123 456',
        email: 'quan.nguyen@gmail.com',
        parentName: 'Nguyễn Văn Hùng',
        parentPhone: '0905 888 123',
        address: 'Thanh Khê, Đà Nẵng',
        completedSessions: 22,
        totalSessions: 24,
        feePerCycle: 2400000,
        tuitionStatus: 'pending',
        balance: -600000,
        status: 'active',
        joinDate: '2026-09-12',
        avgScore: 8.5,
        attendanceRate: 92,
    },
    {
        id: 'HV002',
        name: 'Trần Thị Mai',
        classId: 'L02',
        parentId: null,
        dob: '2010-07-22',
        phone: '0914 567 890',
        email: 'mai.tran@gmail.com',
        parentName: 'Trần Văn Nam',
        parentPhone: '0914 111 222',
        address: 'Hải Châu, Đà Nẵng',
        completedSessions: 6,
        totalSessions: 20,
        feePerCycle: 2000000,
        tuitionStatus: 'paid',
        balance: 500000,
        status: 'active',
        joinDate: '2026-10-01',
        avgScore: 8.8,
        attendanceRate: 100,
    },
    {
        id: 'HV003',
        name: 'Lê Hoàng Yến',
        classId: 'L02',
        parentId: null,
        dob: '2009-11-05',
        phone: '0914 789 234',
        email: 'yen.le@gmail.com',
        parentName: 'Lê Thị Hoa',
        parentPhone: '0914 999 333',
        address: 'Sơn Trà, Đà Nẵng',
        completedSessions: 19,
        totalSessions: 20,
        feePerCycle: 2000000,
        tuitionStatus: 'overdue',
        balance: -800000,
        status: 'active',
        joinDate: '2026-08-15',
        avgScore: 7.4,
        attendanceRate: 84,
    },
    {
        id: 'HV004',
        name: 'Phạm Gia Huy',
        classId: 'L03',
        parentId: null,
        dob: '2008-01-19',
        phone: '0935 456 890',
        email: 'huy.pham@gmail.com',
        parentName: 'Phạm Minh Tuấn',
        parentPhone: '0935 222 444',
        address: 'Cẩm Lệ, Đà Nẵng',
        completedSessions: 13,
        totalSessions: 16,
        feePerCycle: 2400000,
        tuitionStatus: 'paid',
        balance: 0,
        status: 'active',
        joinDate: '2026-10-20',
        avgScore: 9.1,
        attendanceRate: 96,
    },
    {
        id: 'HV005',
        name: 'Võ Thảo Vy',
        classId: 'L04',
        parentId: null,
        dob: '2010-05-30',
        phone: '0908 321 654',
        email: 'vy.vo@gmail.com',
        parentName: 'Võ Đức Anh',
        parentPhone: '0908 777 555',
        address: 'Liên Chiểu, Đà Nẵng',
        completedSessions: 24,
        totalSessions: 24,
        feePerCycle: 1800000,
        tuitionStatus: 'overdue',
        balance: -900000,
        status: 'active',
        joinDate: '2026-07-05',
        avgScore: 7.8,
        attendanceRate: 80,
    },
    {
        id: 'HV006',
        name: 'Đặng Quốc Bảo',
        classId: 'L01',
        parentId: null,
        dob: '2009-09-08',
        phone: '0982 654 321',
        email: 'bao.dang@gmail.com',
        parentName: 'Đặng Thị Lan',
        parentPhone: '0982 333 999',
        address: 'Ngũ Hành Sơn, Đà Nẵng',
        completedSessions: 6,
        totalSessions: 24,
        feePerCycle: 2400000,
        tuitionStatus: 'paid',
        balance: 0,
        status: 'active',
        joinDate: '2026-11-10',
        avgScore: 8.2,
        attendanceRate: 95,
    },
    {
        id: 'HV008',
        name: 'Nguyễn Bảo Ngọc',
        classId: 'L02',
        parentId: 'PH001',
        dob: '2012-06-18',
        phone: '0905 888 123',
        email: 'ngoc.nguyen@gmail.com',
        parentName: 'Nguyễn Văn Hùng',
        parentPhone: '0905 888 123',
        address: 'Thanh Khê, Đà Nẵng',
        completedSessions: 14,
        totalSessions: 20,
        feePerCycle: 2000000,
        tuitionStatus: 'paid',
        balance: 400000,
        status: 'active',
        joinDate: '2026-10-01',
        avgScore: 9.1,
        attendanceRate: 100,
    },
];

const ATTENDANCE_RECORDS = [
    // HV001 (L01)
    { classId: 'L01', studentId: 'HV001', sessionDate: '2026-12-16', sessionNumber: 22, topic: 'Luyện đề THPT Quốc gia số 04', status: 'present', note: 'Tập trung tốt, hoàn thành 45/50 câu.' },
    { classId: 'L01', studentId: 'HV001', sessionDate: '2026-12-14', sessionNumber: 21, topic: 'Tích phân & ứng dụng diện tích', status: 'present', note: 'Làm tốt phần bài tập về nhà.' },
    { classId: 'L01', studentId: 'HV001', sessionDate: '2026-12-11', sessionNumber: 20, topic: 'Nguyên hàm nâng cao', status: 'excused', note: 'Nghỉ có phép (ốm).' },
    { classId: 'L01', studentId: 'HV001', sessionDate: '2026-12-09', sessionNumber: 19, topic: 'Hàm số mũ & Logarit', status: 'late', note: 'Đến muộn 10 phút.' },
    // HV006 (L01)
    { classId: 'L01', studentId: 'HV006', sessionDate: '2026-12-16', sessionNumber: 6, topic: 'Luyện đề THPT Quốc gia số 04', status: 'present', note: 'Chăm chỉ làm bài tập về nhà.' },
    { classId: 'L01', studentId: 'HV006', sessionDate: '2026-12-14', sessionNumber: 5, topic: 'Tích phân & ứng dụng diện tích', status: 'present', note: '' },
    { classId: 'L01', studentId: 'HV006', sessionDate: '2026-12-11', sessionNumber: 4, topic: 'Nguyên hàm nâng cao', status: 'late', note: 'Tắc đường.' },
    // HV008 (L02)
    { classId: 'L02', studentId: 'HV008', sessionDate: '2026-12-17', sessionNumber: 14, topic: 'Listening Part 3 & Speaking chủ đề Du lịch', status: 'present', note: 'Phát âm rõ ràng, tự tin giao tiếp nhóm.' },
    { classId: 'L02', studentId: 'HV008', sessionDate: '2026-12-15', sessionNumber: 13, topic: 'Ngữ pháp Mệnh đề quan hệ', status: 'present', note: 'Hoàn thành xuất sắc bài kiểm tra ngắn.' },
    // HV002 & HV003 (L02)
    { classId: 'L02', studentId: 'HV002', sessionDate: '2026-12-17', sessionNumber: 6, topic: 'Listening Part 3 & Speaking chủ đề Du lịch', status: 'present', note: 'Phản xạ tốt.' },
    { classId: 'L02', studentId: 'HV002', sessionDate: '2026-12-15', sessionNumber: 5, topic: 'Ngữ pháp Mệnh đề quan hệ', status: 'present', note: '' },
    { classId: 'L02', studentId: 'HV003', sessionDate: '2026-12-17', sessionNumber: 19, topic: 'Listening Part 3 & Speaking chủ đề Du lịch', status: 'excused', note: 'Xin nghỉ có phép ôn thi.' },
    { classId: 'L02', studentId: 'HV003', sessionDate: '2026-12-15', sessionNumber: 18, topic: 'Ngữ pháp Mệnh đề quan hệ', status: 'present', note: '' },
    // HV004 (L03)
    { classId: 'L03', studentId: 'HV004', sessionDate: '2026-12-16', sessionNumber: 13, topic: 'Xử lý file JSON & CSV trong Python', status: 'present', note: 'Code tốt.' },
    { classId: 'L03', studentId: 'HV004', sessionDate: '2026-12-14', sessionNumber: 12, topic: 'Dictionary & List Comprehension', status: 'present', note: '' },
    // HV005 (L04)
    { classId: 'L04', studentId: 'HV005', sessionDate: '2026-12-17', sessionNumber: 24, topic: 'Ôn tập tổng hợp Sóng cơ & Giao thoa', status: 'absent', note: 'Chưa báo phép.' },
    { classId: 'L04', studentId: 'HV005', sessionDate: '2026-12-15', sessionNumber: 23, topic: 'Sóng dừng và nguồn âm', status: 'present', note: '' },
];

const ASSIGNMENTS = [
    {
        id: 'BT01',
        title: 'Đề luyện tập Tích phân số 04',
        classId: 'L01',
        teacherId: 'GV01',
        dueDate: '2026-12-20',
        status: 'grading',
        description: 'Hoàn thành 30 câu trắc nghiệm và 4 câu tự luận phần ứng dụng tích phân.',
        submissions: [
            { studentId: 'HV001', status: 'submitted', score: 8.5, comment: 'Làm tốt phần cơ bản, lưu ý đổi cận.' },
            { studentId: 'HV006', status: 'submitted', score: null, comment: '' },
        ],
    },
    {
        id: 'BT02',
        title: 'Ghi âm chủ đề: Daily Routine (3 phút)',
        classId: 'L02',
        teacherId: 'GV02',
        dueDate: '2026-12-22',
        status: 'open',
        description: 'Quay audio hoặc video ngắn mô tả lịch trình một ngày của em bằng thì hiện tại đơn.',
        submissions: [
            { studentId: 'HV002', status: 'graded', score: 9.0, comment: 'Phát âm rõ, ngữ điệu tự nhiên.' },
            { studentId: 'HV003', status: 'missing', score: null, comment: '' },
            { studentId: 'HV008', status: 'graded', score: 9.5, comment: 'Trôi chảy, sử dụng từ vựng tốt.' },
        ],
    },
    {
        id: 'BT03',
        title: 'Mini Project: Quản lý danh sách sinh viên',
        classId: 'L03',
        teacherId: 'GV03',
        dueDate: '2026-12-25',
        status: 'open',
        description: 'Viết chương trình CLI thêm, sửa, xóa và tìm kiếm sinh viên dùng list/dict.',
        submissions: [
            { studentId: 'HV004', status: 'graded', score: 9.5, comment: 'Code sạch, tách hàm hợp lý.' },
        ],
    },
    {
        id: 'BT04',
        title: 'Bài tập chuyên đề Sóng cơ học',
        classId: 'L04',
        teacherId: 'GV04',
        dueDate: '2026-12-16',
        status: 'closed',
        description: 'Giải toàn bộ bài tập mức độ vận dụng trong tài liệu phát buổi 19.',
        submissions: [
            { studentId: 'HV005', status: 'graded', score: 7.5, comment: 'Cần xem lại công thức giao thoa sóng.' },
        ],
    },
    {
        id: 'BT05',
        title: 'Bài tập tích phân mức 3',
        classId: 'L01',
        teacherId: 'GV01',
        dueDate: '2026-12-14',
        status: 'closed',
        description: 'Bộ 15 bài tập tự luận tích phân từng phần và đổi biến số.',
        submissions: [
            { studentId: 'HV001', status: 'graded', score: 9.0, comment: 'Trình bày rõ ràng.' },
            { studentId: 'HV006', status: 'graded', score: 8.2, comment: 'Ổn định.' },
        ],
    },
    {
        id: 'BT06',
        title: 'Chuyên đề logarit',
        classId: 'L01',
        teacherId: 'GV01',
        dueDate: '2026-12-10',
        status: 'closed',
        description: 'Bài tập phương trình và bất phương trình logarit.',
        submissions: [
            { studentId: 'HV001', status: 'missing', score: null, comment: 'Chưa nộp bài.' },
        ],
    },
    {
        id: 'BT07',
        title: 'Từ vựng chủ đề Travel',
        classId: 'L02',
        teacherId: 'GV02',
        dueDate: '2026-12-12',
        status: 'closed',
        description: 'Hoàn thành bài kiểm tra 40 từ vựng và đặt câu giao tiếp du lịch.',
        submissions: [
            { studentId: 'HV008', status: 'graded', score: 8.8, comment: 'Nhớ từ tốt.' },
            { studentId: 'HV002', status: 'graded', score: 8.6, comment: '' },
        ],
    },
];

const FEEDBACKS = [
    {
        id: 'NX01',
        studentId: 'HV001',
        classId: 'L01',
        teacherId: 'GV01',
        date: '2026-12-17',
        tag: 'Tích cực',
        tagType: 'positive',
        content: 'Nắm chắc phương pháp giải tích phân, tốc độ làm bài cải thiện rõ rệt so với tháng trước.',
    },
    {
        id: 'NX02',
        studentId: 'HV003',
        classId: 'L02',
        teacherId: 'GV02',
        date: '2026-12-16',
        tag: 'Cần lưu ý',
        tagType: 'warning',
        content: 'Cần chủ động ôn lại từ vựng bài 6 và nộp bài ghi âm đúng hạn để cô sửa phát âm.',
    },
    {
        id: 'NX03',
        studentId: 'HV004',
        classId: 'L03',
        teacherId: 'GV03',
        date: '2026-12-15',
        tag: 'Xuất sắc',
        tagType: 'positive',
        content: 'Tư duy thuật toán nhanh, hoàn thành sớm bài tập và chủ động hỗ trợ bạn cùng lớp.',
    },
    {
        id: 'NX04',
        studentId: 'HV005',
        classId: 'L04',
        teacherId: 'GV04',
        date: '2026-12-14',
        tag: 'Cần lưu ý',
        tagType: 'warning',
        content: 'Nghỉ 1 buổi do ôn thi học kỳ, cần xem lại video bài giảng phần sóng dừng.',
    },
    {
        id: 'NX05',
        studentId: 'HV008',
        classId: 'L02',
        teacherId: 'GV02',
        date: '2026-12-17',
        tag: 'Xuất sắc',
        tagType: 'positive',
        content: 'Phát âm rõ ràng, tự tin giao tiếp nhóm và hoàn thành xuất sắc bài kiểm tra ngắn.',
    },
];

// 12 tháng thu/chi 2026 (T1..T12) để biểu đồ Reports (3m / 6m / 1y) luôn tính động từ DB
function buildSeedLedgerTransactions() {
    const monthlyTargets = [
        // [month, revMath, revEng, revPy, revPhys, salaryOut, opsOut] (in VND)
        [1, 9600000, 6800000, 4800000, 2800000, 8800000, 3400000],   // T1: rev 24.0tr, exp 12.2tr
        [2, 9200000, 6200000, 4400000, 2700000, 8500000, 3300000],   // T2: rev 22.5tr, exp 11.8tr
        [3, 11200000, 7600000, 5200000, 3400000, 9500000, 3600000],  // T3: rev 27.4tr, exp 13.1tr
        [4, 11800000, 8000000, 5600000, 3600000, 9900000, 3700000],  // T4: rev 29.0tr, exp 13.6tr
        [5, 12400000, 8400000, 6000000, 3700000, 10200000, 3800000], // T5: rev 30.5tr, exp 14.0tr
        [6, 12800000, 8600000, 6000000, 3800000, 10400000, 3800000], // T6: rev 31.2tr, exp 14.2tr
        [7, 13000000, 8800000, 6200000, 4000000, 10600000, 3900000], // T7: rev 32.0tr, exp 14.5tr
        [8, 15400000, 10600000, 7400000, 4600000, 11800000, 4200000], // T8: rev 38.0tr, exp 16.0tr
        [9, 16800000, 11400000, 7800000, 5000000, 12800000, 4400000], // T9: rev 41.0tr, exp 17.2tr
        [10, 16000000, 10800000, 7400000, 4800000, 12400000, 4400000], // T10: rev 39.0tr, exp 16.8tr
        [11, 17600000, 12000000, 8200000, 5200000, 13400000, 4600000], // T11: rev 43.0tr, exp 18.0tr
    ];

    const list = [];
    let counter = 1;
    const nextId = () => `GD${String(counter++).padStart(2, '0')}`;

    // Keep GD01..GD06 as the 6 recent Dec 2026 transactions from mockData.js
    list.push(
        {
            id: nextId(), // GD01
            txDate: '2026-12-18',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí Đặng Quốc Bảo',
            amount: 2400000,
            balanceAfter: 0,
            method: 'Chuyển khoản',
            note: 'Đóng đủ học phí kỳ 1 lớp Toán 12 - Luyện đề',
            studentId: 'HV006',
            classId: 'L01',
        },
        {
            id: nextId(), // GD02
            txDate: '2026-12-17',
            type: 'salary',
            direction: 'out',
            category: 'Lương GV',
            title: 'Chi thù lao Thầy Minh (tạm ứng)',
            amount: 3500000,
            balanceAfter: null,
            method: 'Chuyển khoản',
            note: 'Tạm ứng lương tháng 12/2026',
            studentId: null,
            classId: null,
        },
        {
            id: nextId(), // GD03
            txDate: '2026-12-16',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí Phạm Gia Huy',
            amount: 2400000,
            balanceAfter: 0,
            method: 'Chuyển khoản',
            note: 'Đóng học phí lớp Lập trình Python cơ bản',
            studentId: 'HV004',
            classId: 'L03',
        },
        {
            id: nextId(), // GD04
            txDate: '2026-12-15',
            type: 'expense',
            direction: 'out',
            category: 'Vận hành',
            title: 'Thanh toán tiền điện & nước tháng 12',
            amount: 1850000,
            balanceAfter: null,
            method: 'Chuyển khoản',
            note: 'Chi phí vận hành cơ sở Thanh Khê',
            studentId: null,
            classId: null,
        },
        {
            id: nextId(), // GD05
            txDate: '2026-12-14',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí Trần Thị Mai',
            amount: 2500000,
            balanceAfter: 500000,
            method: 'Chuyển khoản',
            note: 'Đóng học phí + nạp dư 500.000đ ví trả trước',
            studentId: 'HV002',
            classId: 'L02',
        },
        {
            id: nextId(), // GD06
            txDate: '2026-12-12',
            type: 'expense',
            direction: 'out',
            category: 'Học liệu',
            title: 'In ấn tài liệu luyện thi HK1',
            amount: 650000,
            balanceAfter: null,
            method: 'Tiền mặt',
            note: 'Đề cương Toán 12 & Vật lý 11',
            studentId: null,
            classId: null,
        },
        // Remaining Dec 2026 transactions so T12 totals match 45.2tr revenue / 18.6tr expense
        {
            id: nextId(),
            txDate: '2026-12-10',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí Nguyễn Bảo Ngọc',
            amount: 2400000,
            balanceAfter: 400000,
            method: 'Chuyển khoản',
            note: 'Đóng học phí + nạp trước 400.000đ',
            studentId: 'HV008',
            classId: 'L02',
        },
        {
            id: nextId(),
            txDate: '2026-12-08',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí Nguyễn Minh Quân (đợt 1)',
            amount: 1800000,
            balanceAfter: -600000,
            method: 'Chuyển khoản',
            note: 'Thanh toán một phần kỳ học',
            studentId: 'HV001',
            classId: 'L01',
        },
        {
            id: nextId(),
            txDate: '2026-12-06',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí đợt tháng 12 - Khối Toán 12 & Toán 10',
            amount: 14200000,
            balanceAfter: null,
            method: 'Chuyển khoản',
            note: 'Tổng hợp thu học phí các học viên lớp Toán',
            studentId: null,
            classId: 'L01',
        },
        {
            id: nextId(),
            txDate: '2026-12-05',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí đợt tháng 12 - Khối Tiếng Anh B1 & IELTS',
            amount: 7700000,
            balanceAfter: null,
            method: 'Chuyển khoản',
            note: 'Tổng hợp thu học phí các học viên lớp Tiếng Anh',
            studentId: null,
            classId: 'L02',
        },
        {
            id: nextId(),
            txDate: '2026-12-04',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí đợt tháng 12 - Khối Tin học Python',
            amount: 6400000,
            balanceAfter: null,
            method: 'Chuyển khoản',
            note: 'Tổng hợp thu học phí lớp Python cơ bản & nâng cao',
            studentId: null,
            classId: 'L03',
        },
        {
            id: nextId(),
            txDate: '2026-12-03',
            type: 'tuition_payment',
            direction: 'in',
            category: 'Học phí',
            title: 'Thu học phí đợt tháng 12 - Khối Vật lý 11',
            amount: 5400000,
            balanceAfter: null,
            method: 'Tiền mặt',
            note: 'Tổng hợp thu học phí lớp Vật lý 11 - Nâng cao',
            studentId: null,
            classId: 'L04',
        },
        {
            id: nextId(),
            txDate: '2026-12-02',
            type: 'salary',
            direction: 'out',
            category: 'Lương GV',
            title: 'Chi thù lao giảng dạy tháng 12 (đội ngũ GV)',
            amount: 10200000,
            balanceAfter: null,
            method: 'Chuyển khoản',
            note: 'Chi lương Cô Lan, Thầy Hùng, Thầy Nam',
            studentId: null,
            classId: null,
        },
        {
            id: nextId(),
            txDate: '2026-12-01',
            type: 'expense',
            direction: 'out',
            category: 'Vận hành',
            title: 'Thuê mặt bằng & Internet tháng 12',
            amount: 2400000,
            balanceAfter: null,
            method: 'Chuyển khoản',
            note: 'Chi phí cố định hàng tháng',
            studentId: null,
            classId: null,
        }
    );

    // T1..T11 2026 historical ledger entries
    for (const [m, revMath, revEng, revPy, revPhys, salaryOut, opsOut] of monthlyTargets) {
        const mm = String(m).padStart(2, '0');
        list.push(
            {
                id: nextId(),
                txDate: `2026-${mm}-10`,
                type: 'tuition_payment',
                direction: 'in',
                category: 'Học phí',
                title: `Thu học phí tháng ${m}/2026 - Toán học`,
                amount: revMath,
                balanceAfter: null,
                method: 'Chuyển khoản',
                note: `Tổng thu lớp Toán tháng ${m}/2026`,
                studentId: null,
                classId: 'L01',
            },
            {
                id: nextId(),
                txDate: `2026-${mm}-12`,
                type: 'tuition_payment',
                direction: 'in',
                category: 'Học phí',
                title: `Thu học phí tháng ${m}/2026 - Tiếng Anh`,
                amount: revEng,
                balanceAfter: null,
                method: 'Chuyển khoản',
                note: `Tổng thu lớp Tiếng Anh tháng ${m}/2026`,
                studentId: null,
                classId: 'L02',
            },
            {
                id: nextId(),
                txDate: `2026-${mm}-14`,
                type: 'tuition_payment',
                direction: 'in',
                category: 'Học phí',
                title: `Thu học phí tháng ${m}/2026 - Tin học Python`,
                amount: revPy,
                balanceAfter: null,
                method: 'Chuyển khoản',
                note: `Tổng thu lớp Python tháng ${m}/2026`,
                studentId: null,
                classId: 'L03',
            },
            {
                id: nextId(),
                txDate: `2026-${mm}-15`,
                type: 'tuition_payment',
                direction: 'in',
                category: 'Học phí',
                title: `Thu học phí tháng ${m}/2026 - Vật lý`,
                amount: revPhys,
                balanceAfter: null,
                method: 'Tiền mặt',
                note: `Tổng thu lớp Vật lý tháng ${m}/2026`,
                studentId: null,
                classId: 'L04',
            },
            {
                id: nextId(),
                txDate: `2026-${mm}-25`,
                type: 'salary',
                direction: 'out',
                category: 'Lương GV',
                title: `Chi thù lao giáo viên tháng ${m}/2026`,
                amount: salaryOut,
                balanceAfter: null,
                method: 'Chuyển khoản',
                note: `Thanh toán lương giảng dạy tháng ${m}/2026`,
                studentId: null,
                classId: null,
            },
            {
                id: nextId(),
                txDate: `2026-${mm}-27`,
                type: 'expense',
                direction: 'out',
                category: 'Vận hành',
                title: `Chi phí vận hành & học liệu tháng ${m}/2026`,
                amount: opsOut,
                balanceAfter: null,
                method: 'Chuyển khoản',
                note: `Mặt bằng, điện nước, in ấn tháng ${m}/2026`,
                studentId: null,
                classId: null,
            }
        );
    }

    return list;
}

async function main() {
    console.log('Bắt đầu seed dữ liệu TutorOS...');

    // 1. CenterSetting mặc định
    await prisma.centerSetting.upsert({
        where: { id: 'default' },
        update: {},
        create: {
            id: 'default',
            centerName: 'TutorOS Academy Đà Nẵng',
            hotline: '0905 123 456',
            email: 'lienhe@tutoros.vn',
            address: '123 Nguyễn Văn Linh, Thanh Khê, Đà Nẵng',
            website: 'https://tutoros.vn',
            morningStart: '07:30',
            morningEnd: '11:30',
            afternoonStart: '13:30',
            afternoonEnd: '17:00',
            eveningStart: '17:30',
            eveningEnd: '21:00',
            defaultDuration: 90,
            bankName: 'Vietcombank',
            accountNumber: '0041000123456',
            accountHolder: 'TUTOROS ACADEMY',
            reminderDays: 3,
            autoReceipt: true,
            notifyLowSessions: true,
            notifyOverdueTuition: true,
            notifyAttendanceReport: false,
            notifyTeacherCheckin: true,
        },
    });

    // 2. Teachers (GV01..GV04)
    for (const teacher of TEACHERS) {
        await prisma.teacher.upsert({
            where: { id: teacher.id },
            update: teacher,
            create: teacher,
        });
    }

    // 3. 3 tài khoản demo (bcryptjs hash)
    const passwordHash = await bcrypt.hash('123456', 10);
    const demoUsers = [
        {
            id: 'USR_ADMIN',
            email: 'admin@tutoros.vn',
            passwordHash,
            name: 'Quản trị viên',
            role: 'admin',
            teacherId: null,
        },
        {
            id: 'USR_GV01',
            email: 'gv.minh@tutoros.vn',
            passwordHash,
            name: 'Thầy Minh',
            role: 'teacher',
            teacherId: 'GV01',
        },
        {
            id: 'PH001',
            email: 'phuhuynh@tutoros.vn',
            passwordHash,
            name: 'Nguyễn Văn Hùng',
            role: 'parent',
            teacherId: null,
        },
    ];

    for (const u of demoUsers) {
        await prisma.user.upsert({
            where: { email: u.email },
            update: {
                name: u.name,
                role: u.role,
                teacherId: u.teacherId,
                passwordHash: u.passwordHash,
            },
            create: u,
        });
    }

    // 4. Classes (L01..L07)
    for (const cls of CLASSES) {
        const data = {
            ...cls,
            startDate: parseDateOnly(cls.startDate),
        };
        await prisma.class.upsert({
            where: { id: cls.id },
            update: data,
            create: data,
        });
    }

    // 5. ScheduleSlots (SK01..SK12)
    for (const slot of SCHEDULE_SLOTS) {
        await prisma.scheduleSlot.upsert({
            where: { id: slot.id },
            update: slot,
            create: slot,
        });
    }

    // 6. Students (HV001..HV006, HV008)
    for (const st of STUDENTS) {
        const data = {
            ...st,
            dob: parseDateOnly(st.dob),
            joinDate: parseDateOnly(st.joinDate),
        };
        await prisma.student.upsert({
            where: { id: st.id },
            update: data,
            create: data,
        });
    }

    // 7. AttendanceRecords
    for (const rec of ATTENDANCE_RECORDS) {
        const sessionDate = parseDateOnly(rec.sessionDate);
        await prisma.attendanceRecord.upsert({
            where: {
                classId_studentId_sessionDate: {
                    classId: rec.classId,
                    studentId: rec.studentId,
                    sessionDate,
                },
            },
            update: {
                sessionNumber: rec.sessionNumber,
                topic: rec.topic,
                status: rec.status,
                note: rec.note,
            },
            create: {
                classId: rec.classId,
                studentId: rec.studentId,
                sessionDate,
                sessionNumber: rec.sessionNumber,
                topic: rec.topic,
                status: rec.status,
                note: rec.note,
                recordedById: 'USR_GV01',
            },
        });
    }

    // 8. Assignments & Submissions
    for (const asg of ASSIGNMENTS) {
        const { submissions, ...assignmentData } = asg;
        const payload = {
            ...assignmentData,
            dueDate: parseDateOnly(assignmentData.dueDate),
        };
        await prisma.assignment.upsert({
            where: { id: asg.id },
            update: payload,
            create: payload,
        });

        for (const sub of submissions) {
            await prisma.submission.upsert({
                where: {
                    assignmentId_studentId: {
                        assignmentId: asg.id,
                        studentId: sub.studentId,
                    },
                },
                update: {
                    status: sub.status,
                    score: sub.score,
                    comment: sub.comment,
                },
                create: {
                    assignmentId: asg.id,
                    studentId: sub.studentId,
                    status: sub.status,
                    score: sub.score,
                    comment: sub.comment,
                    submittedAt: sub.status === 'missing' ? null : new Date('2026-12-17T10:00:00Z'),
                },
            });
        }
    }

    // 9. Feedbacks (NX01..NX05)
    for (const fb of FEEDBACKS) {
        const data = {
            ...fb,
            date: parseDateOnly(fb.date),
        };
        await prisma.feedback.upsert({
            where: { id: fb.id },
            update: data,
            create: data,
        });
    }

    // 10. TeacherCheckins (ngày 18/12/2026 - trừ GV03 đang pending)
    const todayCheckins = [
        { teacherId: 'GV01', checkinDate: '2026-12-18', checkinTime: '17:20', shift: '17:30 - 19:00 • P.201', status: 'teaching' },
        { teacherId: 'GV02', checkinDate: '2026-12-18', checkinTime: '17:52', shift: '18:00 - 19:30 • P.102', status: 'checked_in' },
        { teacherId: 'GV04', checkinDate: '2026-12-18', checkinTime: '13:55', shift: '14:00 - 15:30 • P.203', status: 'off' },
    ];
    for (const ck of todayCheckins) {
        const checkinDate = parseDateOnly(ck.checkinDate);
        await prisma.teacherCheckin.upsert({
            where: {
                teacherId_checkinDate: {
                    teacherId: ck.teacherId,
                    checkinDate,
                },
            },
            update: {
                checkinTime: ck.checkinTime,
                shift: ck.shift,
                status: ck.status,
            },
            create: {
                ...ck,
                checkinDate,
            },
        });
    }

    // 11. LedgerTransactions (12 tháng 2026)
    const ledgerItems = buildSeedLedgerTransactions();
    for (const tx of ledgerItems) {
        const data = {
            ...tx,
            txDate: parseDateOnly(tx.txDate),
            createdById: 'USR_ADMIN',
        };
        await prisma.ledgerTransaction.upsert({
            where: { id: tx.id },
            update: data,
            create: data,
        });
    }

    console.log(
        `Seed hoàn tất: ${TEACHERS.length} GV, ${CLASSES.length} lớp, ${STUDENTS.length} HV, ${SCHEDULE_SLOTS.length} lịch dạy, ${ASSIGNMENTS.length} bài tập, ${FEEDBACKS.length} nhận xét, ${ledgerItems.length} giao dịch sổ cái.`
    );
}

main()
    .catch((err) => {
        console.error('Lỗi khi chạy seed:', err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
