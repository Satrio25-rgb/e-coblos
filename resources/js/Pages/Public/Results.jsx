import { Head, Link, router } from '@inertiajs/react';

const numberFormat = new Intl.NumberFormat('id-ID');

export default function Results({ periods = [], selectedPeriod, results = [] }) {
    const selectPeriod = (event) => {
        router.get(route('public.results.index'), { periode_id: event.target.value }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title={selectedPeriod ? `Hasil ${selectedPeriod.nama}` : 'Hasil Pemira'} />
            <main className="min-h-screen bg-slate-50 text-slate-900">
                <header className="border-b border-slate-200 bg-white">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
                        <div>
                            <p className="text-xs font-bold uppercase text-emerald-700">E-Coblos · UNUSIDA</p>
                            <p className="mt-1 text-sm text-slate-600">Arsip hasil resmi Pemira</p>
                        </div>
                        <Link href={route('home')} className="text-sm font-semibold text-slate-700 hover:text-emerald-800">Beranda</Link>
                    </div>
                </header>

                <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                    <section className="flex flex-col gap-5 border-b border-slate-300 pb-6 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold uppercase text-emerald-700">Hasil dipublikasikan</p>
                            <h1 className="mt-1 text-3xl font-bold">Hasil Pemira</h1>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Rekapitulasi suara resmi disajikan per kategori dan pasangan calon. Tidak ada data yang menghubungkan pemilih dengan pilihannya.</p>
                        </div>
                        {periods.length > 1 && (
                            <div className="w-full sm:max-w-sm">
                                <label htmlFor="published-period" className="block text-sm font-medium text-slate-700">Periode</label>
                                <select id="published-period" value={selectedPeriod?.id ?? ''} onChange={selectPeriod} className="mt-1 block w-full rounded-md border-slate-300 text-sm shadow-sm focus:border-emerald-700 focus:ring-emerald-700">
                                    {periods.map((period) => <option key={period.id} value={period.id}>{period.nama}</option>)}
                                </select>
                            </div>
                        )}
                    </section>

                    {!selectedPeriod ? (
                        <section className="py-20 text-center">
                            <h2 className="text-lg font-semibold">Belum ada hasil yang dipublikasikan</h2>
                            <p className="mt-2 text-sm text-slate-600">Arsip hasil akan tersedia setelah proses Pemira selesai.</p>
                        </section>
                    ) : results.length === 0 ? (
                        <section className="py-20 text-center">
                            <h2 className="text-lg font-semibold">Tidak ada kandidat pada periode ini</h2>
                            <p className="mt-2 text-sm text-slate-600">Periode {selectedPeriod.nama} telah dipublikasikan tanpa data kandidat.</p>
                        </section>
                    ) : (
                        <div className="mt-7 space-y-5">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h2 className="text-xl font-bold">{selectedPeriod.nama}</h2>
                                <span className="text-sm text-slate-600">Hasil final</span>
                            </div>
                            {results.map((category) => (
                                <section key={category.id} className="border border-slate-200 bg-white">
                                    <div className="flex flex-col gap-1 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                                        <div>
                                            <h3 className="font-semibold">{category.nama.replaceAll('_', ' ')}</h3>
                                            <p className="mt-1 text-sm text-slate-500">{category.level || 'Kategori'} · {numberFormat.format(category.totalVotes)} suara sah</p>
                                        </div>
                                        {category.winner && <p className="text-sm font-semibold text-emerald-800">Perolehan tertinggi: {category.winner.namaPaslon}</p>}
                                        {category.isTie && <p className="text-sm font-semibold text-amber-800">Seri pada perolehan tertinggi</p>}
                                    </div>
                                    <div className="divide-y divide-slate-100">
                                        {category.candidates.map((candidate) => (
                                            <article key={candidate.id} className="grid gap-4 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                                                <div className="min-w-0">
                                                    <p className="font-medium">{candidate.nomorUrut}. {candidate.namaPaslon}</p>
                                                    <div className="mt-2 h-2 bg-slate-100" role="progressbar" aria-label={`Perolehan ${candidate.namaPaslon}`} aria-valuenow={candidate.percentage} aria-valuemin="0" aria-valuemax="100">
                                                        <div className="h-full bg-emerald-700" style={{ width: `${candidate.percentage}%` }} />
                                                    </div>
                                                </div>
                                                <p className="whitespace-nowrap text-sm font-semibold text-slate-800">{numberFormat.format(candidate.votes)} suara · {candidate.percentage}%</p>
                                            </article>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}