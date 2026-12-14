import { Head, Link, router } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import Button from '@/Components/Button';
import EmptyState from '@/Components/EmptyState';
import Logo from '@/Components/Logo';
import { Award, ArrowLeft, Calendar, Vote, CheckCircle2 } from 'lucide-react';

const numberFormat = new Intl.NumberFormat('id-ID');

export default function Results({ periods = [], selectedPeriod, results = [] }) {
    const selectPeriod = (event) => {
        router.get(
            route('public.results.index'),
            { periode_id: event.target.value },
            {
                preserveState: true,
                preserveScroll: true,
            }
        );
    };

    return (
        <div className="min-h-screen bg-canvas font-sans text-slate-800">
            <Head
                title={
                    selectedPeriod
                        ? `Hasil ${selectedPeriod.nama} - E-Coblos UNUSIDA`
                        : 'Hasil Pemira - E-Coblos UNUSIDA'
                }
            />

            {/* Public Header */}
            <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
                <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="flex items-center">
                        <Logo className="h-8 w-auto sm:h-9" showText />
                    </Link>

                    <Button href="/" variant="secondary" size="sm" icon={ArrowLeft}>
                        Kembali ke Beranda
                    </Button>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
                {/* Title Banner */}
                <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                            Publikasi Resmi
                        </span>
                        <h1 className="mt-0.5 text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                            Hasil Rekapitulasi Pemira
                        </h1>
                        <p className="mt-1 text-xs sm:text-sm text-slate-500">
                            Arsip perolehan suara sah hasil pemilihan umum raya mahasiswa UNUSIDA.
                        </p>
                    </div>

                    {periods.length > 1 && (
                        <div className="w-full sm:max-w-xs">
                            <label
                                htmlFor="published-period"
                                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
                            >
                                Periode Pemira:
                            </label>
                            <select
                                id="published-period"
                                value={selectedPeriod?.id ?? ''}
                                onChange={selectPeriod}
                                className="block w-full rounded-xl border-slate-300 text-xs sm:text-sm font-semibold shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                            >
                                {periods.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.nama}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {!selectedPeriod ? (
                    <Card className="p-8">
                        <EmptyState
                            icon={Calendar}
                            title="Belum Ada Hasil yang Dipublikasikan"
                            description="Arsip perolehan suara akan tersedia setelah seluruh tahapan Pemira selesai dan hasil resmi diumumkan oleh KPU."
                            actionLabel="Kembali ke Beranda"
                            actionHref="/"
                            actionIcon={ArrowLeft}
                        />
                    </Card>
                ) : results.length === 0 ? (
                    <Card className="p-8">
                        <EmptyState
                            icon={Award}
                            title="Tidak Ada Data Kandidat"
                            description={`Periode ${selectedPeriod.nama} telah ditutup namun tidak ada data suara paslon.`}
                        />
                    </Card>
                ) : (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-primary">
                                    <Award className="h-4 w-4" />
                                </span>
                                <h2 className="text-lg font-bold text-slate-900">
                                    {selectedPeriod.nama}
                                </h2>
                            </div>
                            <Badge tone="success" dot>
                                Hasil Final Resmi
                            </Badge>
                        </div>

                        {results.map((category) => (
                            <Card key={category.id} noPadding>
                                <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <h3 className="font-bold text-base text-slate-900">
                                            {category.nama.replaceAll('_', ' ')}
                                        </h3>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {category.level || 'Kategori'} •{' '}
                                            {numberFormat.format(category.totalVotes)} suara sah
                                        </p>
                                    </div>

                                    {category.winner ? (
                                        <Badge tone="success" dot>
                                            Pemenang: Paslon {category.winner.nomorUrut} ({category.winner.namaPaslon})
                                        </Badge>
                                    ) : (
                                        <Badge tone="neutral">Rekapitulasi Suara</Badge>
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
                                                    Distribusi
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 bg-white">
                                            {category.candidates.map((cand) => (
                                                <tr key={cand.id} className="transition hover:bg-slate-50/50">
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
                                                                className="h-full rounded-full bg-primary"
                                                                style={{ width: `${cand.percentage}%` }}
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
            </main>

            <footer className="mt-16 border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
                <p className="font-bold text-slate-800">E-COBLOS UNUSIDA</p>
                <p className="mt-1 text-slate-400">Portal Hasil Pemilihan Umum Raya Mahasiswa</p>
            </footer>
        </div>
    );
}