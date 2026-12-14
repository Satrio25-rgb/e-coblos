import { useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import Sidebar from '@/Components/Sidebar';
import {
    LayoutDashboard,
    Vote,
    Calendar,
    Users,
    UserCheck,
    ShieldAlert,
    BarChart3,
    Award,
} from 'lucide-react';

const roleNames = {
    super_admin: 'Super Admin',
    admin_kpu: 'Admin KPU',
    saksi: 'Saksi',
    bawaslu: 'Bawaslu',
    voter: 'Pemilih',
};

export default function Authenticated({ user, header, children }) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const page = usePage();
    const current = page.url;
    const isAdmin = current.startsWith('/admin');
    const role = user?.role ?? user?.role_name ?? user?.effective_role;
    const isSuperAdmin = role === 'super_admin';
    const sidebarRoleLabel = role === 'super_admin' ? 'Administrator' : roleNames[role] ?? 'Administrator';
    const can = (permission) => isSuperAdmin || (user?.permissions ?? []).includes(permission);

    const items = useMemo(() => {
        if (!isAdmin) {
            return [
                {
                    label: 'Dashboard',
                    href: route('dashboard'),
                    icon: LayoutDashboard,
                    active: current === '/dashboard',
                },
                {
                    label: 'Surat Suara',
                    href: route('pemilihan.index'),
                    icon: Vote,
                    active: current.startsWith('/pemilihan'),
                },
            ];
        }

        const base = [
            {
                label: 'Dashboard',
                href: route('admin.dashboard'),
                icon: LayoutDashboard,
                active: current === '/admin/dashboard',
            },
        ];

        if (isSuperAdmin && can('manage_period')) {
            base.push({
                label: 'Kelola Pemira',
                href: route('admin.periods.index'),
                icon: Calendar,
                active: current.startsWith('/admin/periods'),
            });
        }

        if (can('manage_candidate')) {
            base.push({
                label: 'Kelola Kandidat',
                href: route('admin.candidates.index'),
                icon: Vote,
                active: current.startsWith('/admin/candidates'),
            });
        }

        if (can('manage_voter')) {
            base.push({
                label: 'Manajemen DPT',
                href: route('admin.dpt.index'),
                icon: Users,
                active: current.startsWith('/admin/dpt'),
            });
        }

        if (can('manage_user')) {
            base.push({
                label: 'Kelola Panitia',
                href: route('admin.users.index'),
                icon: UserCheck,
                active: current.startsWith('/admin/users'),
            });
        }

        if (can('view_audit_log')) {
            base.push({
                label: 'Audit Log',
                href: route('admin.audit-logs.index'),
                icon: ShieldAlert,
                active: current.startsWith('/admin/audit-logs'),
            });
        }

        if (can('view_monitoring')) {
            base.push({
                label: 'Monitoring',
                href: route('admin.monitoring.index'),
                icon: BarChart3,
                active: current.startsWith('/admin/monitoring'),
            });
            base.push({
                label: 'Hasil',
                href: route('admin.results.index'),
                icon: Award,
                active: current.startsWith('/admin/results'),
            });
        }

        return base;
    }, [isAdmin, isSuperAdmin, current, user]);

    return (
        <div className="h-screen overflow-hidden bg-canvas font-sans text-slate-800">
            <Head title={typeof header === 'string' ? header : 'E-Coblos'} />

            {/* Top Compact Navbar */}
            <Navbar
                user={user}
                onMenuClick={() => setMobileOpen(true)}
                links={
                    isAdmin
                        ? []
                        : [
                              { label: 'Beranda', href: '/' },
                              { label: 'Hasil Pemira', href: route('public.results.index') },
                          ]
                }
            />

            {/* Layout Body: Sidebar + Main Content */}
            <div className="h-full pt-14">
                <Sidebar
                    items={items}
                    user={user}
                    roleLabel={sidebarRoleLabel}
                    mobile={mobileOpen}
                    onClose={() => setMobileOpen(false)}
                />

                <div className="h-full min-w-0 overflow-y-auto border-l border-slate-200/80 lg:ml-72">
                    {header && (
                        <div className="border-b border-slate-200/80 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
                            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                                <div>{header}</div>
                            </div>
                        </div>
                    )}

                    <main className="flex-1">{children}</main>

                    <footer className="border-t border-slate-200/60 bg-white/50 py-4 px-4 text-center text-xs text-slate-400">
                        E-Coblos UNUSIDA • Pemilihan Umum Raya Kampus yang Aman & Transparan
                    </footer>
                </div>
            </div>
        </div>
    );
}
