import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';

const statusLabels = { ACTIVE: 'Aktif', INACTIVE: 'Nonaktif' };

export default function Index({ periods, selectedPeriod, enrollments, filters }) {
    const { auth, flash } = usePage().props;
    const [search, setSearch] = useState(filters.search ?? '');
    const importForm = useForm({ periode_id: selectedPeriod?.id ?? '', file: null });
    const canManage = selectedPeriod?.status === 'DRAFT';

    const selectPeriod = (event) => {
        router.get(route('admin.dpt.index'), { periode_id: event.target.value, search }, {
            preserveState: true,
            preserveScroll: true,
        });
        importForm.setData('periode_id', event.target.value);
    };

    const updateSearch = (event) => {
        const value = event.target.value;
        setSearch(value);
        router.get(route('admin.dpt.index'), { periode_id: selectedPeriod?.id, search: value }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const submitImport = (event) => {
        event.preventDefault();
        importForm.post(route('admin.dpt.import'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => importForm.reset('file'),
        });
    };

    const toggleStatus = (enrollment) => {
        const nextStatus = enrollment.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        router.patch(route('admin.dpt.status', enrollment.id), {
            periode_id: selectedPeriod.id,
            status: nextStatus,
        }, { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout user={auth.user} header={<h2 className="text-xl font-semibold text-gray-800">Manajemen DPT</h2>}>
            <Head title="Manajemen DPT" />
            <div className="py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {flash?.success && <div className="border-l-4 border-green-600 bg-green-50 px-4 py-3 text-sm font-medium text-green-900">{flash.success}</div>}

                    <section className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200">
                        <div className="flex flex-col gap-5 border-b border-gray-200 p-6 lg:flex-row lg:items-end lg:justify-between">
                            <div className="min-w-0">
                                <p className="text-xs font-bold uppercase tracking-wider text-unusida-green">Super Admin</p>
                                <h1 className="mt-1 text-2xl font-bold text-gray-900">Daftar Pemilih Tetap</h1>
                                <p className="mt-1 text-sm text-gray-600">Enrolment DPT dikelola terpisah untuk setiap periode Pemira.</p>
                            </div>
                            <div className="flex flex-wrap items-end gap-3">
                                <div className="min-w-52 flex-1 sm:flex-none">
                                    <InputLabel htmlFor="periode_id" value="Periode" />
                                    <select id="periode_id" value={selectedPeriod?.id ?? ''} onChange={selectPeriod} className="mt-1 block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-unusida-green focus:ring-unusida-green">
                                        <option value="" disabled>Pilih periode</option>
                                        {periods.map((period) => <option key={period.id} value={period.id}>{period.nama} ({period.status})</option>)}
                                    </select>
                                </div>
                                <Link href={route('admin.dpt.template')} className="inline-flex h-10 items-center border border-gray-300 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50">Unduh template CSV</Link>
                            </div>
                        </div>

                        {!selectedPeriod ? (
                            <div className="px-6 py-12 text-center text-sm text-gray-600">Buat periode Pemira terlebih dahulu untuk mengelola DPT.</div>
                        ) : (
                            <>
                                <div className="grid gap-6 border-b border-gray-200 bg-gray-50 p-6 lg:grid-cols-[1fr_auto]">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-3">
                                            <h2 className="font-semibold text-gray-900">{selectedPeriod.nama}</h2>
                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold ${canManage ? 'bg-amber-100 text-amber-900' : 'bg-gray-200 text-gray-700'}`}>{selectedPeriod.status}</span>
                                        </div>
                                        <p className="mt-1 text-sm text-gray-600">{canManage ? 'Impor dan perubahan status tersedia selama periode masih DRAFT.' : 'Daftar terkunci setelah periode dibuka.'}</p>
                                    </div>
                                    <form onSubmit={submitImport} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                        <input type="hidden" value={importForm.data.periode_id} />
                                        <div className="min-w-0">
                                            <InputLabel htmlFor="dpt-file" value="File Excel atau CSV" />
                                            <input id="dpt-file" type="file" accept=".csv,.txt,.xlsx,.xls" disabled={!canManage} onChange={(event) => importForm.setData('file', event.target.files?.[0] ?? null)} className="mt-1 block w-full max-w-sm text-sm text-gray-700 file:mr-3 file:border-0 file:bg-green-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-unusida-green disabled:opacity-50" />
                                            <InputError message={importForm.errors.file} className="mt-1" />
                                        </div>
                                        <button disabled={!canManage || importForm.processing || !importForm.data.file} className="h-10 bg-unusida-green px-4 text-sm font-semibold text-white hover:bg-unusida-green-dark disabled:cursor-not-allowed disabled:opacity-50">
                                            {importForm.processing ? 'Mengimpor...' : 'Import DPT'}
                                        </button>
                                    </form>
                                    <InputError message={importForm.errors.periode_id} />
                                    <p className="text-xs leading-5 text-gray-500 lg:col-span-2">Kolom wajib: NIM, Nama, Prodi. Email opsional. NIM yang telah ada akan dipakai tanpa menimpa profil master. Maksimal 10.000 baris.</p>
                                </div>

                                <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                                    <input value={search} onChange={updateSearch} placeholder="Cari nama atau NIM" className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-unusida-green focus:ring-unusida-green sm:max-w-sm" />
                                    <p className="text-sm text-gray-600">{enrollments.total} enrolment</p>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-white">
                                            <tr>{['NIM', 'Nama', 'Email', 'Program Studi', 'DPT', ''].map((heading, index) => <th key={`${heading}-${index}`} className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">{heading}</th>)}</tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {enrollments.data.map((enrollment) => (
                                                <tr key={enrollment.id}>
                                                    <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-gray-900">{enrollment.voter.nim}</td>
                                                    <td className="px-5 py-4 text-sm text-gray-800">{enrollment.voter.nama}</td>
                                                    <td className="px-5 py-4 text-sm text-gray-600">{enrollment.voter.email || '—'}</td>
                                                    <td className="px-5 py-4 text-sm text-gray-600">{enrollment.voter.prodi?.nama_prodi}</td>
                                                    <td className="px-5 py-4"><span className={`inline-flex px-2 py-1 text-xs font-semibold ${enrollment.status === 'ACTIVE' ? 'bg-green-100 text-green-900' : 'bg-gray-100 text-gray-700'}`}>{statusLabels[enrollment.status]}</span></td>
                                                    <td className="whitespace-nowrap px-5 py-4 text-right">
                                                        {canManage && <button type="button" onClick={() => toggleStatus(enrollment)} className="text-sm font-semibold text-unusida-green hover:text-unusida-green-dark">{enrollment.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}</button>}
                                                    </td>
                                                </tr>
                                            ))}
                                            {enrollments.data.length === 0 && <tr><td colSpan="6" className="px-5 py-12 text-center text-sm text-gray-500">Belum ada enrolment DPT untuk periode ini.</td></tr>}
                                        </tbody>
                                    </table>
                                </div>
                                {enrollments.links.length > 3 && <nav className="flex flex-wrap gap-1 border-t border-gray-100 p-4">{enrollments.links.map((link, index) => link.url ? <Link key={index} href={link.url} preserveScroll className={`border px-3 py-1.5 text-sm ${link.active ? 'border-unusida-green bg-unusida-green text-white' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`} dangerouslySetInnerHTML={{ __html: link.label }} /> : <span key={index} className="border border-gray-100 px-3 py-1.5 text-sm text-gray-400" dangerouslySetInnerHTML={{ __html: link.label }} />)}</nav>}
                            </>
                        )}
                    </section>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}