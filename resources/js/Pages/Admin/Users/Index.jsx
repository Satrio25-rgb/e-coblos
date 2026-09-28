import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import { Head, router, useForm, usePage } from '@inertiajs/react';

const roleLabels = {
    voter: 'Voter',
    admin_kpu: 'Admin KPU',
    saksi: 'Saksi',
    bawaslu: 'Bawaslu',
};

export default function Index({ voters, prodis }) {
    const { auth, flash } = usePage().props;
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedVoter, setSelectedVoter] = useState(null);
    const createForm = useForm({ nim: '', nama: '', email: '', prodi_id: '' });
    const roleForm = useForm({ role: 'voter' });

    const currentRole = (voter) => voter.admin_account?.role ?? 'voter';

    const submitCreate = (event) => {
        event.preventDefault();
        createForm.post(route('admin.users.store'), {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setShowCreateModal(false);
            },
        });
    };

    const openRoleModal = (voter) => {
        setSelectedVoter(voter);
        roleForm.setData('role', currentRole(voter));
        roleForm.clearErrors();
    };

    const submitRole = (event) => {
        event.preventDefault();
        roleForm.patch(route('admin.users.role', selectedVoter.id), {
            preserveScroll: true,
            onSuccess: () => setSelectedVoter(null),
        });
    };

    const resetPassword = (voter) => {
        if (!window.confirm(`Reset password ${voter.nama} menjadi NIM ${voter.nim}?`)) return;

        router.post(route('admin.users.reset-password', voter.id), {}, {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout user={auth.user} header={<h2 className="text-xl font-semibold text-gray-800">Manajemen Pengguna</h2>}>
            <Head title="Manajemen Pengguna" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {flash?.success && <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{flash.success}</div>}

                    <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
                        <div className="flex flex-col gap-4 border-b border-gray-200 p-6 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <p className="text-sm font-semibold uppercase tracking-wider text-unusida-green">Super Admin</p>
                                <h1 className="mt-1 text-xl font-bold text-gray-900">Data Pengguna</h1>
                                <p className="mt-1 text-sm text-gray-600">Tambah voter, tugaskan Admin KPU/Saksi, atau reset password ke NIM.</p>
                            </div>
                            <button type="button" onClick={() => setShowCreateModal(true)} className="rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-unusida-green-dark">+ Tambah Pengguna</button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {['NIM', 'Nama', 'Email', 'Prodi', 'Role', 'Aksi'].map((heading) => <th key={heading} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{heading}</th>)}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                    {voters.data.map((voter) => {
                                        const role = currentRole(voter);
                                        return (
                                            <tr key={voter.id}>
                                                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">{voter.nim}</td>
                                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-700">{voter.nama}</td>
                                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">{voter.email}</td>
                                                <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">{voter.prodi?.nama_prodi ?? '-'}</td>
                                                <td className="whitespace-nowrap px-6 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${role === 'voter' ? 'bg-gray-100 text-gray-700' : 'bg-green-100 text-unusida-green-dark'}`}>{roleLabels[role]}</span></td>
                                                <td className="whitespace-nowrap px-6 py-4"><div className="flex items-center gap-3"><button type="button" onClick={() => openRoleModal(voter)} className="text-sm font-semibold text-unusida-green hover:text-unusida-green-dark">Ubah Role</button><button type="button" onClick={() => resetPassword(voter)} className="text-sm font-semibold text-unusida-yellow hover:text-amber-700">Reset Password</button></div></td>
                                            </tr>
                                        );
                                    })}
                                    {voters.data.length === 0 && <tr><td colSpan="6" className="px-6 py-10 text-center text-sm text-gray-500">Belum ada voter terdaftar.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </div>

            {showCreateModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4"><form onSubmit={submitCreate} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-bold text-gray-900">Tambah Pengguna</h2><p className="mt-1 text-sm text-gray-600">Password voter otomatis diatur sama dengan NIM.</p><div className="mt-5 space-y-4"><div><InputLabel value="NIM" /><TextInput value={createForm.data.nim} className="mt-1 block w-full" onChange={(e) => createForm.setData('nim', e.target.value)} /><InputError message={createForm.errors.nim} className="mt-1" /></div><div><InputLabel value="Nama" /><TextInput value={createForm.data.nama} className="mt-1 block w-full" onChange={(e) => createForm.setData('nama', e.target.value)} /><InputError message={createForm.errors.nama} className="mt-1" /></div><div><InputLabel value="Email" /><TextInput type="email" value={createForm.data.email} className="mt-1 block w-full" onChange={(e) => createForm.setData('email', e.target.value)} /><InputError message={createForm.errors.email} className="mt-1" /></div><div><InputLabel value="Program Studi" /><select value={createForm.data.prodi_id} onChange={(e) => createForm.setData('prodi_id', e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-unusida-green focus:ring-unusida-green"><option value="">Pilih program studi</option>{prodis.map((prodi) => <option key={prodi.id} value={prodi.id}>{prodi.nama_prodi}</option>)}</select><InputError message={createForm.errors.prodi_id} className="mt-1" /></div></div><div className="mt-7 flex justify-end gap-3"><button type="button" onClick={() => { setShowCreateModal(false); createForm.reset(); createForm.clearErrors(); }} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Batal</button><button disabled={createForm.processing} className="rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white hover:bg-unusida-green-dark disabled:opacity-50">{createForm.processing ? 'Menyimpan...' : 'Simpan'}</button></div></form></div>}

            {selectedVoter && <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4"><form onSubmit={submitRole} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-bold text-gray-900">Ubah Role</h2><p className="mt-2 text-sm text-gray-600"><span className="font-semibold">{selectedVoter.nama}</span> menggunakan akun email terpisah untuk akses panitia.</p><div className="mt-5"><InputLabel value="Role" /><select value={roleForm.data.role} onChange={(e) => roleForm.setData('role', e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-unusida-green focus:ring-unusida-green"><option value="voter">Voter</option><option value="admin_kpu">Admin KPU</option><option value="saksi">Saksi</option><option value="bawaslu">Bawaslu</option></select><InputError message={roleForm.errors.role} className="mt-1" /></div><div className="mt-7 flex justify-end gap-3"><button type="button" onClick={() => setSelectedVoter(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Batal</button><button disabled={roleForm.processing} className="rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white hover:bg-unusida-green-dark disabled:opacity-50">{roleForm.processing ? 'Menyimpan...' : 'Simpan Role'}</button></div></form></div>}
        </AuthenticatedLayout>
    );
}
