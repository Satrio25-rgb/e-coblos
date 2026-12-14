import { useState } from 'react';
import { Link } from '@inertiajs/react';
import Logo from '@/Components/Logo';
import { Menu, LogOut, X } from 'lucide-react';

export default function Navbar({ user, onMenuClick, links = [], action = null }) {
    const [mobileLinksOpen, setMobileLinksOpen] = useState(false);
    const displayName = user?.name ?? user?.nama;
    const role = user?.role ?? user?.role_name ?? user?.effective_role;
    const displayRole = role === 'super_admin' ? 'Administrator' : role ? role.replace('_', ' ') : 'Pemilih';
    const isAdmin = window.location.pathname.startsWith('/admin');
    const logoutRoute = isAdmin ? 'admin.logout' : 'logout';
    const hasSidebarTrigger = typeof onMenuClick === 'function';
    const hasMobileLinksMenu = !hasSidebarTrigger && links.length > 0;

    const renderNavLink = (link, className, onClick) =>
        link.href.startsWith('#') ? (
            <a
                key={link.href}
                href={link.href}
                onClick={onClick}
                className={className}
            >
                {link.label}
            </a>
        ) : (
            <Link
                key={link.href}
                href={link.href}
                onClick={onClick}
                className={className}
            >
                {link.label}
            </Link>
        );

    return (
        <header className="fixed inset-x-0 top-0 z-[60] border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-sm">
            <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                {/* Left: Mobile hamburger & Logo */}
                <div className="flex items-center gap-3">
                    {hasSidebarTrigger && (
                        <button
                            type="button"
                            onClick={onMenuClick}
                            aria-label="Buka menu navigasi"
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 lg:hidden"
                        >
                            <Menu className="h-5 w-5" aria-hidden="true" />
                        </button>
                    )}
                    {hasMobileLinksMenu && (
                        <button
                            type="button"
                            onClick={() => setMobileLinksOpen((open) => !open)}
                            aria-label={mobileLinksOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                            aria-expanded={mobileLinksOpen}
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 md:hidden"
                        >
                            {mobileLinksOpen ? (
                                <X className="h-5 w-5" aria-hidden="true" />
                            ) : (
                                <Menu className="h-5 w-5" aria-hidden="true" />
                            )}
                        </button>
                    )}
                    <Link href="/" aria-label="E-Coblos UNUSIDA beranda" className="flex items-center">
                        <Logo className="h-8 w-auto sm:h-9" showText textClassName="hidden sm:inline" />
                    </Link>
                </div>

                {/* Center: Optional Navigation Links */}
                {links.length > 0 && (
                    <nav className="hidden items-center gap-6 md:flex">
                        {links.map((link) =>
                            renderNavLink(
                                link,
                                'text-sm font-semibold text-slate-600 transition hover:text-primary'
                            )
                        )}
                    </nav>
                )}

                {/* Right: Actions, User Chip & Logout */}
                <div className="flex items-center gap-3">
                    {action}

                    {displayName && (
                        <div className="flex items-center gap-2.5 pl-2 sm:border-l sm:border-slate-200">
                            <div className="flex items-center gap-2">
                                <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                                    {displayName.slice(0, 1).toUpperCase()}
                                </span>
                                <div className="hidden text-left sm:block">
                                    <p className="text-xs font-bold leading-tight text-slate-800 line-clamp-1 max-w-[140px]">
                                        {displayName}
                                    </p>
                                    <p className="text-[10px] font-medium text-slate-500">
                                        {displayRole}
                                    </p>
                                </div>
                            </div>

                            <Link
                                href={route(logoutRoute)}
                                method="post"
                                as="button"
                                title="Keluar"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                            >
                                <LogOut className="h-4 w-4" aria-hidden="true" />
                                <span className="sr-only">Keluar</span>
                            </Link>
                        </div>
                    )}
                </div>
            </div>

            {hasMobileLinksMenu && mobileLinksOpen && (
                <nav className="border-t border-slate-200/80 bg-white px-4 py-3 md:hidden">
                    <div className="flex flex-col gap-1">
                        {links.map((link) =>
                            renderNavLink(
                                link,
                                'rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-primary',
                                () => setMobileLinksOpen(false)
                            )
                        )}
                    </div>
                </nav>
            )}
        </header>
    );
}
