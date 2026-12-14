import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import Button from '@/Components/Button';
import EmptyState from '@/Components/EmptyState';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Award,
    Download,
    ExternalLink,
    BarChart3,
    Vote,
    Calendar,
    CheckCircle2,
    Lock,
} from 'lucide-react';

const statusLabels = {
    DRAFT: 'Persiapan',
    OPEN: 'Voting Berlangsung',
    CLOSE: 'Menunggu Finalisasi',
    FINALIZE: 'Hasil Final',
    PUBLISHED: 'Dipublikasikan',
};

const statusTones = {
    DRAFT: 'neutral',
    OPEN: 'active',
    CLOSE: 'warning',
    FINALIZE: 'info',
    PUBLISHED: 'success',
};

const numberFormat = new Intl.NumberFormat('id-ID');

export default function Index({
    periods = [],
    selectedPeriod,
    resultsReady,
    results = [],
    canExport,
}) {
    const { auth } = usePage().props;
    const user = auth?.user ?? {};
    const role = user.role ?? user.role_name ?? user.effective_role;
    const isSuperAdmin = role === 'super_admin';

    const selectPeriod = (event) => {
        router.get(
            route('admin.results.index'),
            { periode_id: event.target.value },
            {
                preserveState: true,
                preserveScroll: true,
            }
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    Monitoring &amp; Rekapitulasi Hasil
                </h1>
            }
        >
            <Head title="Monitoring & Rekapitulasi Hasil Pemira" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Period Selector Bar */}
                    <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                                Rekapitulasi Anonim
                            </span>
                            <h2 className="mt-0.5 text-2xl font-black text-slate-900 tracking-tight">
                                Hasil Perolehan Suara
                            </h2>
                            <p className="mt-1 text-xs sm:text-sm text-slate-500">
                                Rekapitulasi suara resmi per kategori dan pasangan calon tanpa menghubungkan data pemilih.
                            </p>
                        </div>

                        <div className="w-full sm:max-w-xs">
                            <label
                                htmlFor="result-period"
                                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
                            >
                                Pilih Periode:
                            </label>
                            <select
                                id="result-period"
                                value={selectedPeriod?.id ?? ''}
                                onChange={selectPeriod}
                                className="block w-full rounded-xl border-slate-300 text-xs sm:text-sm font-semibold shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                            >
                                {periods.length === 0 && (
                                    <option value="">Belum ada periode</option>
                                )}
                                {periods.map((period) => (
                                    <option key={period.id} value={period.id}>
                                        {period.nama} ({period.status})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {!selectedPeriod ? (
                        <Card>
                            <EmptyState
                                icon={Calendar}
                                title="Belum Ada Periode Terpilih"
                                description={
                                    isSuperAdmin
                                        ? 'Pilih periode pemilihan di atas untuk memantau hasil suara paslon.'
                                        : 'Akun Anda belum ditugaskan pada periode Pemira manapun. Silakan hubungi Super Admin untuk penugasan periode.'
                                }
                                actionLabel={isSuperAdmin ? 'Kelola Periode' : null}
                                actionHref={isSuperAdmin ? route('admin.periods.index') : null}
                                actionIcon={Calendar}
                            />
                        </Card>
                    ) : (
                        <>
                            {/* Selected Period Status Banner */}
                            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-3">
                                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                                        <Award className="h-5 w-5" />
                                    </span>
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-base">
                                            {selectedPeriod.nama}
                                        </h3>
                                        <div className="mt-0.5 flex items-center gap-2">
                                            <span className="text-xs text-slate-500">Status:</span>
                                            <Badge
                                                tone={statusTones[selectedPeriod.status] ?? 'neutral'}
                                                dot
                                            >
                                                {statusLabels[selectedPeriod.status] ??
                                                    selectedPeriod.status}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5">
                                    {resultsReady && canExport && (
                                        <Button
                                            href={route('admin.results.export', {
                                                periode_id: selectedPeriod.id,
                                            })}
                                            download
                                            variant="secondary"
                                            size="sm"
                                            icon={Download}
                                        >
                                            Ekspor CSV
                                        </Button>
                                    )}

                                    {selectedPeriod.status === 'PUBLISHED' && (
                                        <Button
                                            href={route('public.results.index', {
                                                periode_id: selectedPeriod.id,
                                            })}
                                            variant="outline"
                                            size="sm"
                                            icon={ExternalLink}
                                        >
                                            Hasil Publik
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Results Status or Empty State or List */}
                            {!resultsReady ? (
                                <Card>
                                    <EmptyState
                                        icon={Lock}
                                        title="Hasil Suara Belum Dibuka"
                                        description="Perolehan suara paslon dirahasiakan dan dienkripsi hingga periode mencapai status FINALIZE. Saat ini Anda dapat memantau data partisipasi pemilih di dashboard."
                                        actionLabel="Buka Dashboard Monitoring"
                                        actionHref={route('admin.dashboard')}
                                        actionIcon={BarChart3}
                                    />
                                </Card>
                            ) : results.length === 0 ? (
                                <Card>
                                    <EmptyState
                                        icon={Vote}
                                        title="Tidak Ada Kandidat / Suara"
                                        description="Tidak ada data paslon atau surat suara yang tercatat pada periode ini."
                                    />
                                </Card>
                            ) : (
                                <div className="space-y-5">
                                    {results.map((category) => (
                                        <Card key={category.id} noPadding>
                                            <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                                                <div>
                                                    <h3 className="font-bold text-base text-slate-900">
                                                        {category.nama.replaceAll('_', ' ')}
                                                    </h3>
                                                    <p className="mt-0.5 text-xs text-slate-500">
                                                        {category.level || 'Kategori'} •{' '}
                                                        {numberFormat.format(category.totalVotes)}{' '}
                                                        suara sah tercatat
                                                    </p>
                                                </div>

                                                {category.winner ? (
                                                    <Badge tone="success" dot>
                                                        Perolehan Tertinggi: {category.winner.namaPaslon}
                                                    </Badge>
                                                ) : category.isTie ? (
                                                    <Badge tone="warning" dot>
                                                        Hasil Seri
                                                    </Badge>
                                                ) : (
                                                    <Badge tone="neutral">Belum Ada Suara</Badge>
                                                )}
                                            </div>

                                            <div className="overflow-x-auto">
                                                <table className="min-w-full divide-y divide-slate-100">
                                                    <thead className="bg-slate-50/75">
                                                        <tr>
                                                            <th className="px-5 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500 w-16">
                                                                No
                                                            </th>
                                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                                Pasangan Calon
                                                            </th>
                                                            <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                                                                Suara
                                                            </th>
                                                            <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                                                                Persentase
                                                            </th>
                                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500 min-w-[12rem]">
                                                                Grafik
                                                            </th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 bg-white">
                                                        {category.candidates.map((cand) => (
                                                            <tr
                                                                key={cand.id}
                                                                className="transition hover:bg-slate-50/50"
                                                            >
                                                                <td className="px-5 py-3.5 text-center">
                                                                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-black text-primary">
                                                                        {cand.nomorUrut}
                                                                    </span>
                                                                </td>
                                                                <td className="px-5 py-3.5 text-xs sm:text-sm font-bold text-slate-800">
                                                                    {cand.namaPaslon}
                                                                </td>
                                                                <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs sm:text-sm font-bold text-slate-900">
                                                                    {numberFormat.format(cand.votes)}
                                                                </td>
                                                                <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs sm:text-sm font-semibold text-slate-700">
                                                                    {cand.percentage}%
                                                                </td>
                                                                <td className="px-5 py-3.5">
                                                                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                                                        <div
                                                                            className="h-full rounded-full bg-primary transition-all duration-500"
                                                                            style={{
                                                                                width: `${cand.percentage}%`,
                                                                            }}
                                                                        />
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
