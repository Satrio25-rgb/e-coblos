import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import Button from '@/Components/Button';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import EmptyState from '@/Components/EmptyState';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Calendar,
    Plus,
    Users,
    Edit2,
    UserCheck,
    CheckCircle2,
    Clock,
    X,
    ArrowRight,
    AlertCircle,
} from 'lucide-react';

const roleLabels = {
    admin_kpu: 'Admin KPU',
    saksi: 'Saksi',
    bawaslu: 'Bawaslu',
};

const statusLabels = {
    DRAFT: 'Draft',
    OPEN: 'Voting Dibuka',
    CLOSE: 'Voting Ditutup',
    FINALIZE: 'Final',
    PUBLISHED: 'Dipublikasikan',
};

const statusTones = {
    DRAFT: 'neutral',
    OPEN: 'active',
    CLOSE: 'warning',
    FINALIZE: 'info',
    PUBLISHED: 'success',
};

const nextStatuses = {
    DRAFT: 'OPEN',
    OPEN: 'CLOSE',
    CLOSE: 'FINALIZE',
    FINALIZE: 'PUBLISHED',
};

const actionLabels = {
    OPEN: 'Buka Voting',
    CLOSE: 'Tutup Voting',
    FINALIZE: 'Finalisasi',
    PUBLISHED: 'Publikasikan',
};

const formatDate = (value) =>
    value ? value.slice(0, 10).split('-').reverse().join('/') : '-';

export default function Index({ periods = [], eligiblePanitia = [] }) {
    const { auth, errors, flash } = usePage().props;
    const [periodDialogOpen, setPeriodDialogOpen] = useState(false);
    const [assignmentDialogPeriod, setAssignmentDialogPeriod] = useState(null);
    const [editingPeriod, setEditingPeriod] = useState(null);
    const periodForm = useForm({ nama: '', start_date: '', end_date: '' });
    const assignmentForm = useForm({ user_ids: [] });

    const openPeriodDialog = (period = null) => {
        setEditingPeriod(period);
        periodForm.clearErrors();
        periodForm.setData({
            nama: period?.nama ?? '',
            start_date: period?.start_date?.slice(0, 10) ?? '',
            end_date: period?.end_date?.slice(0, 10) ?? '',
        });
        setPeriodDialogOpen(true);
    };

    const submitPeriod = (event) => {
        event.preventDefault();
        const destination = editingPeriod
            ? route('admin.periods.update', editingPeriod.id)
            : route('admin.periods.store');
        const method = editingPeriod ? 'put' : 'post';

        periodForm[method](destination, {
            preserveScroll: true,
            onSuccess: () => setPeriodDialogOpen(false),
        });
    };

    const openAssignments = (period) => {
        setAssignmentDialogPeriod(period);
        assignmentForm.clearErrors();
        assignmentForm.setData(
            'user_ids',
            period.panitia.map((user) => user.id)
        );
    };

    const submitAssignments = (event) => {
        event.preventDefault();
        assignmentForm.put(
            route('admin.periods.panitia', assignmentDialogPeriod.id),
            {
                preserveScroll: true,
                onSuccess: () => setAssignmentDialogPeriod(null),
            }
        );
    };

    const togglePanitia = (userId, checked) => {
        const selected = assignmentForm.data.user_ids;
        assignmentForm.setData(
            'user_ids',
            checked ? [...selected, userId] : selected.filter((id) => id !== userId)
        );
    };

    const advancePeriod = (period) => {
        const status = nextStatuses[period.status];
        if (!status) return;
        if (!window.confirm(`${actionLabels[status]} untuk ${period.nama}?`)) return;

        router.post(
            route('admin.periods.transition', period.id),
            { status },
            { preserveScroll: true }
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    Kelola Periode Pemira
                </h1>
            }
        >
            <Head title="Kelola Periode Pemira" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {flash?.success && (
                        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {errors?.status && (
                        <div
                            role="alert"
                            className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"
                        >
                            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
                            <span>{errors.status}</span>
                        </div>
                    )}

                    <Card noPadding>
                        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                                    Super Admin
                                </span>
                                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                                    Daftar Periode Pemira
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Kelola siklus pemilihan umum raya mulai dari persiapan hingga publikasi hasil.
                                </p>
                            </div>
                            <Button
                                variant="primary"
                                size="sm"
                                icon={Plus}
                                onClick={() => openPeriodDialog()}
                            >
                                Buat Periode Baru
                            </Button>
                        </div>

                        {periods.length === 0 ? (
                            <EmptyState
                                icon={Calendar}
                                title="Belum Ada Periode Pemira"
                                description="Sistem belum memiliki periode Pemira. Buat periode pertama untuk memulai konfigurasi DPT dan kandidat."
                                actionLabel="Buat Periode Sekarang"
                                actionOnClick={() => openPeriodDialog()}
                                actionIcon={Plus}
                            />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-100">
                                    <thead className="bg-slate-50/75">
                                        <tr>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Nama Periode
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Jadwal Pelaksanaan
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Status
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Panitia Bertugas
                                            </th>
                                            <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {periods.map((period) => (
                                            <tr key={period.id} className="transition hover:bg-slate-50/50">
                                                <td className="min-w-[13rem] px-5 py-4 align-top">
                                                    <p className="font-bold text-slate-900">
                                                        {period.nama}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-slate-400">
                                                        {period.candidates_count} kandidat • {period.voter_periods_count} DPT
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-4 align-top text-xs sm:text-sm text-slate-600">
                                                    {formatDate(period.start_date)} – {formatDate(period.end_date)}
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-4 align-top">
                                                    <Badge tone={statusTones[period.status]} dot>
                                                        {statusLabels[period.status] ?? period.status}
                                                    </Badge>
                                                </td>
                                                <td className="min-w-[14rem] px-5 py-4 align-top">
                                                    <div className="flex flex-wrap gap-1.5 text-xs">
                                                        {period.panitia.map((user) => (
                                                            <span
                                                                key={user.id}
                                                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-700"
                                                            >
                                                                <span className="font-semibold">{user.name}</span>
                                                                <span className="text-[10px] text-slate-400">
                                                                    ({roleLabels[user.role?.name] ?? user.role?.name})
                                                                </span>
                                                            </span>
                                                        ))}
                                                        {period.panitia.length === 0 && (
                                                            <span className="text-slate-400 italic">
                                                                Belum ditugaskan
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 text-right align-top">
                                                    <div className="flex flex-col items-end gap-1.5">
                                                        {period.status === 'DRAFT' && (
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openPeriodDialog(period)}
                                                                    className="text-xs font-bold text-primary hover:text-secondary transition"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <span className="text-slate-300">•</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openAssignments(period)}
                                                                    className="text-xs font-bold text-primary hover:text-secondary transition"
                                                                >
                                                                    Atur Panitia
                                                                </button>
                                                            </div>
                                                        )}
                                                        {nextStatuses[period.status] && (
                                                            <button
                                                                type="button"
                                                                onClick={() => advancePeriod(period)}
                                                                className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary/20 transition"
                                                            >
                                                                <span>{actionLabels[nextStatuses[period.status]]}</span>
                                                                <ArrowRight className="h-3 w-3" />
                                                            </button>
                                                        )}
                                                    </div>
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

            {/* Create / Edit Period Modal */}
            {periodDialogOpen && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
                    <form
                        onSubmit={submitPeriod}
                        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h2 className="text-base font-bold text-slate-900">
                                {editingPeriod ? 'Ubah Detail Periode' : 'Buat Periode Pemira Baru'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setPeriodDialogOpen(false)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-4">
                            <div>
                                <InputLabel value="Nama Periode" />
                                <TextInput
                                    value={periodForm.data.nama}
                                    placeholder="Contoh: Pemira UNUSIDA 2026/2027"
                                    onChange={(event) =>
                                        periodForm.setData('nama', event.target.value)
                                    }
                                    className="mt-1 block w-full"
                                />
                                <InputError message={periodForm.errors.nama} className="mt-1" />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <InputLabel value="Tanggal Mulai" />
                                    <TextInput
                                        type="date"
                                        value={periodForm.data.start_date}
                                        onChange={(event) =>
                                            periodForm.setData('start_date', event.target.value)
                                        }
                                        className="mt-1 block w-full"
                                    />
                                    <InputError
                                        message={periodForm.errors.start_date}
                                        className="mt-1"
                                    />
                                </div>
                                <div>
                                    <InputLabel value="Tanggal Selesai" />
                                    <TextInput
                                        type="date"
                                        value={periodForm.data.end_date}
                                        onChange={(event) =>
                                            periodForm.setData('end_date', event.target.value)
                                        }
                                        className="mt-1 block w-full"
                                    />
                                    <InputError
                                        message={periodForm.errors.end_date}
                                        className="mt-1"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setPeriodDialogOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                disabled={periodForm.processing}
                                loading={periodForm.processing}
                            >
                                {editingPeriod ? 'Simpan Perubahan' : 'Simpan sebagai Draft'}
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {/* Assign Panitia Modal */}
            {assignmentDialogPeriod && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
                    <form
                        onSubmit={submitAssignments}
                        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Tugaskan Panitia Pemira
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {assignmentDialogPeriod.nama}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAssignmentDialogPeriod(null)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mt-4 max-h-72 overflow-y-auto divide-y divide-slate-100">
                            {eligiblePanitia.map((user) => {
                                const checked = assignmentForm.data.user_ids.includes(user.id);
                                return (
                                    <label
                                        key={user.id}
                                        className="flex items-center justify-between py-2.5 px-2 hover:bg-slate-50 rounded-xl cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={(e) =>
                                                    togglePanitia(user.id, e.target.checked)
                                                }
                                                className="rounded border-slate-300 text-primary focus:ring-primary"
                                            />
                                            <div>
                                                <p className="text-xs sm:text-sm font-semibold text-slate-800">
                                                    {user.name}
                                                </p>
                                                <p className="text-[11px] text-slate-400">
                                                    {user.email}
                                                </p>
                                            </div>
                                        </div>
                                        <Badge tone="info">
                                            {roleLabels[user.role?.name] ?? user.role?.name}
                                        </Badge>
                                    </label>
                                );
                            })}
                            {eligiblePanitia.length === 0 && (
                                <p className="py-8 text-center text-xs text-slate-400">
                                    Belum ada akun panitia yang tersedia.
                                </p>
                            )}
                        </div>

                        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setAssignmentDialogPeriod(null)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                disabled={assignmentForm.processing}
                                loading={assignmentForm.processing}
                            >
                                Simpan Penugasan
                            </Button>
                        </div>
                    </form>
                </div>
            )}
        </AuthenticatedLayout>
    );
}