import { useEffect, useMemo, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import debounce from 'lodash/debounce';

const roleLabels = { admin_kpu: 'Admin KPU', bawaslu: 'Bawaslu', saksi: 'Saksi' };

export default function Index({ voters, prodis, filters }) {
    const { auth, flash } = usePage().props;
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [selectedVoter, setSelectedVoter] = useState(null);
    const [search, setSearch] = useState(filters.search ?? '');
    const [selectedProdi, setSelectedProdi] = useState(filters.prodi ?? '');
    const createForm = useForm({ nim: '', nama: '', email: '', prodi_id: '' });
    const importForm = useForm({ file: null });
    const promoteForm = useForm({ role: 'admin_kpu' });

    const debouncedSearch = useMemo(
        () => debounce((searchValue, prodiValue) => {
            const query = {};

            if (searchValue) query.search = searchValue;
            if (prodiValue) query.prodi = prodiValue;

            router.get(route('admin.voters.index'), query, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 300),
        [],
    );

    useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

    const handleSearch = (event) => {
        const value = event.target.value;
        setSearch(value);
        debouncedSearch(value, selectedProdi);
    };

    const handleProdiFilter = (event) => {
        const value = event.target.value;
        setSelectedProdi(value);
        debouncedSearch.cancel();

        const query = {};
        if (search) query.search = search;
        if (value) query.prodi = value;

        router.get(route('admin.voters.index'), query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const submitCreate = (event) => {
        event.preventDefault();
        createForm.post(route('admin.voters.store'), {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setShowCreateModal(false);
            },
        });
    };

    const openPromoteModal = (voter) => {
        setSelectedVoter(voter);
        promoteForm.reset();
        promoteForm.clearErrors();
    };

    const submitImport = (event) => {
        event.preventDefault();
        importForm.post(route('admin.voters.import'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                importForm.reset();
                setShowImportModal(false);
            },
        });
    };

    const submitPromotion = (event) => {
        event.preventDefault();
        promoteForm.post(route('admin.voters.promote', selectedVoter.id), {
            preserveScroll: true,
            onSuccess: () => setSelectedVoter(null),
        });
    };

    const demote = (voter) => {
        if (!window.confirm(`Copot ${voter.nama} dari kepanitiaan? Akun voter NIM tetap aktif.`)) return;
        router.delete(route('admin.voters.demote', voter.id), {}, { preserveScroll: true });
    };

    const resetPassword = (voter) => {
        if (!window.confirm(`Reset password voter ${voter.nama} menjadi NIM ${voter.nim}?`)) return;
        router.post(route('admin.voters.reset-password', voter.id), {}, { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout user={auth.user} header={<h2 className="text-xl font-semibold text-gray-800">DPT & Panitia</h2>}>
            <Head title="DPT & Panitia" />

            <div className="py-8"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {flash?.success && <div className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{flash.success}</div>}
                {flash?.adminCredentials && <div className="mb-6 rounded-xl border border-unusida-yellow bg-yellow-50 p-4 text-sm text-gray-800"><p className="font-bold text-unusida-green-dark">Simpan kredensial akun panitia ini sekarang.</p><p className="mt-1">Email: <span className="font-semibold">{flash.adminCredentials.email}</span></p><p>Password sementara: <span className="font-mono font-bold">{flash.adminCredentials.password}</span></p><p className="mt-1 text-xs text-gray-600">Password hanya ditampilkan sekali dan digunakan untuk login di /admin/login.</p></div>}

                <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
                    <div className="flex flex-col gap-4 border-b border-gray-200 p-6 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold uppercase tracking-wider text-unusida-green">Super Admin</p><h1 className="mt-1 text-xl font-bold text-gray-900">Daftar Pemilih Tetap & Panitia</h1><p className="mt-1 text-sm text-gray-600">Akun voter memakai NIM, sedangkan panitia memakai akun email terpisah.</p></div><div className="flex flex-wrap gap-3"><button type="button" onClick={() => setShowImportModal(true)} className="rounded-lg border border-unusida-yellow bg-yellow-50 px-4 py-2 text-sm font-semibold text-unusida-green-dark hover:bg-unusida-yellow">📁 Import CSV</button><button type="button" onClick={() => setShowCreateModal(true)} className="rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white hover:bg-unusida-green-dark">+ Tambah DPT</button></div></div>
                    <div className="flex flex-col gap-3 border-b border-gray-100 bg-gray-50 p-4 sm:flex-row sm:items-center"><TextInput value={search} placeholder="Cari Nama / NIM..." className="block w-full sm:max-w-md focus:border-unusida-green focus:ring-unusida-green" onChange={handleSearch} /><select value={selectedProdi} onChange={handleProdiFilter} className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-unusida-green focus:ring-unusida-green sm:max-w-xs"><option value="">Semua Prodi</option>{prodis.map((prodi) => <option key={prodi.id} value={prodi.id}>{prodi.nama_prodi}</option>)}</select></div>
                    <div className="overflow-x-auto"><table className="min-w-full divide-y divide-gray-200"><thead className="bg-gray-50"><tr>{['NIM', 'Nama', 'Email', 'Status Panitia', 'Aksi'].map((heading) => <th key={heading} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{heading}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">{voters.data.map((voter) => { const account = voter.admin_account; return <tr key={voter.id}><td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">{voter.nim}</td><td className="whitespace-nowrap px-6 py-4 text-sm text-gray-700">{voter.nama}</td><td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">{voter.email}</td><td className="whitespace-nowrap px-6 py-4">{account ? <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-unusida-green-dark">{roleLabels[account.role]}</span> : <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">Bukan Panitia</span>}</td><td className="whitespace-nowrap px-6 py-4"><div className="flex items-center gap-3">{account ? <button type="button" onClick={() => demote(voter)} className="text-sm font-semibold text-red-600 hover:text-red-800">Copot Panitia</button> : <button type="button" onClick={() => openPromoteModal(voter)} className="text-sm font-semibold text-unusida-green hover:text-unusida-green-dark">Jadikan Panitia</button>}<button type="button" onClick={() => resetPassword(voter)} className="text-sm font-semibold text-unusida-yellow hover:text-amber-700">Reset Password NIM</button></div></td></tr>; })}{voters.data.length === 0 && <tr><td colSpan="5" className="px-6 py-10 text-center text-sm text-gray-500">Belum ada data DPT.</td></tr>}</tbody></table></div>
                </section>
            </div></div>

            {showCreateModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4"><form onSubmit={submitCreate} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-bold text-gray-900">Tambah DPT</h2><p className="mt-1 text-sm text-gray-600">Password awal voter akan sama dengan NIM.</p><div className="mt-5 space-y-4"><div><InputLabel value="NIM" /><TextInput value={createForm.data.nim} className="mt-1 block w-full" onChange={(e) => createForm.setData('nim', e.target.value)} /><InputError message={createForm.errors.nim} className="mt-1" /></div><div><InputLabel value="Nama" /><TextInput value={createForm.data.nama} className="mt-1 block w-full" onChange={(e) => createForm.setData('nama', e.target.value)} /><InputError message={createForm.errors.nama} className="mt-1" /></div><div><InputLabel value="Email" /><TextInput type="email" value={createForm.data.email} className="mt-1 block w-full" onChange={(e) => createForm.setData('email', e.target.value)} /><InputError message={createForm.errors.email} className="mt-1" /></div><div><InputLabel value="Program Studi" /><select value={createForm.data.prodi_id} onChange={(e) => createForm.setData('prodi_id', e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-unusida-green focus:ring-unusida-green"><option value="">Pilih program studi</option>{prodis.map((prodi) => <option key={prodi.id} value={prodi.id}>{prodi.nama_prodi}</option>)}</select><InputError message={createForm.errors.prodi_id} className="mt-1" /></div></div><div className="mt-7 flex justify-end gap-3"><button type="button" onClick={() => { setShowCreateModal(false); createForm.reset(); createForm.clearErrors(); }} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Batal</button><button disabled={createForm.processing} className="rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white hover:bg-unusida-green-dark disabled:opacity-50">{createForm.processing ? 'Menyimpan...' : 'Simpan DPT'}</button></div></form></div>}
            {showImportModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4"><form onSubmit={submitImport} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-bold text-gray-900">Import Data DPT</h2><p className="mt-2 text-sm leading-6 text-gray-600">Unggah CSV dengan urutan kolom: <span className="font-semibold">NIM, Nama, Email, Prodi</span>. Baris header boleh disertakan. Prodi dapat berupa nama prodi atau ID prodi.</p><div className="mt-5"><InputLabel value="File CSV" /><input type="file" accept=".csv,text/csv" onChange={(event) => importForm.setData('file', event.target.files[0])} className="mt-1 block w-full text-sm text-gray-600 file:mr-4 file:rounded-md file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-unusida-green" /><InputError message={importForm.errors.file} className="mt-2" /></div><div className="mt-7 flex justify-end gap-3"><button type="button" onClick={() => { setShowImportModal(false); importForm.reset(); importForm.clearErrors(); }} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Batal</button><button disabled={importForm.processing || !importForm.data.file} className="rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white hover:bg-unusida-green-dark disabled:cursor-not-allowed disabled:opacity-50">{importForm.processing ? 'Mengimpor...' : 'Import Data'}</button></div></form></div>}
            {selectedVoter && <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4"><form onSubmit={submitPromotion} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-bold text-gray-900">Jadikan Panitia</h2><p className="mt-2 text-sm text-gray-600">Akun admin terpisah akan dibuat untuk <span className="font-semibold">{selectedVoter.nama}</span> menggunakan email <span className="font-semibold">{selectedVoter.email}</span>.</p><div className="mt-5"><InputLabel value="Jabatan Panitia" /><select value={promoteForm.data.role} onChange={(e) => promoteForm.setData('role', e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-unusida-green focus:ring-unusida-green"><option value="admin_kpu">Admin KPU</option><option value="bawaslu">Bawaslu</option><option value="saksi">Saksi</option></select><InputError message={promoteForm.errors.role} className="mt-1" /></div><div className="mt-7 flex justify-end gap-3"><button type="button" onClick={() => setSelectedVoter(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Batal</button><button disabled={promoteForm.processing} className="rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white hover:bg-unusida-green-dark">{promoteForm.processing ? 'Membuat...' : 'Buat Akun Panitia'}</button></div></form></div>}
        </AuthenticatedLayout>
    );
}
