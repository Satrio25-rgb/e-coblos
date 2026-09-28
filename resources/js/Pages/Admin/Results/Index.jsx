import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';

const statusLabels = {
    DRAFT: 'Persiapan',
    OPEN: 'Voting berlangsung',
    CLOSE: 'Menunggu finalisasi',
    FINALIZE: 'Final',
    PUBLISHED: 'Dipublikasikan',
};

const numberFormat = new Intl.NumberFormat('id-ID');

export default function Index({ periods = [], selectedPeriod, resultsReady, results = [], canExport }) {
    const { auth } = usePage().props;

    const selectPeriod = (event) => {
        router.get(route('admin.results.index'), { periode_id: event.target.value }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout user={auth.user} header={<h2 className="text-xl font-semibold text-gray-800">Monitoring Hasil</h2>}>
            <Head title="Monitoring Hasil Pemira" />
            <div className="py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <section className="flex flex-col gap-5 border-b border-gray-300 pb-6 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold uppercase text-unusida-green">Rekapitulasi anonim</p>
                            <h1 className="mt-1 text-2xl font-bold text-gray-900">Hasil Pemira</h1>
                            <p className="mt-1 text-sm text-gray-600">Hasil ditampilkan sebagai agregat kandidat dan kategori, tanpa data pemilih.</p>
                        </div>
                        <div className="w-full sm:max-w-sm">
                            <label htmlFor="result-period" className="block text-sm font-medium text-gray-700">Periode Pemira</label>
                            <select id="result-period" value={selectedPeriod?.id ?? ''} onChange={selectPeriod} className="mt-1 block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-unusida-green focus:ring-unusida-green">
                                {periods.length === 0 && <option value="">Belum ada periode</option>}
                                {periods.map((period) => <option key={period.id} value={period.id}>{period.nama} · {period.status}</option>)}
                            </select>
                        </div>
                    </section>

                    {!selectedPeriod ? (
                        <div className="bg-white px-6 py-14 text-center text-sm text-gray-600 ring-1 ring-gray-200">Belum ada periode yang dapat dikelola.</div>
                    ) : (
                        <>
                            <section className="flex flex-col gap-3 border-l-4 border-unusida-green bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="font-semibold text-gray-900">{selectedPeriod.nama}</h2>
                                    <p className="mt-1 text-sm text-gray-600">Status lifecycle: {statusLabels[selectedPeriod.status] ?? selectedPeriod.status}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-4">
                                    {resultsReady && canExport && <a href={route('admin.results.export', { periode_id: selectedPeriod.id })} className="text-sm font-semibold text-gray-700 underline">Unduh CSV</a>}
                                    {selectedPeriod.status === 'PUBLISHED' && <a href={route('public.results.index', { periode_id: selectedPeriod.id })} className="text-sm font-semibold text-unusida-green hover:text-unusida-green-dark">Buka hasil publik</a>}
                                </div>
                            </section>

                            {!resultsReady ? (
                                <section className="border border-amber-300 bg-amber-50 px-5 py-5 text-sm text-amber-950">
                                    <h2 className="font-semibold">Hasil belum tersedia</h2>
                                    <p className="mt-1 leading-6">Perolehan suara baru dapat dibuka setelah periode mencapai status FINALIZE. Saat ini hanya data partisipasi yang tersedia di dashboard monitoring.</p>
                                </section>
                            ) : results.length === 0 ? (
                                <section className="bg-white px-5 py-12 text-center text-sm text-gray-600 ring-1 ring-gray-200">Tidak ada kandidat pada periode ini.</section>
                            ) : (
                                <div className="space-y-5">
                                    {results.map((category) => (
                                        <section key={category.id} className="bg-white shadow-sm ring-1 ring-gray-200">
                                            <div className="flex flex-col gap-1 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                                                <div>
                                                    <h2 className="font-semibold text-gray-900">{category.nama.replaceAll('_', ' ')}</h2>
                                                    <p className="mt-1 text-sm text-gray-500">{category.level || 'Kategori'} · {numberFormat.format(category.totalVotes)} suara sah tercatat</p>
                                                </div>
                                                {category.winner ? (
                                                    <p className="text-sm font-semibold text-unusida-green">Peringkat tertinggi: {category.winner.namaPaslon}</p>
                                                ) : category.isTie ? (
                                                    <p className="text-sm font-semibold text-amber-800">Seri pada perolehan tertinggi</p>
                                                ) : (
                                                    <p className="text-sm text-gray-500">Belum ada suara</p>
                                                )}
                                            </div>
                                            <div className="overflow-x-auto">
                                                <table className="min-w-full divide-y divide-gray-200">
                                                    <thead className="bg-gray-50">
                                                        <tr>{['Nomor', 'Pasangan calon', 'Suara', 'Persentase', 'Proporsi'].map((heading) => <th key={heading} className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">{heading}</th>)}</tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-100">
                                                        {category.candidates.map((candidate) => (
                                                            <tr key={candidate.id}>
                                                                <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-gray-900">{candidate.nomorUrut}</td>
                                                                <td className="min-w-48 px-5 py-4 text-sm text-gray-800">{candidate.namaPaslon}</td>
                                                                <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-gray-900">{numberFormat.format(candidate.votes)}</td>
                                                                <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-700">{candidate.percentage}%</td>
                                                                <td className="min-w-40 px-5 py-4"><div className="h-2 bg-gray-100"><div className="h-full bg-unusida-green" style={{ width: `${candidate.percentage}%` }} /></div></td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </section>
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