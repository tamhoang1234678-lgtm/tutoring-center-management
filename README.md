# TutorOS — Hệ thống Quản lý Trung tâm Dạy thêm

Ứng dụng web full-stack quản lý trung tâm dạy thêm (Đồ án Cơ sở 2), hỗ trợ 3 vai trò **Admin**, **Giáo viên** và **Phụ huynh** với đồng bộ dữ liệu thời gian thực qua REST API và sổ cái học phí bất biến.

---

## Kiến trúc 3 lớp

| Thành phần | Công nghệ | Vai trò |
| --- | --- | --- |
| **Frontend** (`frontend/`) | React 19, Vite, Tailwind CSS v4, Recharts, Lucide React | Giao diện người dùng tiếng Việt, gọi REST API bằng `fetch` gốc kèm JWT Bearer Token |
| **Backend** (`backend/`) | Node.js (ESM), Express, Prisma ORM v6, Zod, `bcryptjs`, `jsonwebtoken` | REST API chuẩn hóa, phân quyền RBAC 3 vai trò, xử lý tài chính an toàn qua `prisma.$transaction()` |
| **Database** (`backend/prisma/dev.db`) | SQLite | Cơ sở dữ liệu cục bộ không cần cài đặt server DB rời |
| **Tài liệu** (`docs/api-spec.md`) | Markdown | Đặc tả chi tiết toàn bộ endpoints, payload, response và mã lỗi |

---

## Hướng dẫn cài đặt & chạy nhanh

### Yêu cầu
- Node.js `>= 18` (khuyến nghị LTS 20/22/24)

### Bước 1: Khởi chạy Backend (`http://localhost:4000`)

```bash
cd backend
npm install
cp .env.example .env
npx prisma db push
node prisma/seed.js
npm run dev
```

> Trên Windows PowerShell nếu bị chặn ExecutionPolicy với `npm`, dùng `npm.cmd` và `npx.cmd` (ví dụ `npm.cmd install`, `npx.cmd prisma db push`, `npm.cmd run dev`).

### Bước 2: Khởi chạy Frontend (`http://localhost:5173`)

Mở terminal thứ hai ở thư mục gốc:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Truy cập trình duyệt tại `http://localhost:5173`.

---

## Tài khoản Demo (đã seed sẵn)

| Vai trò | Email | Mật khẩu | Phạm vi sử dụng |
| --- | --- | --- | --- |
| **Admin** | `admin@tutoros.vn` | `123456` | Toàn quyền: Tổng quan, Lớp học, Lịch dạy, Học viên, Điểm danh, Bài tập & Nhận xét, Học phí & Công nợ, Giáo viên & Chấm công, Báo cáo doanh thu, Cài đặt |
| **Giáo viên** | `gv.minh@tutoros.vn` | `123456` | Xem Tổng quan, Lớp học, Lịch dạy, Học viên; thao tác Điểm danh, Giao/chấm Bài tập và Nhận xét (bị chặn truy cập Tài chính, Nhân sự, Báo cáo, Cài đặt) |
| **Phụ huynh** | `phuhuynh@tutoros.vn` | `123456` | Cổng Phụ huynh: theo dõi tiến độ, điểm danh, điểm bài tập và nộp học phí trực tuyến cho 2 con (`HV001` – Nguyễn Minh Quân & `HV008` – Nguyễn Bảo Ngọc) |
