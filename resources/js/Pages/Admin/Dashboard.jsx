import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import EmptyState from '@/Components/EmptyState';
import {
    Users,
    UserCheck,
    Clock,
    TrendingUp,
    Calendar,
    ShieldAlert,
    BarChart3,
    Award,
    ChevronRight,
    ArrowUpRight,
    CheckCircle2,
    Activity,
    Layers,
    FileSpreadsheet,
    Vote,
    HelpCircle,
} from 'lucide-react';

const numberFormat = new Intl.NumberFormat('id-ID');

export default function Dashboard({
    periods = [],
    selectedPeriod,
    statistics = {},
    results = [],
}) {
    const { auth } = usePage().props;
    const user = auth?.user ?? {};
    const permissions = user.permissions ?? [];
    const role =
        user.role ?? user.role_name ?? user.effective_role ?? 'admin_kpu';
    const isSuperAdmin = role === 'super_admin';
    const roleTitleMap = {
        super_admin: 'Super Admin',
        admin_kpu: 'Admin KPU',
        saksi: 'Saksi',
        bawaslu: 'Bawaslu',
    };
    const roleLabel = roleTitleMap[role] ?? 'Administrator';
    const dashboardTitle = `Dashboard ${roleLabel}`;
    const can = (permission) => isSuperAdmin || permissions.includes(permission);

    // Pemira status mapping: [Belum Aktif / Berjalan / Selesai]
    const getPemiraStatus = () => {
        if (!selectedPeriod || selectedPeriod.status === 'DRAFT') {
            return {
                label: 'Belum Aktif',
                badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200',
                dotColor: 'bg-slate-400',
                description: 'Periode masih dalam tahap draft atau belum dibuka.',
            };
        }
        if (selectedPeriod.status === 'OPEN') {
            return {
                label: 'Berjalan',
                badgeStyle: 'bg-emerald-50 text-emerald-800 border-emerald-300',
                dotColor: 'bg-emerald-500 animate-pulse',
                description: 'Pemungutan suara sedang aktif berlangsung.',
            };
        }
        return {
            label: 'Selesai',
            badgeStyle: 'bg-[#006B2D]/10 text-[#006B2D] border-[#006B2D]/20',
            dotColor: 'bg-[#006B2D]',
            description: 'Pemungutan suara telah ditutup.',
        };
    };

    const statusInfo = getPemiraStatus();
    const notVoted = Math.max(
        (statistics.totalVoters ?? 0) - (statistics.votedVoters ?? 0),
        0
    );

    // 4 Professional Stats Cards
    const statCards = [
        {
            title: 'Total DPT',
            value: statistics.totalVoters ?? 0,
            formatted: numberFormat.format(statistics.totalVoters ?? 0),
            suffix: 'Pemilih',
            note: 'DPT terdaftar & aktif',
            icon: Users,
            iconBg: 'bg-blue-50 text-blue-600',
        },
        {
            title: 'Sudah Memilih',
            value: statistics.votedVoters ?? 0,
            formatted: numberFormat.format(statistics.votedVoters ?? 0),
            suffix: 'Suara',
            note: `${statistics.turnoutRate ?? 0}% dari total DPT`,
            icon: UserCheck,
            iconBg: 'bg-emerald-50 text-emerald-600',
        },
        {
            title: 'Belum Memilih',
            value: notVoted,
            formatted: numberFormat.format(notVoted),
            suffix: 'Pemilih',
            note: 'Menunggu partisipasi',
            icon: Clock,
            iconBg: 'bg-amber-50 text-amber-600',
        },
        {
            title: 'Tingkat Partisipasi',
            value: statistics.turnoutRate ?? 0,
            formatted: `${statistics.turnoutRate ?? 0}%`,
            suffix: '',
            note: 'Persentase kehadiran',
            icon: TrendingUp,
            iconBg: 'bg-[#006B2D]/10 text-[#006B2D]',
            isProgress: true,
        },
    ];

    // Quick Menu items:
    // - Kelola Pemira (Super Admin only)
    // - Kelola Kandidat (Super Admin & Admin KPU)
    // - Manajemen DPT (Super Admin & assigned Admin KPU)
    // - Kelola Panitia
    // - Audit Log
    // - Monitoring
    // - Hasil
    const quickMenuItems = [
        {
            label: 'Kelola Pemira',
            desc: 'Pengaturan periode, tanggal, dan status',
            route: 'admin.periods.index',
            permission: 'manage_period',
            superAdminOnly: true,
            icon: Calendar,
            color: 'text-primary bg-primary/10',
        },
        {
            label: 'Kelola Kandidat',
            desc: 'Pendaftaran pasangan calon, nomor urut, foto, dan visi misi',
            route: 'admin.candidates.index',
            permission: 'manage_candidate',
            icon: Vote,
            color: 'text-primary bg-primary/10',
        },
        {
            label: 'Manajemen DPT',
            desc: 'Import data DPT, verifikasi, dan status hak suara',
            route: 'admin.dpt.index',
            permission: 'manage_voter',
            icon: Users,
            color: 'text-blue-600 bg-blue-50',
        },
        {
            label: 'Kelola Panitia',
            desc: 'Penugasan admin KPU, saksi, dan pengawas',
            route: 'admin.users.index',
            permission: 'manage_user',
            icon: UserCheck,
            color: 'text-purple-600 bg-purple-50',
        },
        {
            label: 'Audit Log',
            desc: 'Rekam jejak seluruh aktivitas administratif',
            route: 'admin.audit-logs.index',
            permission: 'view_audit_log',
            icon: ShieldAlert,
            color: 'text-amber-600 bg-amber-50',
        },
        {
            label: 'Monitoring',
            desc: 'Pantau aktivitas pemilihan dan partisipasi',
            route: 'admin.monitoring.index',
            permission: 'view_monitoring',
            icon: BarChart3,
            color: 'text-emerald-600 bg-emerald-50',
        },
        {
            label: 'Hasil',
            desc: 'Rekapitulasi perolehan suara paslon terfinalisasi',
            route: 'admin.results.index',
            permission: 'view_monitoring',
            icon: Award,
            color: 'text-[#F5B700] bg-amber-50',
        },
    ].filter(
        (item) =>
            (!item.superAdminOnly || isSuperAdmin) && can(item.permission)
    );

    const selectPeriod = (event) => {
        router.get(
            route('admin.dashboard'),
            { periode_id: event.target.value },
            { preserveState: true, preserveScroll: true }
        );
    };

    return (
        <AuthenticatedLayout
            user={user}
            header={
                <div className="flex items-center gap-2">
                    <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                        {dashboardTitle}
                    </h1>
                </div>
            }
        >
            <Head title={dashboardTitle} />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Welcome Banner */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#006B2D] via-[#008239] to-[#009B4D] p-6 text-white shadow-sm sm:p-8">
                        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                            <div className="max-w-2xl">
                                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs text-white">
                                    <Activity className="h-3.5 w-3.5" />
                                    <span>Pusat Kendali Pemira UNUSIDA</span>
                                </div>
                                <h2 className="mt-3 text-2xl font-black sm:text-3xl tracking-tight">
                                    Selamat Datang, {user.name ?? user.nama ?? roleLabel}
                                </h2>
                                <p className="mt-2 text-sm text-green-50 leading-relaxed">
                                    Kelola seluruh proses pemilihan kampus dari satu dashboard terpadu: pantau kesiapan DPT, aktivitas panitia, dan perolehan suara secara real-time.
                                </p>
                            </div>

                            {/* Status Pemira Badge Card */}
                            <div className="rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-md min-w-[220px]">
                                <p className="text-xs font-semibold uppercase tracking-wider text-green-100">
                                    Status Pemira
                                </p>
                                <div className="mt-2 flex items-center gap-2">
                                    <span className={`h-2.5 w-2.5 rounded-full ${statusInfo.dotColor}`} />
                                    <span className="text-lg font-black tracking-wide text-white">
                                        {statusInfo.label}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-green-100/90 truncate max-w-[240px]">
                                    {selectedPeriod ? selectedPeriod.nama : 'Belum ada periode'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Period Selector & Quick Info */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Statistik Pemira
                            </h2>
                            <p className="text-xs text-slate-500">
                                Ringkasan data partisipasi berdasarkan periode pemilihan
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <label htmlFor="dashboard-period" className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                                Periode:
                            </label>
                            <select
                                id="dashboard-period"
                                value={selectedPeriod?.id ?? ''}
                                onChange={selectPeriod}
                                className="rounded-xl border-slate-300 bg-white text-xs sm:text-sm font-semibold shadow-xs focus:border-primary focus:ring-primary w-full sm:w-64 text-slate-700"
                            >
                                <option value="">Pilih periode</option>
                                {periods.map((period) => (
                                    <option key={period.id} value={period.id}>
                                        {period.nama} ({period.status})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* 4 Professional Statistics Cards */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {statCards.map((card) => {
                            const Icon = card.icon;
                            return (
                                <div
                                    key={card.title}
                                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-sm"
                                >
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                            {card.title}
                                        </p>
                                        <span className={`grid h-9 w-9 place-items-center rounded-xl ${card.iconBg}`}>
                                            <Icon className="h-4 w-4" aria-hidden="true" />
                                        </span>
                                    </div>

                                    <div className="mt-3 flex items-baseline gap-2">
                                        <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                            {card.formatted}
                                        </p>
                                        {card.suffix && (
                                            <span className="text-xs font-medium text-slate-400">
                                                {card.suffix}
                                            </span>
                                        )}
                                    </div>

                                    {card.isProgress && (
                                        <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-primary transition-all duration-500"
                                                style={{ width: `${Math.min(card.value, 100)}%` }}
                                            />
                                        </div>
                                    )}

                                    <p className="mt-2 text-xs text-slate-500">
                                        {card.note}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    {/* Quick Menu */}
                    <div>
                        <div className="mb-3">
                            <h2 className="text-lg font-bold text-slate-900">
                                Menu Cepat
                            </h2>
                            <p className="text-xs text-slate-500">
                                Pintasan langsung ke modul pengelolaan utama
                            </p>
                        </div>

                        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                            {quickMenuItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.label}
                                        href={route(item.route)}
                                        className="group flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition duration-150 hover:border-primary/40 hover:shadow-sm hover:-translate-y-0.5"
                                    >
                                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.color}`}>
                                            <Icon className="h-5 w-5" aria-hidden="true" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between">
                                                <h3 className="text-sm font-bold text-slate-900 group-hover:text-primary transition-colors">
                                                    {item.label}
                                                </h3>
                                                <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-primary transition-colors" />
                                            </div>
                                            <p className="mt-0.5 text-xs text-slate-500 leading-snug">
                                                {item.desc}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    {/* Election Results or Status Overview */}
                    {selectedPeriod ? (
                        <Card
                            title="Ringkasan Hasil Pemira"
                            description={`Periode: ${selectedPeriod.nama} (${selectedPeriod.status})`}
                            action={
                                statistics.resultsReady && (
                                    <Link
                                        href={route('admin.results.index', { periode_id: selectedPeriod.id })}
                                        className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                                    >
                                        <span>Lihat detail hasil</span>
                                        <ChevronRight className="h-3.5 w-3.5" />
                                    </Link>
                                )
                            }
                        >
                            {!statistics.resultsReady ? (
                                <EmptyState
                                    icon={Vote}
                                    title="Hasil Ditahan Hingga Finalisasi"
                                    description="Perolehan suara dienkripsi dan disembunyikan sampai seluruh proses pemungutan suara selesai dan status periode diubah menjadi FINALIZE."
                                    compact
                                />
                            ) : results.length === 0 ? (
                                <EmptyState
                                    icon={Award}
                                    title="Belum Ada Hasil Suara"
                                    description="Belum ada data perolehan suara sah yang tercatat pada periode ini."
                                    compact
                                />
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {results.map((category) => (
                                        <div key={category.id} className="py-4 first:pt-0 last:pb-0">
                                            <div className="flex items-center justify-between mb-3">
                                                <div>
                                                    <h4 className="font-bold text-sm text-slate-900">
                                                        {category.nama.replaceAll('_', ' ')}
                                                    </h4>
                                                    <p className="text-xs text-slate-500">
                                                        Total suara sah: {numberFormat.format(category.totalVotes)}
                                                    </p>
                                                </div>
                                                {category.winner && (
                                                    <Badge tone="success" dot>
                                                        Unggul: Paslon {category.winner.nomorUrut}
                                                    </Badge>
                                                )}
                                            </div>

                                            <div className="space-y-2.5">
                                                {category.candidates.map((cand) => (
                                                    <div key={cand.id} className="text-xs">
                                                        <div className="flex justify-between items-center mb-1">
                                                            <span className="font-medium text-slate-700">
                                                                #{cand.nomorUrut} {cand.namaPaslon}
                                                            </span>
                                                            <span className="font-bold text-slate-900">
                                                                {numberFormat.format(cand.votes)} suara ({cand.percentage}%)
                                                            </span>
                                                        </div>
                                                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                                            <div
                                                                className="h-full rounded-full bg-primary"
                                                                style={{ width: `${cand.percentage}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    ) : (
                        <Card>
                            <EmptyState
                                icon={Calendar}
                                title="Belum Ada Periode Aktif"
                                description={
                                    isSuperAdmin
                                        ? 'Pilih periode di atas atau buat periode baru di modul Kelola Pemira untuk memulai.'
                                        : 'Akun Anda belum ditugaskan pada periode Pemira manapun. Silakan hubungi Super Admin untuk penugasan periode.'
                                }
                                actionLabel={isSuperAdmin ? 'Kelola Pemira' : null}
                                actionHref={isSuperAdmin ? route('admin.periods.index') : null}
                                actionIcon={Calendar}
                            />
                        </Card>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
