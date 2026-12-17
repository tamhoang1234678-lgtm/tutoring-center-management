import { useState } from 'react';
import {
    Building2,
    Clock,
    Bell,
    ShieldCheck,
    Save,
    CheckCircle2,
    CreditCard,
} from 'lucide-react';

const tabs = [
    { key: 'center', label: 'Thông tin trung tâm', icon: Building2 },
    { key: 'schedule', label: 'Cấu hình ca học', icon: Clock },
    { key: 'tuition', label: 'Học phí & Thanh toán', icon: CreditCard },
    { key: 'notifications', label: 'Thông báo tự động', icon: Bell },
    { key: 'security', label: 'Tài khoản & Phân quyền', icon: ShieldCheck },
];

export default function Settings({ user }) {
    const [activeTab, setActiveTab] = useState('center');
    const [savedNotice, setSavedNotice] = useState(false);

    const [centerInfo, setCenterInfo] = useState({
        name: 'TutorOS Academy Đà Nẵng',
        hotline: '0905 123 456',
        email: 'lienhe@tutoros.vn',
        address: '123 Nguyễn Văn Linh, Thanh Khê, Đà Nẵng',
        website: 'https://tutoros.vn',
    });

    const [scheduleConfig, setScheduleConfig] = useState({
        morningStart: '07:30',
        morningEnd: '11:30',
        afternoonStart: '13:30',
        afternoonEnd: '17:00',
        eveningStart: '17:30',
        eveningEnd: '21:00',
        defaultDuration: 90,
    });

    const [tuitionConfig, setTuitionConfig] = useState({
        bankName: 'Vietcombank',
        accountNumber: '0041000123456',
        accountHolder: 'TUTOROS ACADEMY',
        reminderDays: 3,
        autoReceipt: true,
    });

    const [notifications, setNotifications] = useState({
        lowSessions: true,
        overdueTuition: true,
        attendanceReport: false,
        teacherCheckin: true,
    });

    const handleSave = (e) => {
        e.preventDefault();
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3000);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
                        Cài đặt trung tâm
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Quản lý thông tin vận hành, khung giờ học, tài khoản ngân hàng và thông báo tự động
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex items-center justify-center gap-2 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xs transition cursor-pointer"
                >
                    <Save size={16} />
                    Lưu thay đổi
                </button>
            </div>

            {savedNotice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    Đã lưu cấu hình trung tâm thành công.
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-3 bg-white rounded-xl border border-[#DCE8E5] p-2 space-y-1">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer text-left ${
                                    isActive
                                        ? 'bg-[#0F4C5C] text-white font-semibold'
                                        : 'text-slate-600 hover:bg-[#ECF3F1] hover:text-[#0F172A]'
                                }`}
                            >
                                <Icon size={16} className={isActive ? 'text-[#FCD34D]' : 'text-slate-400'} />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                <form
                    onSubmit={handleSave}
                    className="lg:col-span-9 bg-white rounded-xl border border-[#DCE8E5] p-6 space-y-6"
                >
                    {activeTab === 'center' && (
                        <div className="space-y-5">
                            <div>
                                <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                                    Thông tin trung tâm
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Hiển thị trên biên lai học phí, báo cáo và cổng thông tin phụ huynh
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Tên trung tâm
                                    </label>
                                    <input
                                        type="text"
                                        value={centerInfo.name}
                                        onChange={(e) => setCenterInfo({ ...centerInfo, name: e.target.value })}
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Số điện thoại / Hotline
                                    </label>
                                    <input
                                        type="text"
                                        value={centerInfo.hotline}
                                        onChange={(e) => setCenterInfo({ ...centerInfo, hotline: e.target.value })}
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 tabular-nums"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Email liên hệ
                                    </label>
                                    <input
                                        type="email"
                                        value={centerInfo.email}
                                        onChange={(e) => setCenterInfo({ ...centerInfo, email: e.target.value })}
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Địa chỉ cơ sở
                                    </label>
                                    <input
                                        type="text"
                                        value={centerInfo.address}
                                        onChange={(e) => setCenterInfo({ ...centerInfo, address: e.target.value })}
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Website / Fanpage
                                    </label>
                                    <input
                                        type="text"
                                        value={centerInfo.website}
                                        onChange={(e) => setCenterInfo({ ...centerInfo, website: e.target.value })}
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'schedule' && (
                        <div className="space-y-5 tabular-nums">
                            <div>
                                <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                                    Cấu hình ca học mặc định
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Áp dụng cho lưới Thời khóa biểu và tự động gợi ý khi tạo lớp mới
                                </p>
                            </div>

                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center bg-[#F4F8F7] p-4 rounded-xl">
                                    <span className="text-sm font-semibold text-[#0F4C5C]">Ca sáng</span>
                                    <input
                                        type="time"
                                        value={scheduleConfig.morningStart}
                                        onChange={(e) =>
                                            setScheduleConfig({ ...scheduleConfig, morningStart: e.target.value })
                                        }
                                        className="px-3 py-2 text-sm rounded-lg bg-white border border-[#DCE8E5]"
                                    />
                                    <input
                                        type="time"
                                        value={scheduleConfig.morningEnd}
                                        onChange={(e) =>
                                            setScheduleConfig({ ...scheduleConfig, morningEnd: e.target.value })
                                        }
                                        className="px-3 py-2 text-sm rounded-lg bg-white border border-[#DCE8E5]"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center bg-[#F4F8F7] p-4 rounded-xl">
                                    <span className="text-sm font-semibold text-[#0F4C5C]">Ca chiều</span>
                                    <input
                                        type="time"
                                        value={scheduleConfig.afternoonStart}
                                        onChange={(e) =>
                                            setScheduleConfig({ ...scheduleConfig, afternoonStart: e.target.value })
                                        }
                                        className="px-3 py-2 text-sm rounded-lg bg-white border border-[#DCE8E5]"
                                    />
                                    <input
                                        type="time"
                                        value={scheduleConfig.afternoonEnd}
                                        onChange={(e) =>
                                            setScheduleConfig({ ...scheduleConfig, afternoonEnd: e.target.value })
                                        }
                                        className="px-3 py-2 text-sm rounded-lg bg-white border border-[#DCE8E5]"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center bg-[#F4F8F7] p-4 rounded-xl">
                                    <span className="text-sm font-semibold text-[#0F4C5C]">Ca tối</span>
                                    <input
                                        type="time"
                                        value={scheduleConfig.eveningStart}
                                        onChange={(e) =>
                                            setScheduleConfig({ ...scheduleConfig, eveningStart: e.target.value })
                                        }
                                        className="px-3 py-2 text-sm rounded-lg bg-white border border-[#DCE8E5]"
                                    />
                                    <input
                                        type="time"
                                        value={scheduleConfig.eveningEnd}
                                        onChange={(e) =>
                                            setScheduleConfig({ ...scheduleConfig, eveningEnd: e.target.value })
                                        }
                                        className="px-3 py-2 text-sm rounded-lg bg-white border border-[#DCE8E5]"
                                    />
                                </div>

                                <div className="max-w-xs pt-2">
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Thời lượng mỗi buổi (phút)
                                    </label>
                                    <input
                                        type="number"
                                        min={30}
                                        step={15}
                                        value={scheduleConfig.defaultDuration}
                                        onChange={(e) =>
                                            setScheduleConfig({ ...scheduleConfig, defaultDuration: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'tuition' && (
                        <div className="space-y-5 tabular-nums">
                            <div>
                                <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                                    Học phí & Tài khoản nhận tiền
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Thông tin chuyển khoản mặc định in trên phiếu thu và nhắc đóng học phí
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Ngân hàng
                                    </label>
                                    <input
                                        type="text"
                                        value={tuitionConfig.bankName}
                                        onChange={(e) => setTuitionConfig({ ...tuitionConfig, bankName: e.target.value })}
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Số tài khoản
                                    </label>
                                    <input
                                        type="text"
                                        value={tuitionConfig.accountNumber}
                                        onChange={(e) =>
                                            setTuitionConfig({ ...tuitionConfig, accountNumber: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Tên chủ tài khoản
                                    </label>
                                    <input
                                        type="text"
                                        value={tuitionConfig.accountHolder}
                                        onChange={(e) =>
                                            setTuitionConfig({ ...tuitionConfig, accountHolder: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                        Nhắc trước hạn đóng (ngày)
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={15}
                                        value={tuitionConfig.reminderDays}
                                        onChange={(e) =>
                                            setTuitionConfig({ ...tuitionConfig, reminderDays: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F4F8F7] border border-[#DCE8E5]"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center justify-between p-4 rounded-xl bg-[#F4F8F7] cursor-pointer">
                                <div>
                                    <p className="text-sm font-semibold text-[#0F172A]">Tự động tạo biên lai điện tử</p>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Xuất mã biên lai ngay khi bấm xác nhận đã thu đủ học phí
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={tuitionConfig.autoReceipt}
                                    onChange={(e) =>
                                        setTuitionConfig({ ...tuitionConfig, autoReceipt: e.target.checked })
                                    }
                                    className="w-4 h-4 accent-[#0F4C5C] cursor-pointer"
                                />
                            </label>
                        </div>
                    )}

                    {activeTab === 'notifications' && (
                        <div className="space-y-4">
                            <div>
                                <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                                    Thông báo tự động
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Bật/tắt các cảnh báo hiển thị trên thanh điều hướng và báo cáo hàng ngày
                                </p>
                            </div>

                            {[
                                {
                                    key: 'lowSessions',
                                    title: 'Cảnh báo học viên sắp hết buổi',
                                    desc: 'Thông báo khi học viên còn từ 3 buổi học trở xuống',
                                },
                                {
                                    key: 'overdueTuition',
                                    title: 'Nhắc học phí quá hạn',
                                    desc: 'Gắn thẻ cảnh báo với các phiếu thu quá hạn thanh toán',
                                },
                                {
                                    key: 'attendanceReport',
                                    title: 'Báo cáo chuyên cần cuối ngày',
                                    desc: 'Tổng hợp danh sách học viên vắng không phép sau ca tối',
                                },
                                {
                                    key: 'teacherCheckin',
                                    title: 'Nhắc giáo viên chấm công',
                                    desc: 'Gửi nhắc nhở trước giờ vào ca 15 phút',
                                },
                            ].map((item) => (
                                <label
                                    key={item.key}
                                    className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#F4F8F7] cursor-pointer"
                                >
                                    <div>
                                        <p className="text-sm font-semibold text-[#0F172A]">{item.title}</p>
                                        <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={notifications[item.key]}
                                        onChange={(e) =>
                                            setNotifications({ ...notifications, [item.key]: e.target.checked })
                                        }
                                        className="w-4 h-4 accent-[#0F4C5C] cursor-pointer shrink-0"
                                    />
                                </label>
                            ))}
                        </div>
                    )}

                    {activeTab === 'security' && (
                        <div className="space-y-5">
                            <div>
                                <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                                    Tài khoản & Phân quyền
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Thông tin tài khoản đang đăng nhập và quyền hạn trên hệ thống TutorOS
                                </p>
                            </div>

                            <div className="bg-[#F4F8F7] rounded-xl p-5 space-y-3 text-sm">
                                <p className="flex justify-between">
                                    <span className="text-slate-500">Họ và tên</span>
                                    <span className="font-semibold text-[#0F172A]">{user?.name || 'Quản trị viên'}</span>
                                </p>
                                <p className="flex justify-between">
                                    <span className="text-slate-500">Email đăng nhập</span>
                                    <span className="font-medium text-[#0F172A]">{user?.email || 'admin@tutoros.vn'}</span>
                                </p>
                                <p className="flex justify-between">
                                    <span className="text-slate-500">Vai trò</span>
                                    <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#DCE8E5] text-[#0F4C5C]">
                    {user?.role === 'admin' ? 'Admin' : 'Giáo viên'}
                  </span>
                                </p>
                            </div>

                            <div className="border border-[#DCE8E5] rounded-xl p-4 flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-[#0F172A]">Đổi mật khẩu</p>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Tính năng này sẽ hoạt động thật khi kết nối Supabase Auth
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#ECF3F1] text-[#0F4C5C] cursor-pointer"
                                >
                                    Cập nhật
                                </button>
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}
