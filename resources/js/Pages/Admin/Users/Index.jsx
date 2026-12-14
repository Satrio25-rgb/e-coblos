import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import Button from '@/Components/Button';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import EmptyState from '@/Components/EmptyState';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Users, UserCheck, KeyRound, CheckCircle2, X, Search, Filter } from 'lucide-react';

const roleLabels = {
    voter: 'Voter',
    admin_kpu: 'Admin KPU',
    saksi: 'Saksi',
    bawaslu: 'Bawaslu',
};

const roleTones = {
    voter: 'neutral',
    admin_kpu: 'primary',
    saksi: 'info',
    bawaslu: 'warning',
};

export default function Index({ voters, prodis = [], filters = {} }) {
    const { auth, flash } = usePage().props;
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedVoter, setSelectedVoter] = useState(null);
    const createForm = useForm({ nim: '', nama: '', email: '', prodi_id: '', role: 'admin_kpu' });
    const roleForm = useForm({ role: 'voter' });
    const [search, setSearch] = useState(filters.search ?? '');
    const [roleFilter, setRoleFilter] = useState(filters.role ?? 'all');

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

    const submitFilters = (event) => {
        event.preventDefault();
        router.get(route('admin.users.index'), {
            search: search || undefined,
            role: roleFilter === 'all' ? undefined : roleFilter,
        }, { preserveState: true, preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    Kelola Panitia &amp; Pengguna
                </h1>
            }
        >
            <Head title="Kelola Panitia & Pengguna" />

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
                                    Super Admin
                                </span>
                                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                                    Daftar Pengguna &amp; Panitia
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Tugaskan hak akses Admin KPU, Saksi, atau Bawaslu kepada mahasiswa.
                                </p>
                            </div>

                            <Button
                                variant="primary"
                                size="sm"
                                icon={Plus}
                                onClick={() => setShowCreateModal(true)}
                            >
                                Tambah Pengguna
                            </Button>
                        </div>

                        <form onSubmit={submitFilters} className="grid gap-3 border-b border-slate-100 bg-slate-50/50 p-5 md:grid-cols-[minmax(0,1fr)_220px_auto] md:items-end">
                            <div>
                                <InputLabel value="Cari pengguna" />
                                <div className="relative mt-1">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                    <TextInput
                                        value={search}
                                        placeholder="Nama, NIM, atau email"
                                        className="block w-full pl-9"
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div>
                                <InputLabel value="Filter role" />
                                <div className="relative mt-1">
                                    <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                    <select
                                        value={roleFilter}
                                        onChange={(e) => setRoleFilter(e.target.value)}
                                        className="block w-full rounded-xl border-slate-300 pl-9 text-sm text-slate-700 shadow-xs focus:border-primary focus:ring-primary"
                                    >
                                        <option value="all">Semua role</option>
                                        <option value="admin_kpu">Admin KPU</option>
                                        <option value="saksi">Saksi</option>
                                        <option value="bawaslu">Bawaslu</option>
                                    </select>
                                </div>
                            </div>
                            <Button type="submit" variant="secondary" size="sm" icon={Search}>
                                Terapkan
                            </Button>
                        </form>

                        {voters.data.length === 0 ? (
                            <EmptyState
                                icon={Users}
                                title="Belum Ada Data Pengguna"
                                description="Belum ada data pemilih atau akun panitia yang terdaftar di dalam sistem."
                                actionLabel="Tambah Pengguna Sekarang"
                                actionOnClick={() => setShowCreateModal(true)}
                                actionIcon={Plus}
                            />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-100">
                                    <thead className="bg-slate-50/75">
                                        <tr>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Nama
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Email
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Role
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Status
                                            </th>
                                            <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {voters.data.map((voter) => {
                                            const role = currentRole(voter);
                                            return (
                                                <tr
                                                    key={voter.id}
                                                    className="transition hover:bg-slate-50/50"
                                                >
                                                    <td className="whitespace-nowrap px-5 py-4 text-xs sm:text-sm font-semibold text-slate-800">
                                                        <div>{voter.nama}</div>
                                                        <div className="mt-0.5 text-xs font-normal text-slate-500">{voter.nim}</div>
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                                                        {voter.email || '—'}
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-4">
                                                        <Badge tone={roleTones[role] ?? 'neutral'} dot>
                                                            {roleLabels[role] ?? role}
                                                        </Badge>
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-4">
                                                        <Badge tone={voter.is_active ? 'success' : 'danger'} dot>
                                                            {voter.is_active ? 'Aktif' : 'Nonaktif'}
                                                        </Badge>
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-4 text-right">
                                                        <div className="flex items-center justify-end gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => openRoleModal(voter)}
                                                                className="text-xs font-bold text-primary hover:text-secondary transition"
                                                            >
                                                                Ubah Role
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => resetPassword(voter)}
                                                                className="text-xs font-bold text-amber-600 hover:text-amber-800 transition"
                                                            >
                                                                Reset Password
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Pagination if available */}
                        {voters.links?.length > 3 && (
                            <nav className="flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 p-4">
                                {voters.links.map((link, idx) =>
                                    link.url ? (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => router.get(link.url, {}, { preserveScroll: true })}
                                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                link.active
                                                    ? 'bg-primary text-white shadow-xs'
                                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                            }`}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    ) : (
                                        <span
                                            key={idx}
                                            className="rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    )
                                )}
                            </nav>
                        )}
                    </Card>
                </div>
            </div>

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
                    <form
                        onSubmit={submitCreate}
                        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h2 className="text-base font-bold text-slate-900">
                                Tambah Pengguna Baru
                            </h2>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowCreateModal(false);
                                    createForm.reset();
                                    createForm.clearErrors();
                                }}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-4">
                            <div>
                                <InputLabel value="NIM Mahasiswa" />
                                <TextInput
                                    value={createForm.data.nim}
                                    placeholder="Contoh: 20260001"
                                    className="mt-1 block w-full"
                                    onChange={(e) => createForm.setData('nim', e.target.value)}
                                />
                                <InputError message={createForm.errors.nim} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel value="Nama Lengkap" />
                                <TextInput
                                    value={createForm.data.nama}
                                    placeholder="Nama mahasiswa"
                                    className="mt-1 block w-full"
                                    onChange={(e) => createForm.setData('nama', e.target.value)}
                                />
                                <InputError message={createForm.errors.nama} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel value="Email" />
                                <TextInput
                                    type="email"
                                    value={createForm.data.email}
                                    placeholder="nama@kampus.ac.id"
                                    className="mt-1 block w-full"
                                    onChange={(e) => createForm.setData('email', e.target.value)}
                                />
                                <InputError message={createForm.errors.email} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel value="Program Studi" />
                                <select
                                    value={createForm.data.prodi_id}
                                    onChange={(e) => createForm.setData('prodi_id', e.target.value)}
                                    className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                                >
                                    <option value="">Pilih program studi</option>
                                    {prodis.map((prodi) => (
                                        <option key={prodi.id} value={prodi.id}>
                                            {prodi.nama_prodi}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={createForm.errors.prodi_id} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel value="Jenis Panitia" />
                                <select
                                    value={createForm.data.role}
                                    onChange={(e) => createForm.setData('role', e.target.value)}
                                    className="mt-1 block w-full rounded-xl border-slate-300 text-sm text-slate-700 shadow-xs focus:border-primary focus:ring-primary"
                                >
                                    <option value="admin_kpu">Admin KPU</option>
                                    <option value="saksi">Saksi</option>
                                    <option value="bawaslu">Bawaslu</option>
                                </select>
                                <InputError message={createForm.errors.role} className="mt-1" />
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    setShowCreateModal(false);
                                    createForm.reset();
                                    createForm.clearErrors();
                                }}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                disabled={createForm.processing}
                                loading={createForm.processing}
                            >
                                Simpan Pengguna
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {/* Change Role Modal */}
            {selectedVoter && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
                    <form
                        onSubmit={submitRole}
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Ubah Role Pengguna
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {selectedVoter.nama} ({selectedVoter.nim})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedVoter(null)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mt-4">
                            <InputLabel value="Role Penugasan" />
                            <select
                                value={roleForm.data.role}
                                onChange={(e) => roleForm.setData('role', e.target.value)}
                                className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                            >
                                <option value="voter">Voter (Pemilih Biasa)</option>
                                <option value="admin_kpu">Admin KPU</option>
                                <option value="saksi">Saksi Paslon</option>
                                <option value="bawaslu">Bawaslu</option>
                            </select>
                            <InputError message={roleForm.errors.role} className="mt-1" />
                        </div>

                        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setSelectedVoter(null)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                disabled={roleForm.processing}
                                loading={roleForm.processing}
                            >
                                Perbarui Role
                            </Button>
                        </div>
                    </form>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
