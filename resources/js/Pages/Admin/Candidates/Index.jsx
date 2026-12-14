import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import EmptyState from '@/Components/EmptyState';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Plus, Users, Edit2, Trash2, CheckCircle2 } from 'lucide-react';
import { formatCategoryLabel } from './Form';

export default function Index({ candidates = [], canCreateCandidate }) {
    const { auth, flash } = usePage().props;

    const destroyCandidate = (candidate) => {
        if (!window.confirm(`Hapus pasangan calon ${candidate.nama_paslon}?`)) return;

        router.delete(route('admin.candidates.destroy', candidate.id), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    Kelola Kandidat Paslon
                </h1>
            }
        >
            <Head title="Kelola Kandidat Paslon" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {flash?.success && (
                        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    <Card noPadding>
                        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                                    Kontestasi
                                </span>
                                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                                    Daftar Pasangan Calon
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Kelola kandidat yang akan tampil pada surat suara pemilih.
                                </p>
                            </div>

                            {canCreateCandidate && (
                                <Button href={route('admin.candidates.create')} variant="primary" size="sm" icon={Plus}>
                                    Tambah Paslon
                                </Button>
                            )}
                        </div>

                        {candidates.length === 0 ? (
                            <EmptyState
                                icon={Users}
                                title="Belum Ada Kandidat"
                                description="Belum ada pasangan calon yang didaftarkan untuk periode Pemira ini."
                                actionLabel={canCreateCandidate ? 'Tambah Paslon Sekarang' : null}
                                actionHref={canCreateCandidate ? route('admin.candidates.create') : null}
                                actionIcon={Plus}
                            />
                        ) : (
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
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Kategori
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Periode
                                            </th>
                                            <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {candidates.map((cand) => (
                                            <tr
                                                key={cand.id}
                                                className="transition hover:bg-slate-50/50"
                                            >
                                                <td className="px-5 py-4 text-center">
                                                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-sm font-black text-primary">
                                                        {cand.nomor_urut}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <img
                                                            src={
                                                                cand.foto
                                                                    ? `/storage/${cand.foto}`
                                                                    : 'https://placehold.co/80x80?text=Paslon'
                                                            }
                                                            alt={cand.nama_paslon}
                                                            className="h-12 w-12 rounded-xl object-cover border border-slate-200"
                                                            onError={(e) => {
                                                                e.currentTarget.src =
                                                                    'https://placehold.co/80x80?text=Paslon';
                                                            }}
                                                        />
                                                        <div>
                                                            <p className="font-bold text-slate-900 text-sm">
                                                                {cand.nama_paslon}
                                                            </p>
                                                            {cand.visi && (
                                                                <p className="mt-0.5 text-xs text-slate-400 line-clamp-1 max-w-sm">
                                                                    "{cand.visi}"
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 text-xs font-semibold text-slate-700">
                                                    <div className="flex flex-col items-start gap-1.5">
                                                        <Badge tone="primary">
                                                            {formatCategoryLabel(cand.kategori?.nama)}
                                                        </Badge>
                                                        {cand.kategori?.nama === 'BEM_FAKULTAS' &&
                                                            cand.fakultas?.nama_fakultas && (
                                                                <Badge tone="info">
                                                                    {cand.fakultas.nama_fakultas}
                                                                </Badge>
                                                            )}
                                                        {cand.kategori?.nama === 'HIMA_PRODI' && (
                                                            <div className="flex flex-wrap items-center gap-1">
                                                                {cand.prodi?.nama_prodi && (
                                                                    <Badge tone="info">
                                                                        {cand.prodi.nama_prodi}
                                                                    </Badge>
                                                                )}
                                                                {(cand.fakultas?.nama_fakultas ||
                                                                    cand.prodi?.fakultas?.nama_fakultas) && (
                                                                    <Badge tone="neutral">
                                                                        {cand.fakultas?.nama_fakultas ??
                                                                            cand.prodi?.fakultas?.nama_fakultas}
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 text-xs text-slate-600">
                                                    {cand.periode?.nama}
                                                </td>
                                                <td className="px-5 py-4 text-right">
                                                    {cand.periode?.status === 'DRAFT' && (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Link
                                                                href={route('admin.candidates.edit', cand.id)}
                                                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-primary transition"
                                                                title="Edit paslon"
                                                            >
                                                                <Edit2 className="h-4 w-4" />
                                                            </Link>
                                                            <button
                                                                type="button"
                                                                onClick={() => destroyCandidate(cand)}
                                                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                                                                title="Hapus paslon"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
