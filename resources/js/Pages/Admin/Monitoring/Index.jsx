import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { Activity, Users, Vote, TrendingUp, Clock3, Lock } from 'lucide-react';

export default function Index({
    periods = [],
    selectedPeriod,
    resultsReady = false,
    canViewAudit = false,
    statistics = {},
    candidates = [],
    facultyParticipation = [],
    activity = [],
    lastLogin = [],
}) {
    const { auth } = usePage().props;
    const cards = [
        ['Total DPT', statistics.totalDpt, Users],
        ['Suara masuk', resultsReady ? statistics.votes : 'Ditahan', Vote],
        ['Partisipasi', `${statistics.participation ?? 0}%`, TrendingUp],
        ['Belum memilih', statistics.notVoted, Clock3],
    ];

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={<h1 className="text-xl font-extrabold text-slate-900">Monitoring Pemira</h1>}
        >
            <Head title="Monitoring Pemira" />
            <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm text-slate-500">Pemantauan operasional dan partisipasi</p>
                        <h2 className="text-2xl font-black text-primary">
                            {selectedPeriod?.nama ?? 'Belum ada periode'}
                        </h2>
                    </div>
                    <select
                        value={selectedPeriod?.id ?? ''}
                        onChange={(e) =>
                            router.get(
                                route('admin.monitoring.index'),
                                { periode_id: e.target.value },
                                { preserveState: true }
                            )
                        }
                        className="rounded-xl border-slate-300"
                    >
                        {periods.length === 0 && <option value="">Belum ada periode</option>}
                        {periods.map((period) => (
                            <option key={period.id} value={period.id}>
                                {period.nama} · {period.status}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {cards.map(([label, value, Icon]) => (
                        <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="flex justify-between">
                                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
                                <Icon className="h-5 w-5 text-secondary" />
                            </div>
                            <p className="mt-3 text-3xl font-black text-slate-900">{value ?? 0}</p>
                            {label === 'Partisipasi' && (
                                <div className="mt-3 h-2 rounded-full bg-slate-100">
                                    <div
                                        className="h-2 rounded-full bg-primary"
                                        style={{ width: `${Math.min(statistics.participation ?? 0, 100)}%` }}
                                    />
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <section className="rounded-2xl border bg-white p-5">
                        <h3 className="mb-4 font-bold text-slate-900">Suara berdasarkan kandidat</h3>
                        {!resultsReady ? (
                            <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                                <span>Perolehan suara per kandidat ditahan hingga periode berstatus FINALIZE.</span>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {candidates.map((c) => (
                                    <div key={c.id}>
                                        <div className="mb-1 flex justify-between text-sm">
                                            <span>
                                                #{c.nomor_urut} {c.nama_paslon}
                                            </span>
                                            <b>{c.votes_count} suara</b>
                                        </div>
                                        <div className="h-2 rounded-full bg-slate-100">
                                            <div
                                                className="h-2 rounded-full bg-secondary"
                                                style={{
                                                    width: `${
                                                        statistics.votes
                                                            ? Math.min((c.votes_count * 100) / statistics.votes, 100)
                                                            : 0
                                                    }%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                                {!candidates.length && (
                                    <p className="text-sm text-slate-500">Belum ada kandidat.</p>
                                )}
                            </div>
                        )}
                    </section>

                    <section className="rounded-2xl border bg-white p-5">
                        <h3 className="mb-4 font-bold text-slate-900">Partisipasi fakultas / program studi</h3>
                        <div className="max-h-72 space-y-3 overflow-auto">
                            {facultyParticipation.map((row, i) => (
                                <div key={i} className="flex items-center justify-between border-b pb-2 text-sm">
                                    <span>
                                        {row.nama_fakultas} · {row.nama_prodi}
                                    </span>
                                    <b>{row.voters_count} pemilih aktif</b>
                                </div>
                            ))}
                            {!facultyParticipation.length && (
                                <p className="text-sm text-slate-500">Data partisipasi belum tersedia.</p>
                            )}
                        </div>
                    </section>

                    {canViewAudit && (
                        <>
                            <section className="rounded-2xl border bg-white p-5">
                                <h3 className="mb-4 flex items-center gap-2 font-bold">
                                    <Activity className="h-4 w-4 text-secondary" /> Audit terbaru
                                </h3>
                                <div className="space-y-3">
                                    {activity.map((log) => (
                                        <div key={log.id} className="border-b pb-2 text-sm">
                                            <b>{log.action}</b>
                                            <span className="text-slate-500">
                                                {' '}
                                                · {log.module} · {log.user?.name ?? 'System'}
                                            </span>
                                            <p className="text-xs text-slate-400">{log.created_at}</p>
                                        </div>
                                    ))}
                                    {!activity.length && (
                                        <p className="text-sm text-slate-500">Belum ada catatan audit.</p>
                                    )}
                                </div>
                            </section>

                            <section className="rounded-2xl border bg-white p-5">
                                <h3 className="mb-4 font-bold text-slate-900">Login terakhir</h3>
                                <div className="space-y-3">
                                    {lastLogin.map((log) => (
                                        <div key={log.id} className="border-b pb-2 text-sm">
                                            <b>{log.status}</b>
                                            <span className="text-slate-500"> · {log.login_at}</span>
                                        </div>
                                    ))}
                                    {!lastLogin.length && (
                                        <p className="text-sm text-slate-500">Belum ada catatan login.</p>
                                    )}
                                </div>
                            </section>
                        </>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
