import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';

export default function Index({ candidates, canCreateCandidate }) {
    const { auth, flash } = usePage().props;

    const destroyCandidate = (candidate) => {
        if (!window.confirm(`Hapus ${candidate.nama_paslon}?`)) return;

        router.delete(route('admin.candidates.destroy', candidate.id), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout user={auth.user} header={<h2 className="text-xl font-semibold text-gray-800">Kelola Kandidat</h2>}>
            <Head title="Kelola Kandidat" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {flash?.success && <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{flash.success}</div>}

                    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
                        <div className="flex flex-col gap-4 border-b border-gray-200 p-6 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h1 className="text-xl font-bold text-gray-900">Daftar Paslon</h1>
                                <p className="mt-1 text-sm text-gray-600">Kelola kandidat yang tampil pada surat suara.</p>
                            </div>
                            {canCreateCandidate && <Link href={route('admin.candidates.create')} className="rounded-lg bg-indigo-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-indigo-700">+ Tambah Paslon</Link>}
                        </div>

                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-gray-500">Paslon</th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-gray-500">Kategori</th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-gray-500">Periode</th>
                                        <th className="px-6 py-3 text-center text-xs font-semibold uppercase text-gray-500">Nomor</th>
                                        <th className="px-6 py-3 text-right text-xs font-semibold uppercase text-gray-500">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {candidates.map((candidate) => (
                                        <tr key={candidate.id}>
                                            <td className="px-6 py-4"><div className="flex items-center gap-3"><img src={candidate.foto ? `/storage/${candidate.foto}` : 'https://placehold.co/80x80?text=Paslon'} alt={candidate.nama_paslon} className="h-12 w-12 rounded-lg object-cover" onError={(event) => { event.currentTarget.src = 'https://placehold.co/80x80?text=Paslon'; }} /><span className="font-semibold text-gray-900">{candidate.nama_paslon}</span></div></td>
                                            <td className="px-6 py-4 text-sm text-gray-600">{candidate.kategori.nama}</td>
                                            <td className="px-6 py-4 text-sm text-gray-600">{candidate.periode.nama}</td>
                                            <td className="px-6 py-4 text-center text-sm font-bold text-indigo-600">{candidate.nomor_urut}</td>
                                            <td className="px-6 py-4 text-right">{candidate.periode.status === 'DRAFT' && <><Link href={route('admin.candidates.edit', candidate.id)} className="mr-3 text-sm font-semibold text-indigo-600 hover:text-indigo-800">Edit</Link><button type="button" onClick={() => destroyCandidate(candidate)} className="text-sm font-semibold text-red-600 hover:text-red-800">Hapus</button></>}</td>
                                        </tr>
                                    ))}
                                    {candidates.length === 0 && <tr><td colSpan="5" className="px-6 py-10 text-center text-sm text-gray-500">Belum ada data kandidat.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
