# Đặc tả API Backend — TutorOS

Tài liệu đặc tả RESTful API cho hệ thống **TutorOS (Quản lý trung tâm dạy thêm)** — Đồ án Cơ sở 2.

- **Stack**: Node.js (JavaScript ESM) + Express + Prisma ORM (v6) + SQLite
- **Base URL (mặc định)**: `http://localhost:4000/api`
- **Xác thực**: JWT Bearer Token qua header `Authorization: Bearer <token>`
- **Định dạng dữ liệu**: `application/json` (UTF-8)

---

## 1. Hướng dẫn thiết lập môi trường, Migrate & Seed

### 1.1. Yêu cầu hệ thống
- Node.js `>= 18` (khuyến nghị LTS 20/22/24)
- **Không cần cài đặt PostgreSQL/MySQL server** — dự án sử dụng **SQLite** cục bộ (`backend/prisma/dev.db`) chạy trực tiếp qua Prisma.

### 1.2. Cấu hình biến môi trường
Sao chép file mẫu trong `backend/`:

```bash
cd backend
cp .env.example .env
```

Cập nhật các biến trong `backend/.env` (file `.env` đã được liệt kê trong `.gitignore`, **không commit**):

| Biến | Mô tả | Giá trị mẫu |
| --- | --- | --- |
| `DATABASE_URL` | Đường dẫn file SQLite (tương đối theo thư mục `prisma/`) | `file:./dev.db` |
| `JWT_SECRET` | Khóa bí mật ký JWT (nên là chuỗi hex ngẫu nhiên 64 ký tự) | `<random-64-hex-chars>` |
| `JWT_EXPIRES_IN` | Thời hạn token | `7d` |
| `PORT` | Cổng lắng nghe HTTP server | `4000` |
| `CORS_ORIGIN` | Danh sách origin frontend được phép (cách nhau bởi dấu phẩy) | `http://localhost:5173` |

### 1.3. Cài đặt, Migrate, Seed & Khởi chạy

```bash
cd backend

# 1. Cài dependencies
npm install

# 2. Kiểm tra schema và sinh Prisma Client
npx prisma validate
npx prisma generate

# 3. Khởi tạo database SQLite (chọn 1 trong 2 cách)
npx prisma migrate dev --name init
# Hoặc đồng bộ nhanh không tạo migration file:
# npx prisma db push

# 4. Nạp dữ liệu mẫu (idempotent - chạy lại nhiều lần không trùng)
npm run seed

# 5. Chạy server ở chế độ phát triển (auto-reload) hoặc production
npm run dev
# hoặc
npm start
```

---

## 2. Tài khoản Demo & Phân quyền (RBAC)

### 2.1. Ba tài khoản demo được tạo sẵn bởi `prisma/seed.js`

| Vai trò (`role`) | Email | Mật khẩu | User ID | Liên kết dữ liệu | Phạm vi truy cập |
| --- | --- | --- | --- | --- | --- |
| `admin` | `admin@tutoros.vn` | `123456` | `USR_ADMIN` | Toàn hệ thống | Toàn quyền quản trị trên tất cả phân hệ (trừ `/api/parent/*` dành riêng cho phụ huynh) |
| `teacher` | `gv.minh@tutoros.vn` | `123456` | `USR_GV01` | Giáo viên `GV01` (Thầy Minh) | `auth`, `search`, `dashboard`, `classes` (GET), `schedules` (GET), `students` (GET), `attendance`, `assignments`, `feedbacks` |
| `parent` | `phuhuynh@tutoros.vn` | `123456` | `PH001` | Học viên `HV001` (Nguyễn Minh Quân) & `HV008` (Nguyễn Bảo Ngọc) | Chỉ `/api/auth/*` và `/api/parent/*` (chỉ được xem & thanh toán cho con có `student.parentId === req.user.id`) |

### 2.2. Ma trận phân quyền theo nhóm API

| Nhóm Endpoint | `admin` | `teacher` | `parent` | Ghi chú |
| --- | :---: | :---: | :---: | --- |
| `GET /api/health` | Công khai | Công khai | Công khai | Kiểm tra trạng thái server |
| `/api/auth/*` | Có | Có | Có | `POST /login` công khai |
| `/api/search` | Có | Có | Không (`403`) | Tìm kiếm lớp & học viên |
| `/api/dashboard` | Có | Có | Không (`403`) | Tổng quan trung tâm |
| `/api/classes` | GET/POST/PATCH/DELETE | Chỉ GET | Không (`403`) | Tạo/sửa/xóa lớp chỉ `admin` |
| `/api/schedules` | GET/POST/PATCH/DELETE | Chỉ GET | Không (`403`) | Tạo/sửa/xóa lịch chỉ `admin` |
| `/api/students` | GET/POST/PATCH/DELETE | Chỉ GET | Không (`403`) | Tạo/sửa/xóa HV chỉ `admin` |
| `/api/attendance` | Có | Có | Không (`403`) | Điểm danh hàng loạt |
| `/api/assignments` | Có | Có | Không (`403`) | Giao bài & chấm bài nộp |
| `/api/feedbacks` | Có | Có | Không (`403`) | Nhận xét giáo viên |
| `/api/tuition/*` | Có | Không (`403`) | Không (`403`) | Tài chính & sổ cái |
| `/api/teachers/*` | Có | Không (`403`) | Không (`403`) | Quản lý GV & chấm công |
| `/api/reports/*` | Có | Không (`403`) | Không (`403`) | Báo cáo doanh thu |
| `/api/settings` | Có | Không (`403`) | Không (`403`) | Cấu hình trung tâm |
| `/api/parent/*` | Không (`403`) | Không (`403`) | Có | Kiểm tra sở hữu `student.parentId === req.user.id` |

---

## 3. Định dạng lỗi & Mã trạng thái HTTP

Mọi lỗi đều được xử lý tập trung qua `errorHandler` và trả JSON nhất quán:

```json
{
  "error": "MA_LOI",
  "message": "Mô tả lỗi bằng tiếng Việt",
  "details": []
}
```

| HTTP Code | Ý nghĩa chính | Ví dụ trường hợp |
| --- | --- | --- |
| `400` | Dữ liệu đầu vào không hợp lệ | Validate Zod thất bại, định dạng ngày sai, thiếu `paidRemainderConfirmed` khi chốt nợ âm |
| `401` | Chưa xác thực | Thiếu header `Authorization: Bearer ...`, token hết hạn hoặc sai chữ ký, sai email/mật khẩu |
| `403` | Không có quyền truy cập | `teacher` gọi `/api/tuition/*`, `parent` gọi `/api/students`, hoặc `parent` thanh toán cho học viên không phải con mình |
| `404` | Không tìm thấy tài nguyên | `studentId`, `classId`, `teacherId`, `assignmentId` không tồn tại |
| `409` | Xung đột nghiệp vụ / trùng dữ liệu | Hoàn phí hoặc bảo lưu lần 2 (`remainingSettled === true` hoặc `status !== 'active'`), GV đã check-in hôm nay, trùng email (`P2002`), xóa lớp còn học viên |

---

## 4. Chi tiết Endpoints

### 4.1. Health Check

#### `GET /api/health`
- **Role**: Công khai
- **Response `200 OK`**:
```json
{
  "status": "ok"
}
```

---

### 4.2. Xác thực (`/api/auth`)

#### `POST /api/auth/login`
- **Role**: Công khai
- **Body**:
```json
{
  "email": "admin@tutoros.vn",
  "password": "123456"
}
```
- **Response `200 OK`**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "USR_ADMIN",
    "email": "admin@tutoros.vn",
    "name": "Quản trị viên",
    "role": "admin",
    "teacherId": null
  }
}
```
- **Mã lỗi**: `400` (email/password sai định dạng), `401` (sai thông tin đăng nhập).

#### `GET /api/auth/me`
- **Role**: `admin`, `teacher`, `parent`
- **Response `200 OK`**:
```json
{
  "user": {
    "id": "PH001",
    "email": "phuhuynh@tutoros.vn",
    "name": "Nguyễn Văn Hùng",
    "role": "parent",
    "teacherId": null,
    "parentId": "PH001",
    "children": [
      { "id": "HV001", "name": "Nguyễn Minh Quân", "classId": "L01" },
      { "id": "HV008", "name": "Nguyễn Bảo Ngọc", "classId": "L02" }
    ]
  }
}
```
- **Mã lỗi**: `401`.

#### `POST /api/auth/change-password`
- **Role**: `admin`, `teacher`, `parent`
- **Body**:
```json
{
  "currentPassword": "123456",
  "newPassword": "newpassword2026"
}
```
- **Response `200 OK`**: `{ "message": "Đổi mật khẩu thành công" }`
- **Mã lỗi**: `400`, `401`.

#### `POST /api/auth/logout`
- **Role**: `admin`, `teacher`, `parent`
- **Response `200 OK`**: `{ "message": "Đăng xuất thành công" }`

---

### 4.3. Tìm kiếm nhanh (`/api/search`)

#### `GET /api/search?q=toan`
- **Role**: `admin`, `teacher`
- **Query**: `q` (từ khóa tìm mã/tên lớp, môn học, giáo viên, mã/tên/SĐT học viên)
- **Response `200 OK`**:
```json
{
  "query": "toan",
  "classes": [
    {
      "key": "class-L01",
      "id": "L01",
      "title": "Toán 12 - Luyện đề",
      "subtitle": "L01 • Thầy Minh • P.201",
      "targetMenu": "classes",
      "navParams": { "classId": "L01" },
      "type": "class"
    }
  ],
  "students": [],
  "results": [
    {
      "key": "class-L01",
      "id": "L01",
      "title": "Toán 12 - Luyện đề",
      "subtitle": "L01 • Thầy Minh • P.201",
      "targetMenu": "classes",
      "navParams": { "classId": "L01" },
      "type": "class"
    }
  ]
}
```
- **Mã lỗi**: `401`, `403`.

---

### 4.4. Tổng quan (`/api/dashboard`)

#### `GET /api/dashboard`
- **Role**: `admin`, `teacher`
- **Mô tả**: Tổng hợp KPI, biểu đồ doanh thu 6 tháng, phân bổ chuyên cần, học viên sắp hết buổi (`<= 3` buổi), công việc cần xử lý, lịch dạy trong ngày và hoạt động gần đây trực tiếp từ DB.
- **Response `200 OK`**:
```json
{
  "stats": [
    { "id": 1, "label": "Tổng học viên", "value": "7", "change": "7 đang học", "isPositive": true, "note": "7 lớp trong hệ thống", "icon": "users" }
  ],
  "revenueData": [
    { "month": "T7", "collected": 32.0, "debt": 0 },
    { "month": "T12", "collected": 45.2, "debt": 2.3 }
  ],
  "attendanceBreakdown": [
    { "name": "Đúng giờ", "value": 12, "color": "#0F4C5C" },
    { "name": "Đi muộn", "value": 2, "color": "#F59E0B" },
    { "name": "Có phép", "value": 2, "color": "#64748B" },
    { "name": "Không phép", "value": 1, "color": "#EF4444" }
  ],
  "expiringStudents": [
    { "id": "HV005", "name": "Võ Thảo Vy", "classId": "L04", "className": "Vật lý 11 - Nâng cao", "remaining": 0, "parentPhone": "0908 777 555" }
  ],
  "pendingTasks": [],
  "todayClasses": [],
  "recentActivities": []
}
```
- **Mã lỗi**: `401`, `403`.

---

### 4.5. Lớp học (`/api/classes`)

#### `GET /api/classes`
- **Role**: `admin`, `teacher`
- **Query**: `search`, `status` (`all|active|upcoming|completed`), `teacherId`, `subject`
- **Response `200 OK`**:
```json
{
  "summary": { "total": 7, "active": 5, "upcoming": 1, "completed": 1, "fillRate": 6 },
  "data": [
    {
      "id": "L01",
      "name": "Toán 12 - Luyện đề",
      "subject": "Toán học",
      "teacherId": "GV01",
      "teacher": "Thầy Minh",
      "teacherFullName": "Nguyễn Minh",
      "room": "P.201",
      "schedule": "T2, T4, T6 • 17:30 - 19:00",
      "students": 2,
      "maxStudents": 20,
      "completedSessions": 18,
      "totalSessions": 24,
      "tuitionFee": 2400000,
      "startDate": "15/09/2026",
      "startDateIso": "2026-09-15",
      "status": "active",
      "description": "Ôn tập trọng tâm và luyện giải đề thi tốt nghiệp THPT Quốc gia môn Toán."
    }
  ]
}
```

#### `GET /api/classes/:id`
- **Role**: `admin`, `teacher`
- **Response `200 OK`**: Thông tin lớp kèm `teacherInfo`, `studentList`, `scheduleSlots`.
- **Mã lỗi**: `401`, `403`, `404`.

#### `POST /api/classes`
- **Role**: `admin`
- **Body**:
```json
{
  "name": "Hóa học 12 - Luyện đề",
  "subject": "Hóa học",
  "teacherId": "GV04",
  "room": "P.204",
  "schedule": "T3, T5 • 17:30 - 19:00",
  "maxStudents": 18,
  "totalSessions": 24,
  "tuitionFee": 2200000,
  "startDate": "2027-01-10",
  "status": "upcoming",
  "description": "Tổng ôn vô cơ và hữu cơ lớp 12."
}
```
- **Response `201 Created`**: Object lớp học mới với mã tự tăng `L08`.
- **Mã lỗi**: `400`, `401`, `403`, `404` (không thấy `teacherId`).

#### `PATCH /api/classes/:id`
- **Role**: `admin`
- **Body**: Cập nhật từng phần các trường của lớp học.
- **Response `200 OK`**: Object lớp sau cập nhật.
- **Mã lỗi**: `400`, `401`, `403`, `404`.

#### `DELETE /api/classes/:id`
- **Role**: `admin`
- **Response `200 OK`**: `{ "message": "Đã xóa lớp học L08", "id": "L08" }`
- **Mã lỗi**: `401`, `403`, `404`, `409` (lớp đang có học viên ghi danh).

---

### 4.6. Lịch dạy & Thời khóa biểu (`/api/schedules`)

#### `GET /api/schedules`
- **Role**: `admin`, `teacher`
- **Query**: `teacherId`, `teacher`, `day` (`T2..CN`), `shift` (`morning|afternoon|evening`), `classId`
- **Response `200 OK`**:
```json
{
  "summary": { "totalSessions": 12, "activeRooms": 6 },
  "data": [
    {
      "id": "SK01",
      "day": "T2",
      "shift": "evening",
      "time": "17:30 - 19:00",
      "classId": "L01",
      "className": "Toán 12 - Luyện đề",
      "teacherId": "GV01",
      "teacher": "Thầy Minh",
      "room": "P.201",
      "students": 2,
      "maxStudents": 20,
      "status": "ongoing"
    }
  ]
}
```

#### `POST /api/schedules`
- **Role**: `admin`
- **Body**:
```json
{
  "classId": "L01",
  "teacherId": "GV01",
  "day": "T7",
  "shift": "afternoon",
  "time": "15:00 - 16:30",
  "room": "P.201",
  "status": "upcoming"
}
```
- **Response `201 Created`**: Object slot lịch mới với ID tự tăng `SK13`.
- **Mã lỗi**: `400`, `401`, `403`, `404`.

#### `PATCH /api/schedules/:id` & `DELETE /api/schedules/:id`
- **Role**: `admin`
- **Mã lỗi**: `400`, `401`, `403`, `404`.

---

### 4.7. Học viên (`/api/students`)

#### `GET /api/students`
- **Role**: `admin`, `teacher`
- **Query**: `search`, `classId`, `tuitionStatus` (`paid|pending|overdue`), `status` (`active|withdrawn|reserved`)
- **Response `200 OK`**:
```json
{
  "summary": { "total": 7, "paid": 4, "expiring": 3, "overdue": 2 },
  "data": [
    {
      "id": "HV001",
      "name": "Nguyễn Minh Quân",
      "classId": "L01",
      "className": "Toán 12 - Luyện đề",
      "parentId": "PH001",
      "dob": "14/03/2009",
      "phone": "0905 123 456",
      "email": "quan.nguyen@gmail.com",
      "parentName": "Nguyễn Văn Hùng",
      "parentPhone": "0905 888 123",
      "address": "Thanh Khê, Đà Nẵng",
      "completedSessions": 22,
      "remainingSessions": 2,
      "totalSessions": 24,
      "feePerCycle": 2400000,
      "tuitionStatus": "pending",
      "tuitionPaid": 1800000,
      "tuitionDebt": 600000,
      "balance": -600000,
      "status": "active",
      "joinDate": "12/09/2026",
      "avgScore": 8.5,
      "attendanceRate": 92
    }
  ]
}
```

#### `GET /api/students/:id`
- **Role**: `admin`, `teacher`
- **Response `200 OK`**: Hồ sơ học viên đầy đủ kèm `attendanceStats`, `notes`, `sessionLogs`, `homeworkLogs`, `recentTransactions`.
- **Mã lỗi**: `401`, `403`, `404`.

#### `POST /api/students`
- **Role**: `admin`
- **Mô tả**: Tạo học viên mới (mã tự tăng `HV009`), tự khởi tạo `balance = -feePerCycle` và ghi dòng `cycle_charge` trong `LedgerTransaction` qua `$transaction()`.
- **Body**:
```json
{
  "name": "Ngô Gia Khánh",
  "classId": "L01",
  "phone": "0905 444 555",
  "parentName": "Ngô Văn Bình",
  "parentPhone": "0905 444 666",
  "address": "Hải Châu, Đà Nẵng",
  "totalSessions": 24
}
```
- **Response `201 Created`**: Object học viên mới.
- **Mã lỗi**: `400`, `401`, `403`, `404`.

#### `PATCH /api/students/:id` & `DELETE /api/students/:id`
- **Role**: `admin`
- **Lưu ý**: `PATCH /api/students/:id` **không** cho phép chỉnh sửa trực tiếp `balance`. Mọi biến động số dư bắt buộc đi qua `/api/tuition/*` hoặc `/api/parent/children/:studentId/pay`.
- **Mã lỗi**: `400`, `401`, `403`, `404`.

---

### 4.8. Điểm danh (`/api/attendance`)

#### `GET /api/attendance?classId=L01&date=2026-12-18`
- **Role**: `admin`, `teacher`
- **Query**: `classId` (bắt buộc), `date` (`YYYY-MM-DD`, mặc định hôm nay), `search` (tùy chọn)
- **Response `200 OK`**:
```json
{
  "classId": "L01",
  "className": "Toán 12 - Luyện đề",
  "teacher": "Thầy Minh",
  "date": "2026-12-18",
  "summary": { "present": 2, "late": 0, "excused": 0, "absent": 0 },
  "records": [
    {
      "studentId": "HV001",
      "studentName": "Nguyễn Minh Quân",
      "remainingSessions": 2,
      "totalSessions": 24,
      "status": "present",
      "note": "",
      "topic": "",
      "recorded": false
    }
  ]
}
```
- **Mã lỗi**: `400`, `401`, `403`, `404`.

#### `PUT /api/attendance/bulk`
- **Role**: `admin`, `teacher`
- **Mô tả**: Upsert hàng loạt điểm danh theo unique key `(classId, studentId, sessionDate)` trong `$transaction()` và tự động tính lại `attendanceRate` của từng học viên.
- **Body**:
```json
{
  "classId": "L01",
  "date": "2026-12-18",
  "topic": "Luyện đề THPT Quốc gia số 05",
  "records": [
    { "studentId": "HV001", "status": "present", "note": "Làm tốt phần tích phân" },
    { "studentId": "HV006", "status": "late", "note": "Muộn 5 phút" }
  ]
}
```
- **Response `200 OK`**:
```json
{
  "message": "Đã lưu điểm danh lớp Toán 12 - Luyện đề (L01) ngày 2026-12-18",
  "classId": "L01",
  "date": "2026-12-18",
  "savedCount": 2,
  "summary": { "present": 1, "late": 1, "excused": 0, "absent": 0 },
  "records": [
    { "id": "cm...", "studentId": "HV001", "status": "present", "note": "Làm tốt phần tích phân", "topic": "Luyện đề THPT Quốc gia số 05" }
  ]
}
```
- **Mã lỗi**: `400` (sai định dạng ngày hoặc HV không thuộc lớp), `401`, `403`, `404`.

---

### 4.9. Bài tập & Chấm bài (`/api/assignments`)

#### `GET /api/assignments`
- **Role**: `admin`, `teacher`
- **Query**: `classId`, `status` (`open|grading|closed`)
- **Response `200 OK`**: `{ "data": [ { "id": "BT01", "title": "...", "classId": "L01", "submitted": 2, "total": 2, "status": "grading", "submissions": [...] } ] }`

#### `GET /api/assignments/:id`
- **Role**: `admin`, `teacher`
- **Mã lỗi**: `401`, `403`, `404`.

#### `POST /api/assignments`
- **Role**: `admin`, `teacher`
- **Body**:
```json
{
  "title": "Đề luyện tập Hình học Oxyz số 01",
  "classId": "L01",
  "dueDate": "2026-12-26",
  "description": "Hoàn thành 25 câu trắc nghiệm Oxyz."
}
```
- **Response `201 Created`**: Bài tập mới với ID tự tăng `BT08`.

#### `PATCH /api/assignments/:id`
- **Role**: `admin`, `teacher`
- **Body**: `{ "status": "grading" }` (hoặc cập nhật `title`, `dueDate`, `description`).

#### `PUT /api/assignments/:id/submissions/:studentId`
- **Role**: `admin`, `teacher`
- **Mô tả**: Ghi nhận/chấm điểm bài nộp của học viên theo unique key `(assignmentId, studentId)` và tự cập nhật lại `avgScore` của học viên.
- **Body**:
```json
{
  "status": "graded",
  "score": 9.0,
  "comment": "Trình bày rõ ràng, đúng đáp số."
}
```
- **Response `200 OK`**: Object `Submission` vừa lưu.
- **Mã lỗi**: `400`, `401`, `403`, `404`.

#### `DELETE /api/assignments/:id`
- **Role**: `admin`, `teacher`

---

### 4.10. Nhận xét giáo viên (`/api/feedbacks`)

#### `GET /api/feedbacks`
- **Role**: `admin`, `teacher`
- **Query**: `classId`, `studentId`, `tagType` (`positive|warning`)

#### `POST /api/feedbacks`
- **Role**: `admin`, `teacher`
- **Body**:
```json
{
  "studentId": "HV001",
  "classId": "L01",
  "tag": "Tích cực",
  "content": "Tốc độ giải đề cải thiện rõ rệt trong tuần này."
}
```
- **Response `201 Created`**: Object nhận xét mới với mã tự tăng `NX06`.

#### `DELETE /api/feedbacks/:id`
- **Role**: `admin`, `teacher`

---

### 4.11. Học phí & Sổ cái (`/api/tuition`) — Chỉ `admin`

> **Nguyên tắc tài chính bắt buộc**: Mọi thao tác thay đổi `student.balance` đều chạy trong `prisma.$transaction()` và ghi nhận `LedgerTransaction` bất biến.

#### `GET /api/tuition/accounts`
- **Role**: `admin`
- **Query**: `search`, `status` (`active|withdrawn|reserved`), `classId`
- **Response `200 OK`**:
```json
{
  "summary": {
    "totalActiveDebt": 2300000,
    "totalInactiveDebt": 0,
    "totalDebt": 2300000,
    "totalCredit": 900000
  },
  "bankConfig": {
    "bankName": "Vietcombank",
    "accountNumber": "0041000123456",
    "accountHolder": "TUTOROS ACADEMY"
  },
  "accounts": [
    {
      "id": "HV001",
      "name": "Nguyễn Minh Quân",
      "classId": "L01",
      "className": "Toán 12 - Luyện đề",
      "completedSessions": 22,
      "remainingSessions": 2,
      "totalSessions": 24,
      "feePerCycle": 2400000,
      "balance": -600000,
      "tuitionStatus": "pending",
      "tuitionDebt": 600000,
      "status": "active",
      "remainingSettled": false,
      "settledRemainingSessions": 0
    }
  ]
}
```

#### `GET /api/tuition/transactions`
- **Role**: `admin`
- **Query**: `studentId`, `classId`, `type`, `direction` (`in|out|adjustment`), `limit` (mặc định `50`, tối đa `200`)
- **Response `200 OK`**: Danh sách `LedgerTransaction` mới nhất.

#### `POST /api/tuition/payments`
- **Role**: `admin`
- **Quy tắc nghiệp vụ**:
  - `chargeAmount = mode === 'cycle' ? student.feePerCycle : 0`
  - `nextBalance = student.balance - chargeAmount + amountPaid`
  - Nếu `mode === 'cycle'`: ghi thêm dòng `cycle_charge` (`direction: 'adjustment'`) và dòng `tuition_payment` (`direction: 'in'`, `amount: amountPaid`, `balanceAfter: nextBalance`).
  - Tự cập nhật `tuitionStatus`: `>= 0` → `'paid'`; `< 0` → `'overdue'` hoặc `'pending'`.
- **Body**:
```json
{
  "studentId": "HV001",
  "mode": "cycle",
  "amountPaid": 3000000,
  "method": "Chuyển khoản",
  "note": "Đóng khóa mới + thanh toán nợ kỳ trước"
}
```
- **Response `201 Created`**:
```json
{
  "student": {
    "id": "HV001",
    "name": "Nguyễn Minh Quân",
    "balance": 0,
    "tuitionStatus": "paid"
  },
  "chargeAmount": 2400000,
  "amountPaid": 3000000,
  "balanceBefore": -600000,
  "balanceAfter": 0,
  "transactions": [
    { "id": "GD81", "type": "cycle_charge", "direction": "adjustment", "amount": 2400000, "balanceAfter": -3000000 },
    { "id": "GD82", "type": "tuition_payment", "direction": "in", "amount": 3000000, "balanceAfter": 0 }
  ]
}
```
- **Mã lỗi**: `400`, `401`, `403`, `404`.

#### `POST /api/tuition/refund`
- **Role**: `admin`
- **Quy tắc nghiệp vụ**:
  - Trả ngay `409 Conflict` nếu `student.status !== 'active'` hoặc `student.remainingSettled === true` (chống hoàn phí 2 lần).
  - Công thức chống sai số làm tròn:
    - `remainingSessions = Math.max(student.totalSessions - student.completedSessions, 0)`
    - `unusedFee = Math.round((student.feePerCycle * remainingSessions) / student.totalSessions)`
    - `finalRefundAmount = student.balance + unusedFee`
  - Nếu `action === 'refund'`:
    - `finalRefundAmount >= 0`: đặt `balance = 0`, `status = 'withdrawn'`, `remainingSettled = true`, ghi `LedgerTransaction` `type: 'refund'`, `direction: 'out'`, `amount: finalRefundAmount`.
    - `finalRefundAmount < 0`: bắt buộc truyền `paidRemainderConfirmed` (`boolean`):
      - `true`: ghi nhận `tuition_payment` (`direction: 'in'`, `amount: Math.abs(finalRefundAmount)`), đặt `balance = 0`, `status = 'withdrawn'`, `remainingSettled = true`.
      - `false`: **giữ nguyên `balance = finalRefundAmount`** (không tự xóa nợ), đặt `status = 'withdrawn'`, `remainingSettled = true`, ghi `LedgerTransaction` `type: 'adjustment'` để audit.
  - Nếu `action === 'reserve'`:
    - Đặt `balance = finalRefundAmount`, `status = 'reserved'`, `remainingSettled = true`, ghi `LedgerTransaction` `type: 'reserve'`, `direction: 'adjustment'`.
- **Body**:
```json
{
  "studentId": "HV001",
  "action": "refund",
  "paidRemainderConfirmed": false,
  "note": "Học viên chuyển trường, giữ nợ tồn để đối chiếu"
}
```
- **Response `200 OK`**:
```json
{
  "student": {
    "id": "HV001",
    "balance": -400000,
    "status": "withdrawn",
    "remainingSettled": true,
    "settledRemainingSessions": 2
  },
  "calculation": {
    "remainingSessions": 2,
    "unusedFee": 200000,
    "previousBalance": -600000,
    "finalRefundAmount": -400000
  },
  "transaction": {
    "id": "GD83",
    "type": "adjustment",
    "direction": "adjustment",
    "amount": 400000,
    "balanceAfter": -400000
  }
}
```
- **Mã lỗi**: `400` (thiếu `paidRemainderConfirmed` khi `finalRefundAmount < 0`), `401`, `403`, `404`, `409` (đã tất toán / không còn `active`).

#### `POST /api/tuition/class-cancel-credit`
- **Role**: `admin`
- **Quy tắc nghiệp vụ**:
  - Chỉ áp dụng cho học viên thuộc `classId` có `status === 'active'`.
  - Tính riêng cho từng học viên trong `$transaction()`: `credit = Math.round((s.feePerCycle * sessionsCount) / s.totalSessions)`.
  - Cộng `credit` vào `s.balance` và ghi `LedgerTransaction` (`type: 'class_cancel_credit'`, `direction: 'adjustment'`, `amount: credit`, lưu `reason`).
- **Body**:
```json
{
  "classId": "L02",
  "sessionsCount": 1,
  "reason": "Bão số 5 trung tâm cho nghỉ toàn bộ ca tối"
}
```
- **Response `200 OK`**:
```json
{
  "classId": "L02",
  "className": "Tiếng Anh giao tiếp B1",
  "sessionsCount": 1,
  "reason": "Bão số 5 trung tâm cho nghỉ toàn bộ ca tối",
  "affectedCount": 3,
  "totalCredited": 300000,
  "accounts": [],
  "transactions": []
}
```
- **Mã lỗi**: `400`, `401`, `403`, `404`.

---

### 4.12. Giáo viên & Chấm công (`/api/teachers`) — Chỉ `admin`

#### `GET /api/teachers`
- **Role**: `admin`
- **Query**: `search`, `status` (`teaching|checked_in|pending|off`)
- **Response `200 OK`**: Trả về `totalCompletionRate`, `attendanceChart`, `data` (có sẵn `estimatedSalary = sessionsDone * ratePerSession`).

#### `GET /api/teachers/:id`
- **Role**: `admin`
- **Response `200 OK`**: Thông tin giáo viên, danh sách lớp phụ trách và lịch sử 30 lần check-in gần nhất.

#### `POST /api/teachers`
- **Role**: `admin`
- **Body**:
```json
{
  "name": "Đỗ Thị Hương",
  "shortName": "Cô Hương",
  "role": "Giáo viên Hóa học",
  "subjects": ["Hóa 11", "Hóa 12"],
  "phone": "0905 999 888",
  "email": "huong.do@tutoros.vn",
  "ratePerSession": 360000
}
```
- **Response `201 Created`**: Giáo viên mới với ID tự tăng `GV05`.
- **Mã lỗi**: `400`, `401`, `403`, `409` (trùng email).

#### `PATCH /api/teachers/:id`
- **Role**: `admin`

#### `POST /api/teachers/:id/checkin`
- **Role**: `admin`
- **Mô tả**: Ghi nhận `TeacherCheckin` (unique theo `(teacherId, checkinDate)`), cập nhật trạng thái và tăng `sessionsDone` lên 1 trong `$transaction()`.
- **Body** (các trường đều tùy chọn):
```json
{
  "date": "2026-12-18",
  "checkinTime": "19:25",
  "status": "checked_in",
  "note": "Vào ca đúng giờ"
}
```
- **Response `201 Created`**: `{ "teacher": {...}, "checkin": {...} }`
- **Mã lỗi**: `400`, `401`, `403`, `404`, `409` (giáo viên đã check-in ngày này).

---

### 4.13. Báo cáo doanh thu (`/api/reports`) — Chỉ `admin`

#### `GET /api/reports?period=6m`
- **Role**: `admin`
- **Query**:
  - `period`: `3m` (3 tháng cuối) | `6m` (6 tháng cuối, mặc định) | `1y` (12 tháng)
  - `ledgerType`: `all` | `in` | `out` (lọc bảng sổ cái gần đây)
- **Mô tả**: Tổng hợp hoàn toàn từ `LedgerTransaction`, `Class`, `Student` trong cơ sở dữ liệu SQLite (không hardcode).
- **Response `200 OK`**:
```json
{
  "period": "6m",
  "summary": {
    "totalRevenue": 238.2,
    "totalExpense": 101.1,
    "totalProfit": 137.1,
    "totalRevenueVnd": 238200000,
    "totalExpenseVnd": 101100000,
    "totalProfitVnd": 137100000,
    "profitMargin": 57.6,
    "profitGrowth": 60.0
  },
  "monthlyTrend": [
    { "key": "2026-07", "month": "T7", "year": 2026, "revenue": 32.0, "expense": 14.5, "profit": 17.5, "revenueVnd": 32000000, "expenseVnd": 14500000, "profitVnd": 17500000 }
  ],
  "bySubject": [
    { "subject": "Toán học", "amount": 97.2, "amountVnd": 97200000, "percent": 41, "color": "#0F4C5C" }
  ],
  "byClass": [
    { "classId": "L01", "name": "Toán 12 - Luyện đề", "subject": "Toán học", "collected": 97.2, "collectedVnd": 97200000, "debt": 0.6, "debtVnd": 600000 }
  ],
  "ledger": [
    { "id": "GD01", "date": "18/12/2026", "txDate": "2026-12-18", "title": "Thu học phí Đặng Quốc Bảo", "category": "Học phí", "type": "in", "txType": "tuition_payment", "amount": 2400000 }
  ]
}
```
- **Mã lỗi**: `400` (tham số `period` không hợp lệ), `401`, `403`.

#### `POST /api/reports/ledger`
- **Role**: `admin`
- **Mô tả**: Ghi nhận khoản chi vận hành / chi lương GV hoặc khoản thu khác trực tiếp vào `LedgerTransaction`.
- **Body**:
```json
{
  "type": "expense",
  "direction": "out",
  "category": "Vận hành",
  "title": "Thanh toán tiền điện tháng 12",
  "amount": 1500000,
  "method": "Chuyển khoản"
}
```
- **Response `201 Created`**: Bản ghi giao dịch sổ cái vừa tạo.

---

### 4.14. Cài đặt trung tâm (`/api/settings`) — Chỉ `admin`

#### `GET /api/settings`
- **Role**: `admin`
- **Response `200 OK`**:
```json
{
  "centerInfo": {
    "name": "TutorOS Academy Đà Nẵng",
    "hotline": "0905 123 456",
    "email": "lienhe@tutoros.vn",
    "address": "123 Nguyễn Văn Linh, Thanh Khê, Đà Nẵng",
    "website": "https://tutoros.vn"
  },
  "scheduleConfig": {
    "morningStart": "07:30",
    "morningEnd": "11:30",
    "afternoonStart": "13:30",
    "afternoonEnd": "17:00",
    "eveningStart": "17:30",
    "eveningEnd": "21:00",
    "defaultDuration": 90
  },
  "tuitionConfig": {
    "bankName": "Vietcombank",
    "accountNumber": "0041000123456",
    "accountHolder": "TUTOROS ACADEMY",
    "reminderDays": 3,
    "autoReceipt": true
  },
  "notifications": {
    "lowSessions": true,
    "overdueTuition": true,
    "attendanceReport": false,
    "teacherCheckin": true
  }
}
```

#### `PUT /api/settings`
- **Role**: `admin`
- **Body**: Gửi một hoặc nhiều nhóm (`centerInfo`, `scheduleConfig`, `tuitionConfig`, `notifications`) cần cập nhật.
- **Response `200 OK`**: Cấu hình đầy đủ sau cập nhật.
- **Mã lỗi**: `400`, `401`, `403`.

---

### 4.15. Cổng phụ huynh (`/api/parent`) — Chỉ `parent`

#### `GET /api/parent/children`
- **Role**: `parent`
- **Mô tả**: Lấy danh sách tất cả con được liên kết với tài khoản phụ huynh hiện tại (`student.parentId === req.user.id`), kèm tiến độ, chuyên cần, điểm số, nhật ký buổi học, bài tập, nhận xét và thông tin tài khoản chuyển khoản trung tâm.
- **Response `200 OK`**:
```json
{
  "parent": { "id": "PH001", "name": "Nguyễn Văn Hùng", "email": "phuhuynh@tutoros.vn" },
  "bankConfig": { "bankName": "Vietcombank", "accountNumber": "0041000123456", "accountHolder": "TUTOROS ACADEMY" },
  "children": [
    {
      "id": "HV001",
      "name": "Nguyễn Minh Quân",
      "classId": "L01",
      "className": "Toán 12 - Luyện đề",
      "teacherName": "Thầy Minh",
      "completedSessions": 22,
      "totalSessions": 24,
      "classSession": "Buổi 22/24",
      "progressPercent": 92,
      "attendanceRate": 92,
      "avgScore": 8.5,
      "feePerCycle": 2400000,
      "balance": -600000,
      "tuitionStatus": "pending",
      "status": "active",
      "sessionLogs": [],
      "homeworkLogs": [],
      "feedbacks": []
    }
  ]
}
```

#### `GET /api/parent/children/:studentId`
- **Role**: `parent`
- **Kiểm tra quyền sở hữu**: Bắt buộc `student.parentId === req.user.id`, sai trả `403 Forbidden`.
- **Mã lỗi**: `401`, `403`, `404`.

#### `POST /api/parent/children/:studentId/pay`
- **Role**: `parent`
- **Kiểm tra quyền sở hữu**: Bắt buộc `student.parentId === req.user.id`, sai trả `403 Forbidden`. Dùng chung logic `$transaction()` và `LedgerTransaction` từ `tuitionService.recordPayment`.
- **Body**:
```json
{
  "mode": "topup",
  "amountPaid": 600000,
  "method": "VietQR / Chuyển khoản",
  "note": "Phụ huynh thanh toán hết công nợ học kỳ"
}
```
- **Response `201 Created`**:
```json
{
  "student": {
    "id": "HV001",
    "name": "Nguyễn Minh Quân",
    "balance": 0,
    "tuitionStatus": "paid"
  },
  "chargeAmount": 0,
  "amountPaid": 600000,
  "balanceBefore": -600000,
  "balanceAfter": 0,
  "transactions": [
    {
      "id": "GD81",
      "type": "tuition_payment",
      "direction": "in",
      "amount": 600000,
      "balanceAfter": 0
    }
  ]
}
```
- **Mã lỗi**: `400`, `401`, `403` (không phải con của phụ huynh), `404`.
