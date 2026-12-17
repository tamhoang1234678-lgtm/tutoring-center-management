import { useState } from 'react';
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

export default function App() {
    const [user, setUser] = useState(null);
    const [activeMenu, setActiveMenu] = useState('dashboard');

    const handleLogin = (loggedInUser) => {
        setUser(loggedInUser);
        setActiveMenu(loggedInUser.role === 'parent' ? 'parent_portal' : 'dashboard');
    };

    const handleLogout = () => {
        setUser(null);
    };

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
                return <Dashboard onNavigate={setActiveMenu} />;
            case 'students':
                return <Students user={user} />;
            case 'schedule':
                return <Schedule user={user} onNavigate={setActiveMenu} />;
            case 'classes':
                return <Classes user={user} onNavigate={setActiveMenu} />;
            case 'attendance':
                return <Attendance />;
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
                onSelectMenu={setActiveMenu}
                user={user}
                onLogout={handleLogout}
            />
            <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {renderPage()}
            </main>
        </div>
    );
}
