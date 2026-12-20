import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import TopNav from './layouts/TopNav';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Students from './pages/Student';
import Schedule from './pages/Schedule';
import Classes from './pages/Classes';
import Attendance from './pages/Attendance';
import Assignments from './pages/Assignments';
import Tuition from './pages/Tuition';
import Teachers from './pages/Teachers';
import Reports from './pages/Reports';
import Settings from './pages/Setting';
import ParentPortal from './pages/ParentPortal';
import { authApi, clearToken, getToken, setUnauthorizedHandler } from './services/api';

export default function App() {
    const [user, setUser] = useState(null);
    const [authChecking, setAuthChecking] = useState(() => Boolean(getToken()));
    const [activeMenu, setActiveMenu] = useState('dashboard');
    const [navParams, setNavParams] = useState(null);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            setUser(null);
            setNavParams(null);
            setActiveMenu('dashboard');
        });

        const token = getToken();
        if (!token) {
            return () => setUnauthorizedHandler(null);
        }

        let cancelled = false;
        authApi
            .me()
            .then((res) => {
                if (cancelled) return;
                const me = res.user;
                setUser(me);
                setActiveMenu(me.role === 'parent' ? 'parent_portal' : 'dashboard');
            })
            .catch(() => {
                if (cancelled) return;
                clearToken();
                setUser(null);
            })
            .finally(() => {
                if (!cancelled) setAuthChecking(false);
            });

        return () => {
            cancelled = true;
            setUnauthorizedHandler(null);
        };
    }, []);

    const handleNavigate = (menu, params = null) => {
        setActiveMenu(menu);
        setNavParams(params ? { ...params, _ts: Date.now() } : null);
    };

    const handleLogin = (loggedInUser) => {
        setUser(loggedInUser);
        setNavParams(null);
        setActiveMenu(loggedInUser.role === 'parent' ? 'parent_portal' : 'dashboard');
    };

    const handleLogout = () => {
        authApi.logout().catch(() => {});
        clearToken();
        setUser(null);
        setNavParams(null);
        setActiveMenu('dashboard');
    };

    if (authChecking) {
        return (
            <div className="min-h-screen bg-bg-main flex flex-col items-center justify-center gap-3 text-slate-600">
                <Loader2 size={28} className="animate-spin text-[#0F4C5C]" />
                <p className="text-sm font-medium">Đang khôi phục phiên đăng nhập TutorOS...</p>
            </div>
        );
    }

    if (!user) {
        return <Login onLogin={handleLogin} />;
    }

    if (user.role === 'parent') {
        return (
            <div className="min-h-screen flex flex-col bg-bg-main text-text-main">
                <header className="bg-white border-b border-[#DCE8E5] sticky top-0 z-40">
                    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                        <span className="font-serif text-xl font-bold text-[#0F4C5C]">TutorOS Parent</span>
                        <button
                            onClick={handleLogout}
                            className="px-4 py-1.5 rounded-xl text-sm font-semibold bg-[#ECF3F1] hover:bg-[#DCE8E5] text-[#0F4C5C] transition cursor-pointer"
                        >
                            Đăng xuất
                        </button>
                    </div>
                </header>
                <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    <ParentPortal user={user} />
                </main>
            </div>
        );
    }

    const renderPage = () => {
        switch (activeMenu) {
            case 'dashboard':
                return <Dashboard onNavigate={handleNavigate} />;
            case 'students':
                return (
                    <Students
                        user={user}
                        initialClassId={navParams?.classId || null}
                        initialStudentId={navParams?.studentId || null}
                        navTrigger={navParams?._ts || null}
                    />
                );
            case 'schedule':
                return <Schedule user={user} onNavigate={handleNavigate} />;
            case 'classes':
                return (
                    <Classes
                        user={user}
                        onNavigate={handleNavigate}
                        initialClassId={navParams?.classId || null}
                        navTrigger={navParams?._ts || null}
                    />
                );
            case 'attendance':
                return (
                    <Attendance
                        initialClassId={navParams?.classId || null}
                        navTrigger={navParams?._ts || null}
                    />
                );
            case 'assignments':
                return <Assignments />;
            case 'tuition':
                return <Tuition />;
            case 'teachers':
                return <Teachers />;
            case 'reports':
                return <Reports />;
            case 'settings':
                return <Settings user={user} />;
            default:
                return (
                    <div className="bg-surface p-8 rounded-xl border border-surface-soft text-text-muted">
                        Trang <strong className="text-brand">{activeMenu}</strong> đang được xây dựng...
                    </div>
                );
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-bg-main text-text-main">
            <TopNav
                activeMenu={activeMenu}
                onSelectMenu={handleNavigate}
                user={user}
                onLogout={handleLogout}
            />
            <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {renderPage()}
            </main>
        </div>
    );
}
