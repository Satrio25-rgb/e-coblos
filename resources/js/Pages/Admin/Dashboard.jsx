import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';

const lifecycleLabels = {
    DRAFT: 'Persiapan',
    OPEN: 'Voting berlangsung',
    CLOSE: 'Voting ditutup',
    FINALIZE: 'Hasil final',
    PUBLISHED: 'Hasil dipublikasikan',
};

const numberFormat = new Intl.NumberFormat('id-ID');

export default function Dashboard({ periods = [], selectedPeriod, statistics, results = [] }) {
    const { auth } = usePage().props;
    const cards = [
        { label: 'DPT aktif', value: statistics.totalVoters, note: 'Pemilih terdaftar pada periode ini' },
        { label: 'Berpartisipasi', value: statistics.votedVoters, note: 'Pemilih unik yang telah mengirim surat suara' },
        { label: 'Tingkat partisipasi', value: `${statistics.turnoutRate}%`, note: 'Partisipan dibanding DPT aktif' },
        { label: 'Pasangan calon', value: statistics.totalCandidates, note: 'Seluruh kategori periode ini' },
    ];

    const selectPeriod = (event) => {
        router.get(route('admin.dashboard'), { periode_id: event.target.value }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={<h2 className="text-xl font-semibold leading-tight text-gray-800">Dashboard Monitoring</h2>}
        >
            <Head title="Dashboard Monitoring" />
            <div className="py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <section className="flex flex-col gap-5 border-b border-gray-300 pb-6 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold uppercase text-unusida-green">E-Coblos · Monitoring</p>
                            <h1 className="mt-1 text-2xl font-bold text-gray-900">Ringkasan Pemira</h1>
                            <p className="mt-1 text-sm text-gray-600">Partisipasi dipantau per periode; hasil baru tampil setelah finalisasi.</p>
                        </div>
                        <div className="w-full sm:max-w-sm">
                            <label htmlFor="dashboard-period" className="block text-sm font-medium text-gray-700">Periode Pemira</label>
                            <select id="dashboard-period" value={selectedPeriod?.id ?? ''} onChange={selectPeriod} className="mt-1 block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-unusida-green focus:ring-unusida-green">
                                {periods.length === 0 && <option value="">Belum ada periode</option>}
                                {periods.map((period) => <option key={period.id} value={period.id}>{period.nama} · {period.status}</option>)}
                            </select>
                        </div>
                    </section>

                    {!selectedPeriod ? (
                        <div className="bg-white px-6 py-14 text-center text-sm text-gray-600 ring-1 ring-gray-200">Belum ada periode yang dapat dipantau.</div>
                    ) : (
                        <>
                            <section className="flex flex-col gap-3 border-l-4 border-unusida-green bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="font-semibold text-gray-900">{selectedPeriod.nama}</h2>
                                    <p className="mt-1 text-sm text-gray-600">Status: {lifecycleLabels[selectedPeriod.status] ?? selectedPeriod.status}</p>
                                </div>
                                <div className="flex flex-wrap gap-3 text-sm">
                                    <Link href={route('admin.results.index', { periode_id: selectedPeriod.id })} className="font-semibold text-unusida-green hover:text-unusida-green-dark">Buka monitoring hasil</Link>
                                    {selectedPeriod.status === 'PUBLISHED' && <Link href={route('public.results.index', { periode_id: selectedPeriod.id })} className="font-semibold text-gray-700 underline">Lihat halaman publik</Link>}
                                </div>
                            </section>

                            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {cards.map((card) => (
                                    <article key={card.label} className="border-t-2 border-unusida-green bg-white p-5 shadow-sm ring-1 ring-gray-200">
                                        <p className="text-sm font-medium text-gray-600">{card.label}</p>
                                        <p className="mt-2 text-3xl font-bold text-gray-900">{typeof card.value === 'number' ? numberFormat.format(card.value) : card.value}</p>
                                        <p className="mt-2 text-xs leading-5 text-gray-500">{card.note}</p>
                                    </article>
                                ))}
                            </section>

                            <section className="bg-white shadow-sm ring-1 ring-gray-200">
                                <div className="flex flex-col gap-1 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                                    <h2 className="font-semibold text-gray-900">Hasil perolehan</h2>
                                    <p className="text-xs text-gray-500">{statistics.resultsReady ? `Total ${numberFormat.format(statistics.totalVotes)} suara tercatat` : 'Hasil ditahan sampai status FINALIZE.'}</p>
                                </div>
                                {!statistics.resultsReady ? (
                                    <p className="px-5 py-8 text-sm text-gray-600">Monitoring menampilkan partisipasi tanpa membuka pilihan suara sebelum finalisasi.</p>
                                ) : results.length === 0 ? (
                                    <p className="px-5 py-8 text-sm text-gray-600">Belum ada kandidat atau hasil untuk periode ini.</p>
                                ) : (
                                    <div className="divide-y divide-gray-200">
                                        {results.map((category) => (
                                            <div key={category.id} className="grid gap-4 px-5 py-5 lg:grid-cols-[minmax(12rem,0.7fr)_2fr]">
                                                <div>
                                                    <p className="font-semibold text-gray-900">{category.nama.replaceAll('_', ' ')}</p>
                                                    <p className="mt-1 text-sm text-gray-500">{numberFormat.format(category.totalVotes)} suara</p>
                                                </div>
                                                <div className="space-y-3">
                                                    {category.candidates.map((candidate) => (
                                                        <div key={candidate.id}>
                                                            <div className="flex justify-between gap-4 text-sm">
                                                                <span className="truncate text-gray-800">{candidate.nomorUrut}. {candidate.namaPaslon}</span>
                                                                <span className="shrink-0 font-semibold text-gray-900">{numberFormat.format(candidate.votes)} · {candidate.percentage}%</span>
                                                            </div>
                                                            <div className="mt-1 h-1.5 bg-gray-100" role="progressbar" aria-label={`Perolehan ${candidate.namaPaslon}`} aria-valuenow={candidate.percentage} aria-valuemin="0" aria-valuemax="100">
                                                                <div className="h-full bg-unusida-green" style={{ width: `${candidate.percentage}%` }} />
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}