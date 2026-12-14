import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Button from '@/Components/Button';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import EmptyState from '@/Components/EmptyState';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
    Users,
    Upload,
    Download,
    Search,
    CheckCircle2,
    Calendar,
    FileSpreadsheet,
    AlertCircle,
    UserCheck,
    UserX,
} from 'lucide-react';

const statusLabels = { ACTIVE: 'Aktif', INACTIVE: 'Nonaktif' };

export default function Index({ periods = [], selectedPeriod, enrollments, filters = {}, statistics = {}, importHistory = [] }) {
    const { auth, flash } = usePage().props;
    const user = auth?.user ?? {};
    const role = user.role ?? user.role_name ?? user.effective_role ?? 'admin_kpu';
    const isSuperAdmin = role === 'super_admin';
    const [search, setSearch] = useState(filters.search ?? '');
    const [previewRows, setPreviewRows] = useState([]);
    const [previewError, setPreviewError] = useState('');
    const importForm = useForm({
        periode_id: selectedPeriod?.id ?? '',
        file: null,
    });
    const canManage = selectedPeriod?.status === 'DRAFT';

    const selectPeriod = (event) => {
        router.get(
            route('admin.dpt.index'),
            { periode_id: event.target.value, search },
            {
                preserveState: true,
                preserveScroll: true,
            }
        );
        importForm.setData('periode_id', event.target.value);
    };

    const updateSearch = (event) => {
        const value = event.target.value;
        setSearch(value);
        router.get(
            route('admin.dpt.index'),
            { periode_id: selectedPeriod?.id, search: value },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const submitImport = (event) => {
        event.preventDefault();
        if (!previewRows.length || !window.confirm(`Import ${previewRows.length} baris DPT sekarang?`)) return;
        importForm.post(route('admin.dpt.import'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => { importForm.reset('file'); setPreviewRows([]); },
        });
    };

    const previewFile = async (file) => {
        importForm.setData('file', file); setPreviewRows([]); setPreviewError('');
        if (!file) return;
        const body = new FormData(); body.append('file', file);
        try { const response = await axios.post(route('admin.dpt.preview'), body); setPreviewRows(response.data.rows ?? []); }
        catch (error) { setPreviewError(error.response?.data?.message ?? 'File tidak valid. Periksa header dan isi data.'); }
    };

    const toggleStatus = (enrollment) => {
        const nextStatus = enrollment.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        router.patch(
            route('admin.dpt.status', enrollment.id),
            {
                periode_id: selectedPeriod.id,
                status: nextStatus,
            },
            { preserveScroll: true }
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    Manajemen DPT
                </h1>
            }
        >
            <Head title="Manajemen DPT" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {flash?.success && (
                        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {[["Total mahasiswa",statistics.total],['Aktif',statistics.active],['Nonaktif',statistics.inactive],['Sudah memilih',statistics.voted],['Belum memilih',statistics.notVoted]].map(([label,value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-2 text-2xl font-black text-primary">{value ?? 0}</p></div>)}
                    </div>

                    <Card noPadding>
                        {/* Header with Period Select & Template Download */}
                        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                                    {isSuperAdmin ? 'Super Admin' : 'Admin KPU'}
                                </span>
                                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                                    Daftar Pemilih Tetap (DPT)
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Enrolment hak suara dikelola khusus untuk setiap periode pemilihan.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <div className="min-w-[14rem]">
                                    <select
                                        id="periode_id"
                                        value={selectedPeriod?.id ?? ''}
                                        onChange={selectPeriod}
                                        className="block w-full rounded-xl border-slate-300 text-xs sm:text-sm font-semibold shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                                    >
                                        <option value="" disabled>
                                            Pilih periode Pemira
                                        </option>
                                        {periods.map((period) => (
                                            <option key={period.id} value={period.id}>
                                                {period.nama} ({period.status})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <Button href={route('admin.dpt.template')} download variant="secondary" size="sm" icon={Download}>
                                    Template CSV
                                </Button>
                            </div>
                        </div>

                        {!selectedPeriod ? (
                            <EmptyState
                                icon={Calendar}
                                title="Belum Ada Periode Aktif Dipilih"
                                description={
                                    isSuperAdmin
                                        ? 'Pilih atau buat periode Pemira terlebih dahulu untuk mulai mengelola enrolment DPT mahasiswa.'
                                        : 'Belum ada periode Pemira yang ditugaskan ke akun Anda.'
                                }
                                actionLabel={isSuperAdmin ? 'Kelola Periode' : null}
                                actionHref={isSuperAdmin ? route('admin.periods.index') : null}
                                actionIcon={Calendar}
                            />
                        ) : (
                            <>
                                {/* Import Section & Period Status Banner */}
                                <div className="border-b border-slate-100 bg-slate-50/50 p-5">
                                    <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
                                        <div>
                                            <div className="flex items-center gap-2.5">
                                                <h3 className="font-bold text-slate-900">
                                                    {selectedPeriod.nama}
                                                </h3>
                                                <Badge
                                                    tone={canManage ? 'warning' : 'neutral'}
                                                    dot
                                                >
                                                    {selectedPeriod.status}
                                                </Badge>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {canManage
                                                    ? 'Import data dan pengaturan status DPT aktif selama periode berstatus DRAFT.'
                                                    : 'DPT terkunci setelah voting dibuka demi menjaga integritas data.'}
                                            </p>
                                        </div>

                                        <form
                                            onSubmit={submitImport}
                                            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                                        >
                                            <input
                                                type="hidden"
                                                value={importForm.data.periode_id}
                                            />
                                            <div>
                                                <input
                                                    id="dpt-file"
                                                    type="file"
                                                    accept=".csv,.txt,.xlsx,.xls"
                                                    disabled={!canManage}
                                                    onChange={(e) => previewFile(e.target.files?.[0] ?? null)}
                                                    className="block w-full max-w-xs text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-primary hover:file:bg-primary/20 disabled:opacity-50"
                                                />
                                                <InputError
                                                    message={importForm.errors.file}
                                                    className="mt-1"
                                                />
                                                {previewError && <p className="mt-2 text-xs text-rose-700">{previewError}</p>}
                                                {previewRows.length > 0 && <div className="mt-3 max-w-xl overflow-x-auto rounded-lg border border-emerald-200 bg-white p-3"><p className="mb-2 text-xs font-bold text-emerald-800">Preview: {previewRows.length} baris valid</p><table className="min-w-full text-left text-xs"><thead><tr>{Object.keys(previewRows[0]).map(key=><th key={key} className="px-2 py-1">{key}</th>)}</tr></thead><tbody>{previewRows.slice(0,5).map((row,i)=><tr key={i}>{Object.values(row).map((value,j)=><td key={j} className="px-2 py-1">{value || '—'}</td>)}</tr>)}</tbody></table></div>}
                                            </div>

                                            <Button
                                                type="submit"
                                                variant="primary"
                                                size="sm"
                                                icon={Upload}
                                                disabled={
                                                    !canManage ||
                                                    importForm.processing ||
                                                    !importForm.data.file || !previewRows.length
                                                }
                                                loading={importForm.processing}
                                            >
                                                Import DPT
                                            </Button>
                                        </form>
                                    </div>
                                    <InputError
                                        message={importForm.errors.periode_id}
                                        className="mt-2"
                                    />
                                </div>

                                {/* Search & Count Bar */}
                                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="relative max-w-sm w-full">
                                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                        <input
                                            value={search}
                                            onChange={updateSearch}
                                            placeholder="Cari nama mahasiswa atau NIM..."
                                            className="block w-full rounded-xl border-slate-300 pl-9 pr-4 py-2 text-xs sm:text-sm shadow-xs focus:border-primary focus:ring-primary placeholder:text-slate-400"
                                        />
                                    </div>
                                    <p className="text-xs font-semibold text-slate-500">
                                        Total: {enrollments.total} Mahasiswa DPT
                                    </p>
                                </div>

                                {/* DPT Table or Empty State */}
                                {enrollments.data.length === 0 ? (
                                    <EmptyState
                                        icon={FileSpreadsheet}
                                        title="Belum Ada Data DPT"
                                        description={
                                            search
                                                ? `Tidak ditemukan pemilih dengan kata kunci "${search}".`
                                                : 'Belum ada data DPT yang diimport untuk periode ini. Unggah file CSV atau Excel menggunakan formulir di atas.'
                                        }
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
                                                        Nama Mahasiswa
                                                    </th>
                                                    <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                        Email
                                                    </th>
                                                    <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                        Program Studi
                                                    </th>
                                                    <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                        Status DPT
                                                    </th>
                                                    <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                                                        Aksi
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 bg-white">
                                                {enrollments.data.map((enrollment) => (
                                                    <tr
                                                        key={enrollment.id}
                                                        className="transition hover:bg-slate-50/50"
                                                    >
                                                        <td className="whitespace-nowrap px-5 py-3.5 text-xs sm:text-sm font-bold text-slate-900 font-mono">
                                                            {enrollment.voter.nim}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-xs sm:text-sm font-semibold text-slate-800">
                                                            {enrollment.voter.nama}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-xs text-slate-500">
                                                            {enrollment.voter.email || '—'}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-xs text-slate-600">
                                                            {enrollment.voter.prodi?.nama_prodi ?? '—'}
                                                        </td>
                                                        <td className="whitespace-nowrap px-5 py-3.5">
                                                            <Badge
                                                                tone={
                                                                    enrollment.status === 'ACTIVE'
                                                                        ? 'success'
                                                                        : 'neutral'
                                                                }
                                                                dot
                                                            >
                                                                {statusLabels[enrollment.status] ??
                                                                    enrollment.status}
                                                            </Badge>
                                                        </td>
                                                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                                                            {canManage && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        toggleStatus(enrollment)
                                                                    }
                                                                    className={`text-xs font-bold transition ${
                                                                        enrollment.status === 'ACTIVE'
                                                                            ? 'text-rose-600 hover:text-rose-800'
                                                                            : 'text-primary hover:text-secondary'
                                                                    }`}
                                                                >
                                                                    {enrollment.status === 'ACTIVE'
                                                                        ? 'Nonaktifkan'
                                                                        : 'Aktifkan'}
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {/* Pagination */}
                                {enrollments.links?.length > 3 && (
                                    <nav className="flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 p-4">
                                        {enrollments.links.map((link, idx) =>
                                            link.url ? (
                                                <Link
                                                    key={idx}
                                                    href={link.url}
                                                    preserveScroll
                                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                        link.active
                                                            ? 'bg-primary text-white shadow-xs'
                                                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                                    }`}
                                                    dangerouslySetInnerHTML={{
                                                        __html: link.label,
                                                    }}
                                                />
                                            ) : (
                                                <span
                                                    key={idx}
                                                    className="rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
                                                    dangerouslySetInnerHTML={{
                                                        __html: link.label,
                                                    }}
                                                />
                                            )
                                        )}
                                    </nav>
                                )}
                            </>
                        )}
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
