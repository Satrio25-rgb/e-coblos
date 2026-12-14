import { useEffect, useMemo, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import Button from '@/Components/Button';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import EmptyState from '@/Components/EmptyState';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import debounce from 'lodash/debounce';
import {
    Users,
    Plus,
    Upload,
    Search,
    KeyRound,
    UserCheck,
    CheckCircle2,
    X,
} from 'lucide-react';

const roleLabels = { admin_kpu: 'Admin KPU', bawaslu: 'Bawaslu', saksi: 'Saksi' };

export default function Index({ voters, prodis = [], filters = {} }) {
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
        () =>
            debounce((searchValue, prodiValue) => {
                const query = {};
                if (searchValue) query.search = searchValue;
                if (prodiValue) query.prodi = prodiValue;

                router.get(route('admin.voters.index'), query, {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                });
            }, 300),
        []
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
        router.delete(route('admin.voters.demote', voter.id), { preserveScroll: true });
    };

    const resetPassword = (voter) => {
        if (!window.confirm(`Reset password voter ${voter.nama} menjadi NIM ${voter.nim}?`)) return;
        router.post(route('admin.voters.reset-password', voter.id), {}, { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    Master Data DPT &amp; Panitia
                </h1>
            }
        >
            <Head title="Master DPT & Panitia" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {flash?.success && (
                        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {flash?.adminCredentials && (
                        <div className="rounded-2xl border border-accent bg-amber-50 p-5 text-sm text-slate-800 shadow-xs">
                            <p className="font-bold text-slate-950">
                                Simpan Kredensial Akun Panitia Baru:
                            </p>
                            <div className="mt-2 grid gap-1 sm:grid-cols-2 text-xs">
                                <p>Email: <span className="font-mono font-bold">{flash.adminCredentials.email}</span></p>
                                <p>Password Sementara: <span className="font-mono font-bold text-primary">{flash.adminCredentials.password}</span></p>
                            </div>
                            <p className="mt-2 text-[11px] text-slate-500">
                                Kredensial hanya ditampilkan sekali. Gunakan untuk login melalui portal admin.
                            </p>
                        </div>
                    )}

                    <Card noPadding>
                        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                                    Super Admin
                                </span>
                                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                                    Daftar Master DPT &amp; Penugasan
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Database seluruh pemilih terdaftar beserta status akun kepanitiaan.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={Upload}
                                    onClick={() => setShowImportModal(true)}
                                >
                                    Import CSV
                                </Button>
                                <Button
                                    variant="primary"
                                    size="sm"
                                    icon={Plus}
                                    onClick={() => setShowCreateModal(true)}
                                >
                                    Tambah DPT
                                </Button>
                            </div>
                        </div>

                        {/* Search & Filter */}
                        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/50 p-4 sm:flex-row sm:items-center">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <TextInput
                                    value={search}
                                    placeholder="Cari Nama atau NIM..."
                                    className="block w-full pl-9 text-xs sm:text-sm"
                                    onChange={handleSearch}
                                />
                            </div>
                            <select
                                value={selectedProdi}
                                onChange={handleProdiFilter}
                                className="block w-full rounded-xl border-slate-300 text-xs sm:text-sm shadow-xs focus:border-primary focus:ring-primary sm:max-w-xs text-slate-700"
                            >
                                <option value="">Semua Program Studi</option>
                                {prodis.map((prodi) => (
                                    <option key={prodi.id} value={prodi.id}>
                                        {prodi.nama_prodi}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {voters.data.length === 0 ? (
                            <EmptyState
                                icon={Users}
                                title="Belum Ada Data DPT"
                                description={
                                    search || selectedProdi
                                        ? 'Tidak ditemukan mahasiswa dengan kriteria pencarian tersebut.'
                                        : 'Belum ada data mahasiswa terdaftar. Tambahkan manual atau import dari file CSV.'
                                }
                                actionLabel="Tambah Data DPT"
                                actionOnClick={() => setShowCreateModal(true)}
                                actionIcon={Plus}
                            />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-100">
                                    <thead className="bg-slate-50/75">
                                        <tr>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                NIM
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Nama
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Email
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Status Panitia
                                            </th>
                                            <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {voters.data.map((voter) => {
                                            const account = voter.admin_account;
                                            return (
                                                <tr
                                                    key={voter.id}
                                                    className="transition hover:bg-slate-50/50"
                                                >
                                                    <td className="whitespace-nowrap px-5 py-4 text-xs sm:text-sm font-bold text-slate-900 font-mono">
                                                        {voter.nim}
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-4 text-xs sm:text-sm font-semibold text-slate-800">
                                                        {voter.nama}
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                                                        {voter.email || '—'}
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-4">
                                                        {account ? (
                                                            <Badge tone="primary" dot>
                                                                {roleLabels[account.role] ?? account.role}
                                                            </Badge>
                                                        ) : (
                                                            <span className="text-xs text-slate-400">
                                                                Pemilih Biasa
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-4 text-right">
                                                        <div className="flex items-center justify-end gap-3 text-xs">
                                                            {account ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => demote(voter)}
                                                                    className="font-bold text-rose-600 hover:text-rose-800 transition"
                                                                >
                                                                    Copot Panitia
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openPromoteModal(voter)}
                                                                    className="font-bold text-primary hover:text-secondary transition"
                                                                >
                                                                    Jadikan Panitia
                                                                </button>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => resetPassword(voter)}
                                                                className="font-bold text-amber-600 hover:text-amber-800 transition"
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
                                Tambah Mahasiswa DPT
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
                                <InputLabel value="NIM" />
                                <TextInput
                                    value={createForm.data.nim}
                                    className="mt-1 block w-full"
                                    onChange={(e) => createForm.setData('nim', e.target.value)}
                                />
                                <InputError message={createForm.errors.nim} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel value="Nama Lengkap" />
                                <TextInput
                                    value={createForm.data.nama}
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
                                Simpan DPT
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {/* Import Modal */}
            {showImportModal && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
                    <form
                        onSubmit={submitImport}
                        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Import Data DPT
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Format kolom: NIM, Nama, Email, Prodi
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowImportModal(false);
                                    importForm.reset();
                                    importForm.clearErrors();
                                }}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mt-4">
                            <InputLabel value="Pilih File CSV" />
                            <input
                                type="file"
                                accept=".csv,text/csv"
                                onChange={(e) => importForm.setData('file', e.target.files[0])}
                                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-primary hover:file:bg-primary/20"
                            />
                            <InputError message={importForm.errors.file} className="mt-1" />
                        </div>

                        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    setShowImportModal(false);
                                    importForm.reset();
                                    importForm.clearErrors();
                                }}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                disabled={importForm.processing || !importForm.data.file}
                                loading={importForm.processing}
                            >
                                Proses Import
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {/* Promote Modal */}
            {selectedVoter && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
                    <form
                        onSubmit={submitPromotion}
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Jadikan Panitia Pemira
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {selectedVoter.nama} ({selectedVoter.email})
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
                            <InputLabel value="Jabatan Panitia" />
                            <select
                                value={promoteForm.data.role}
                                onChange={(e) => promoteForm.setData('role', e.target.value)}
                                className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                            >
                                <option value="admin_kpu">Admin KPU</option>
                                <option value="bawaslu">Bawaslu</option>
                                <option value="saksi">Saksi</option>
                            </select>
                            <InputError message={promoteForm.errors.role} className="mt-1" />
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
                                disabled={promoteForm.processing}
                                loading={promoteForm.processing}
                            >
                                Buat Akun Panitia
                            </Button>
                        </div>
                    </form>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
