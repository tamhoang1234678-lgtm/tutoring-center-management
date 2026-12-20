import { useState } from 'react';
import { ShieldCheck, GraduationCap, Users, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { authApi, setToken } from '../services/api';

const ROLE_CONFIG = {
    admin: {
        label: 'Admin',
        email: 'admin@tutoros.vn',
        icon: ShieldCheck,
    },
    teacher: {
        label: 'Giáo viên',
        email: 'gv.minh@tutoros.vn',
        icon: GraduationCap,
    },
    parent: {
        label: 'Phụ huynh',
        email: 'phuhuynh@tutoros.vn',
        icon: Users,
    },
};

export default function Login({ onLogin }) {
    const [role, setRole] = useState('admin');
    const [email, setEmail] = useState(ROLE_CONFIG.admin.email);
    const [password, setPassword] = useState('123456');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSelectRole = (selectedRole) => {
        setRole(selectedRole);
        setEmail(ROLE_CONFIG[selectedRole].email);
        setPassword('123456');
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await authApi.login({
                email: email.trim(),
                password,
            });
            setToken(res.token);
            onLogin(res.user);
        } catch (err) {
            setError(err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-bg-main flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-surface rounded-2xl border border-surface-soft shadow-sm p-8">
                <div className="text-center mb-6">
                    <span
                        className="inline-block text-2xl font-bold text-brand tracking-wide"
                        style={{ fontFamily: 'var(--font-serif)' }}
                    >
                        TutorOS
                    </span>
                    <p className="text-sm text-text-muted mt-1">Hệ thống quản lý trung tâm học thêm</p>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-6">
                    {Object.entries(ROLE_CONFIG).map(([key, config]) => {
                        const Icon = config.icon;
                        const isActive = role === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => handleSelectRole(key)}
                                disabled={loading}
                                className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                                    isActive
                                        ? 'bg-brand text-white border-brand'
                                        : 'bg-bg-main text-text-muted border-surface-soft hover:border-brand/40'
                                }`}
                            >
                                <Icon size={16} />
                                <span>{config.label}</span>
                            </button>
                        );
                    })}
                </div>

                {error && (
                    <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-start gap-2">
                        <AlertCircle size={15} className="shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="login-email" className="block text-xs font-semibold text-text-muted mb-1.5">
                            Email đăng nhập
                        </label>
                        <input
                            id="login-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            disabled={loading}
                            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-surface-soft bg-bg-main/50 focus:outline-none focus:ring-2 focus:ring-brand/40"
                        />
                    </div>

                    <div>
                        <label htmlFor="login-password" className="block text-xs font-semibold text-text-muted mb-1.5">
                            Mật khẩu
                        </label>
                        <input
                            id="login-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            disabled={loading}
                            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-surface-soft bg-bg-main/50 focus:outline-none focus:ring-2 focus:ring-brand/40"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover disabled:opacity-65 text-white font-semibold py-2.5 rounded-lg text-sm shadow-xs transition cursor-pointer"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Đang xác thực...
                            </>
                        ) : (
                            <>
                                Đăng nhập ({ROLE_CONFIG[role].label})
                                <ArrowRight size={16} />
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
