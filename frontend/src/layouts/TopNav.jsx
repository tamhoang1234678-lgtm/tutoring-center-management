import { useState, useRef, useEffect } from 'react';
import { Search, Bell, LogOut, Menu, X, GraduationCap, ChevronDown, BookOpen, Users } from 'lucide-react';
import { menuGroups } from '../data/menuConfig';
import { searchApi } from '../services/api';

const ROLE_LABELS = {
    admin: 'Admin',
    teacher: 'Giáo viên',
    parent: 'Phụ huynh',
};

export default function TopNav({ activeMenu, onSelectMenu, user, onLogout }) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [accountOpen, setAccountOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const accountRef = useRef(null);
    const searchRef = useRef(null);
    const searchInputRef = useRef(null);

    useEffect(() => {
        const q = searchQuery.trim();
        if (!q) return;

        const controller = new AbortController();
        const timer = setTimeout(() => {
            setSearching(true);
            searchApi
                .search(q, controller.signal)
                .then((res) => {
                    if (!controller.signal.aborted) {
                        setSearchResults(res?.results || []);
                    }
                })
                .catch((err) => {
                    if (err?.name !== 'AbortError' && !controller.signal.aborted) {
                        setSearchResults([]);
                    }
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setSearching(false);
                    }
                });
        }, 250);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [searchQuery]);

    const handleSearchInputChange = (value) => {
        setSearchQuery(value);
        if (!value.trim()) {
            setSearchResults([]);
            setSearching(false);
        }
    };

    const visibleGroups = menuGroups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => item.roles.includes(user.role)),
        }))
        .filter((group) => group.items.length > 0);

    const initials =
        (user.name || '')
            .split(' ')
            .filter(Boolean)
            .slice(-2)
            .map((w) => w[0]?.toUpperCase())
            .join('') || 'U';

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (accountRef.current && !accountRef.current.contains(e.target)) {
                setAccountOpen(false);
            }
            if (searchRef.current && !searchRef.current.contains(e.target)) {
                setSearchOpen(false);
            }
        };
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                searchInputRef.current?.focus();
                setSearchOpen(true);
            } else if (e.key === 'Escape') {
                setAccountOpen(false);
                setMobileOpen(false);
                setSearchOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const handleSelect = (id, params = null) => {
        onSelectMenu(id, params);
        setMobileOpen(false);
    };

    return (
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-[#DCE8E5]">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
                        aria-expanded={mobileOpen}
                        className="lg:hidden p-2 -ml-2 rounded-lg text-[#0F172A] hover:bg-[#DCE8E5]/60 transition cursor-pointer"
                    >
                        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>

                    <button
                        type="button"
                        onClick={() => handleSelect('dashboard')}
                        className="flex items-center gap-2.5 cursor-pointer group"
                    >
                        <div className="w-8 h-8 rounded-lg bg-[#0F4C5C] text-white flex items-center justify-center shadow-xs group-hover:bg-[#0B3A47] transition">
                            <GraduationCap size={18} />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span
                                className="text-[18px] font-bold text-[#0F4C5C] tracking-tight"
                                style={{ fontFamily: 'var(--font-serif)' }}
                            >
                                TutorOS
                            </span>
                            <span className="hidden sm:inline-block text-[10.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#DCE8E5] text-[#0F4C5C]">
                                {ROLE_LABELS[user.role] || user.role}
                            </span>
                        </div>
                    </button>
                </div>

                <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="relative hidden md:block w-60 lg:w-72" ref={searchRef}>
                        <Search
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                            size={14}
                        />
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onFocus={() => setSearchOpen(true)}
                            onChange={(e) => {
                                handleSearchInputChange(e.target.value);
                                setSearchOpen(true);
                            }}
                            placeholder="Tìm học viên, lớp học..."
                            aria-label="Tìm kiếm học viên, lớp học"
                            className="w-full pl-9 pr-12 py-1.5 text-[13px] bg-[#ECF3F1]/60 border border-[#DCE8E5] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F4C5C] text-[#0F172A] placeholder:text-[#64748B] transition"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-medium text-[#64748B] bg-white px-1.5 py-0.5 rounded border border-[#DCE8E5]">
                            ⌘K
                        </span>
                        {searchOpen && searchQuery.trim() !== '' && (
                            <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl border border-[#DCE8E5] shadow-lg py-1.5 z-40 max-h-72 overflow-y-auto">
                                {searching ? (
                                    <p className="px-3.5 py-2.5 text-[12.5px] text-[#64748B]">
                                        Đang tìm kiếm...
                                    </p>
                                ) : searchResults.length === 0 ? (
                                    <p className="px-3.5 py-2.5 text-[12.5px] text-[#64748B]">
                                        Không tìm thấy kết quả phù hợp.
                                    </p>
                                ) : (
                                    searchResults.map((item) => (
                                        <button
                                            key={item.key}
                                            type="button"
                                            onClick={() => {
                                                handleSelect(item.targetMenu, item.navParams);
                                                setSearchOpen(false);
                                                setSearchQuery('');
                                            }}
                                            className="w-full flex items-start gap-2.5 px-3.5 py-2 text-left hover:bg-[#ECF3F1]/70 transition cursor-pointer"
                                        >
                                            {item.type === 'class' ? (
                                                <BookOpen size={15} className="text-[#0F4C5C] mt-0.5 shrink-0" />
                                            ) : (
                                                <Users size={15} className="text-[#0F4C5C] mt-0.5 shrink-0" />
                                            )}
                                            <div className="min-w-0">
                                                <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                                                    {item.title}
                                                </p>
                                                <p className="text-[11.5px] text-[#64748B] truncate">
                                                    {item.subtitle}
                                                </p>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        disabled
                        title="Chưa có hệ thống thông báo"
                        aria-label="Thông báo (chưa khả dụng)"
                        className="relative p-2 text-[#64748B] rounded-lg opacity-60 cursor-not-allowed"
                    >
                        <Bell size={18} />
                    </button>

                    <div className="relative" ref={accountRef}>
                        <button
                            type="button"
                            onClick={() => setAccountOpen((prev) => !prev)}
                            aria-expanded={accountOpen}
                            aria-haspopup="menu"
                            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#DCE8E5] bg-white hover:bg-[#ECF3F1]/70 transition cursor-pointer"
                        >
                            <div className="w-7 h-7 rounded-md bg-[#0F4C5C] text-white flex items-center justify-center text-[11px] font-semibold">
                                {initials}
                            </div>
                            <div className="hidden sm:block text-left leading-tight">
                                <p className="text-[12.5px] font-semibold text-[#0F172A] max-w-[120px] truncate">
                                    {user.name}
                                </p>
                            </div>
                            <ChevronDown size={14} className="text-[#64748B] hidden sm:block" />
                        </button>

                        {accountOpen && (
                            <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#DCE8E5] shadow-lg py-2 z-40">
                                <div className="px-3.5 py-2 border-b border-[#DCE8E5]">
                                    <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                                        {user.name}
                                    </p>
                                    <p className="text-[11.5px] text-[#64748B] truncate">{user.email}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAccountOpen(false);
                                        onLogout();
                                    }}
                                    className="w-full flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium text-[#0F172A] hover:bg-[#DCE8E5]/50 transition cursor-pointer"
                                >
                                    <LogOut size={15} className="text-[#0F4C5C]" />
                                    Đăng xuất
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <nav
                aria-label="Điều hướng chính"
                className="hidden lg:block border-t border-[#DCE8E5]/80 bg-white/60"
            >
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-1 overflow-x-auto">
                    <div className="flex items-center gap-0.5">
                        {visibleGroups.map((group, groupIndex) => (
                            <div key={group.title} className="flex items-center">
                                {groupIndex > 0 && (
                                    <span
                                        aria-hidden="true"
                                        className="w-px h-4 bg-[#DCE8E5] mx-1 shrink-0"
                                    />
                                )}
                                <div className="flex items-center gap-0.5">
                                    {group.items.map((item) => {
                                        const Icon = item.icon;
                                        const isActive = activeMenu === item.id;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                aria-current={isActive ? 'page' : undefined}
                                                onClick={() => handleSelect(item.id)}
                                                className={`relative flex items-center gap-1.5 px-2.5 py-2.5 text-[12.5px] whitespace-nowrap transition cursor-pointer ${
                                                    isActive
                                                        ? 'font-semibold text-[#0F4C5C] bg-[#DCE8E5]/45'
                                                        : 'font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#DCE8E5]/35'
                                                }`}
                                            >
                                                <Icon
                                                    size={14}
                                                    className={isActive ? 'text-[#0F4C5C]' : 'text-[#64748B]'}
                                                />
                                                <span>{item.label}</span>
                                                {isActive && (
                                                    <span className="absolute inset-x-2 bottom-0 h-[2.5px] bg-[#F59E0B] rounded-t-full" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </nav>

            {mobileOpen && (
                <div className="lg:hidden border-t border-[#DCE8E5] bg-white px-4 py-4 space-y-4 max-h-[calc(100vh-3.5rem)] overflow-y-auto">
                    <div className="relative md:hidden">
                        <Search
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                            size={14}
                        />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => handleSearchInputChange(e.target.value)}
                            placeholder="Tìm học viên, lớp học..."
                            aria-label="Tìm kiếm học viên, lớp học"
                            className="w-full pl-9 pr-3 py-2 text-[13px] bg-[#ECF3F1]/70 border border-[#DCE8E5] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F4C5C] text-[#0F172A] placeholder:text-[#64748B]"
                        />
                        {searchQuery.trim() !== '' && (
                            <div className="mt-2 bg-white rounded-xl border border-[#DCE8E5] divide-y divide-[#DCE8E5]/70">
                                {searching ? (
                                    <p className="px-3.5 py-2.5 text-[12.5px] text-[#64748B]">
                                        Đang tìm kiếm...
                                    </p>
                                ) : searchResults.length === 0 ? (
                                    <p className="px-3.5 py-2.5 text-[12.5px] text-[#64748B]">
                                        Không tìm thấy kết quả phù hợp.
                                    </p>
                                ) : (
                                    searchResults.map((item) => (
                                        <button
                                            key={item.key}
                                            type="button"
                                            onClick={() => {
                                                handleSelect(item.targetMenu, item.navParams);
                                                setSearchQuery('');
                                            }}
                                            className="w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-[#ECF3F1]/70 transition cursor-pointer"
                                        >
                                            {item.type === 'class' ? (
                                                <BookOpen size={15} className="text-[#0F4C5C] mt-0.5 shrink-0" />
                                            ) : (
                                                <Users size={15} className="text-[#0F4C5C] mt-0.5 shrink-0" />
                                            )}
                                            <div className="min-w-0">
                                                <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                                                    {item.title}
                                                </p>
                                                <p className="text-[11.5px] text-[#64748B] truncate">
                                                    {item.subtitle}
                                                </p>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        {visibleGroups.map((group) => (
                            <div key={group.title}>
                                <p className="px-2 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">
                                    {group.title}
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                                    {group.items.map((item) => {
                                        const Icon = item.icon;
                                        const isActive = activeMenu === item.id;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                aria-current={isActive ? 'page' : undefined}
                                                onClick={() => handleSelect(item.id)}
                                                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition cursor-pointer ${
                                                    isActive
                                                        ? 'bg-[#DCE8E5] text-[#0F4C5C] font-semibold border-l-4 border-[#F59E0B]'
                                                        : 'text-[#475569] font-medium hover:bg-[#ECF3F1] hover:text-[#0F172A]'
                                                }`}
                                            >
                                                <Icon
                                                    size={16}
                                                    className={isActive ? 'text-[#0F4C5C]' : 'text-[#64748B]'}
                                                />
                                                <span>{item.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </header>
    );
}
