import { Link } from '@inertiajs/react';
import Logo from '@/Components/Logo';
import { X } from 'lucide-react';

export default function Sidebar({ items = [], onClose, mobile = false, user = null, roleLabel = 'Administrator' }) {
    const adminGroups = [
        { label: 'Menu Utama', items: items.filter((item) => ['Dashboard', 'Kelola Pemira', 'Kelola Kandidat', 'Manajemen DPT'].includes(item.label)) },
        { label: 'Administrasi', items: items.filter((item) => ['Kelola Panitia', 'Audit Log'].includes(item.label)) },
        { label: 'Monitoring', items: items.filter((item) => ['Monitoring', 'Hasil'].includes(item.label)) },
    ];
    const groups = adminGroups.some((group) => group.items.length > 0)
        ? adminGroups
        : [{ label: 'Menu Utama', items }];

    return (
        <>
            {/* Mobile Backdrop */}
            {mobile && (
                <div
                    aria-label="Tutup menu"
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs transition-opacity lg:hidden"
                />
            )}

            {/* Sidebar Content */}
            <aside
                className={`fixed bottom-0 left-0 top-14 z-50 flex w-72 flex-col overflow-y-auto border-r border-[#E2E8F0] bg-[#F8FAFC] p-4 text-slate-800 shadow-[4px_0_16px_rgba(15,23,42,0.05)] transition-transform duration-200 ease-in-out lg:w-72 lg:translate-x-0 ${
                    mobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
                }`}
            >
                <div className="mb-6 flex items-start justify-between gap-2 rounded-2xl border border-emerald-100 bg-[#ECFDF5] p-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                        <Logo className="h-10 w-auto shrink-0" />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold leading-tight text-emerald-950">E-Coblos</p>
                            <p className="mt-1 text-[11px] font-medium leading-tight text-emerald-800">UNUSIDA Admin Panel</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup sidebar"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-800 lg:hidden"
                    >
                        <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                </div>

                {/* Navigation Links */}
                <nav className="flex-1 space-y-5 overflow-y-auto">
                    {groups.map((group) => group.items.length > 0 && (
                        <section key={group.label}>
                            <h2 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                                {group.label}
                            </h2>
                            <div className="space-y-1">
                    {group.items.map((item) => {
                        const Icon = item.icon;
                        const isNode = typeof Icon === 'function' || (Icon && typeof Icon === 'object');

                        if (item.href) {
                            return (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    onClick={onClose}
                                    className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                                        item.active
                                            ? 'bg-[#DCFCE7] font-bold text-[#047857]'
                                            : 'text-[#475569] hover:bg-[#F1F5F9]'
                                    }`}
                                >
                                    {item.active && <span className="absolute inset-y-0 left-0 w-1 rounded-l-xl bg-[#10B981]" />}
                                    {isNode ? (
                                        <Icon
                                            className={`h-4 w-4 shrink-0 transition-colors ${
                                                item.active ? 'text-[#047857]' : 'text-[#64748B]'
                                            }`}
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <span className="w-4 text-center text-xs" aria-hidden="true">
                                            {Icon ?? '•'}
                                        </span>
                                    )}
                                    <span className="truncate">{item.label}</span>
                                </Link>
                            );
                        }

                        return (
                            <div
                                key={item.label}
                                className="flex min-h-11 cursor-not-allowed items-center gap-3 rounded-xl px-5 py-2.5 text-sm font-medium text-slate-400"
                                title={item.note ?? 'Tidak tersedia'}
                            >
                                {isNode ? (
                                    <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                                ) : (
                                    <span className="w-4 text-center text-xs" aria-hidden="true">
                                        {Icon ?? '•'}
                                    </span>
                                )}
                                <span className="truncate">{item.label}</span>
                                {item.note && (
                                    <span className="ml-auto rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-500">
                                        {item.note}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                            </div>
                        </section>
                    ))}
                </nav>

                {/* Footer note in sidebar */}
                <div className="mt-auto border-t border-slate-200 px-2 pt-4">
                    <p className="text-center text-[11px] text-slate-400">
                        E-Coblos UNUSIDA v2.0
                    </p>
                </div>
            </aside>
        </>
    );
}
