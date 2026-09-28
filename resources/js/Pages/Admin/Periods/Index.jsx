import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';

const roleLabels = {
    admin_kpu: 'Admin KPU',
    saksi: 'Saksi',
    bawaslu: 'Bawaslu',
};

const statusLabels = {
    DRAFT: 'Draft',
    OPEN: 'Voting dibuka',
    CLOSE: 'Voting ditutup',
    FINALIZE: 'Final',
    PUBLISHED: 'Dipublikasikan',
};

const statusStyles = {
    DRAFT: 'bg-gray-100 text-gray-700',
    OPEN: 'bg-emerald-100 text-emerald-800',
    CLOSE: 'bg-amber-100 text-amber-800',
    FINALIZE: 'bg-sky-100 text-sky-800',
    PUBLISHED: 'bg-unusida-green text-white',
};

const nextStatuses = {
    DRAFT: 'OPEN',
    OPEN: 'CLOSE',
    CLOSE: 'FINALIZE',
    FINALIZE: 'PUBLISHED',
};

const actionLabels = {
    OPEN: 'Buka voting',
    CLOSE: 'Tutup voting',
    FINALIZE: 'Finalisasi',
    PUBLISHED: 'Publikasikan',
};

const formatDate = (value) => value?.slice(0, 10).split('-').reverse().join('/') ?? '-';

export default function Index({ periods, eligiblePanitia }) {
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
        assignmentForm.setData('user_ids', period.panitia.map((user) => user.id));
    };

    const submitAssignments = (event) => {
        event.preventDefault();
        assignmentForm.put(route('admin.periods.panitia', assignmentDialogPeriod.id), {
            preserveScroll: true,
            onSuccess: () => setAssignmentDialogPeriod(null),
        });
    };

    const togglePanitia = (userId, checked) => {
        const selected = assignmentForm.data.user_ids;
        assignmentForm.setData(
            'user_ids',
            checked ? [...selected, userId] : selected.filter((id) => id !== userId),
        );
    };

    const advancePeriod = (period) => {
        const status = nextStatuses[period.status];
        if (!status) return;
        if (!window.confirm(`${actionLabels[status]} untuk ${period.nama}?`)) return;

        router.post(route('admin.periods.transition', period.id), { status }, { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={<h2 className="text-xl font-semibold text-gray-800">Siklus Pemira</h2>}
        >
            <Head title="Siklus Pemira" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {flash?.success && (
                        <div className="mb-5 border-s-4 border-unusida-green bg-green-50 px-4 py-3 text-sm font-medium text-green-900">
                            {flash.success}
                        </div>
                    )}
                    {errors?.status && (
                        <div role="alert" className="mb-5 border-s-4 border-red-600 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                            {errors.status}
                        </div>
                    )}

                    <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
                        <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase text-unusida-green">Super Admin</p>
                                <h1 className="mt-1 text-xl font-bold text-gray-900">Periode Pemira</h1>
                            </div>
                            <button
                                type="button"
                                onClick={() => openPeriodDialog()}
                                className="rounded-md bg-unusida-green px-4 py-2 text-sm font-semibold text-white hover:bg-unusida-green-dark"
                            >
                                Buat periode
                            </button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">Periode</th>
                                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">Jadwal</th>
                                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">Status</th>
                                        <th className="px-5 py-3 text-left text-xs font-semibold uppercase text-gray-500">Panitia</th>
                                        <th className="px-5 py-3 text-right text-xs font-semibold uppercase text-gray-500">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {periods.map((period) => (
                                        <tr key={period.id}>
                                            <td className="min-w-52 px-5 py-4 align-top">
                                                <p className="font-semibold text-gray-900">{period.nama}</p>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {period.candidates_count} kandidat · {period.voter_periods_count} DPT
                                                </p>
                                            </td>
                                            <td className="whitespace-nowrap px-5 py-4 align-top text-sm text-gray-700">
                                                {formatDate(period.start_date)} – {formatDate(period.end_date)}
                                            </td>
                                            <td className="whitespace-nowrap px-5 py-4 align-top">
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[period.status]}`}>
                                                    {statusLabels[period.status]}
                                                </span>
                                            </td>
                                            <td className="min-w-56 px-5 py-4 align-top">
                                                <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                                                    {period.panitia.map((user) => (
                                                        <span key={user.id} className="text-gray-800">
                                                            {user.name} <span className="text-xs text-gray-500">{roleLabels[user.role?.name]}</span>
                                                        </span>
                                                    ))}
                                                    {period.panitia.length === 0 && <span className="text-sm text-gray-500">Belum ditugaskan</span>}
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-right align-top">
                                                <div className="flex min-w-36 flex-col items-end gap-2">
                                                    {period.status === 'DRAFT' && (
                                                        <>
                                                            <button type="button" onClick={() => openPeriodDialog(period)} className="text-sm font-semibold text-unusida-green hover:text-unusida-green-dark">
                                                                Edit detail
                                                            </button>
                                                            <button type="button" onClick={() => openAssignments(period)} className="text-sm font-semibold text-unusida-green hover:text-unusida-green-dark">
                                                                Atur panitia
                                                            </button>
                                                        </>
                                                    )}
                                                    {nextStatuses[period.status] && (
                                                        <button type="button" onClick={() => advancePeriod(period)} className="text-sm font-semibold text-unusida-green-dark hover:text-unusida-green">
                                                            {actionLabels[nextStatuses[period.status]]}
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {periods.length === 0 && (
                                        <tr><td colSpan="5" className="px-5 py-12 text-center text-sm text-gray-500">Belum ada periode Pemira.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </div>

            {periodDialogOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4">
                    <form onSubmit={submitPeriod} className="w-full max-w-xl rounded-lg bg-white p-6 shadow-2xl">
                        <h2 className="text-lg font-bold text-gray-900">{editingPeriod ? 'Ubah periode DRAFT' : 'Buat periode Pemira'}</h2>
                        <div className="mt-5 space-y-4">
                            <div>
                                <InputLabel value="Nama periode" />
                                <TextInput value={periodForm.data.nama} onChange={(event) => periodForm.setData('nama', event.target.value)} className="mt-1 block w-full" />
                                <InputError message={periodForm.errors.nama} className="mt-1" />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <InputLabel value="Mulai" />
                                    <TextInput type="date" value={periodForm.data.start_date} onChange={(event) => periodForm.setData('start_date', event.target.value)} className="mt-1 block w-full" />
                                    <InputError message={periodForm.errors.start_date} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel value="Selesai" />
                                    <TextInput type="date" value={periodForm.data.end_date} onChange={(event) => periodForm.setData('end_date', event.target.value)} className="mt-1 block w-full" />
                                    <InputError message={periodForm.errors.end_date} className="mt-1" />
                                </div>
                            </div>
                        </div>
                        <div className="mt-7 flex justify-end gap-3">
                            <button type="button" onClick={() => setPeriodDialogOpen(false)} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Batal</button>
                            <button disabled={periodForm.processing} className="rounded-md bg-unusida-green px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                                {periodForm.processing ? 'Menyimpan...' : 'Simpan sebagai DRAFT'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {assignmentDialogPeriod && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4">
                    <form onSubmit={submitAssignments} className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-2xl">
                        <h2 className="text-lg font-bold text-gray-900">Penugasan panitia</h2>
                        <p className="mt-1 text-sm text-gray-600">{assignmentDialogPeriod.nama}</p>
                        <InputError message={assignmentForm.errors.user_ids} className="mt-3" />
                        <div className="mt-4 max-h-80 divide-y divide-gray-100 overflow-y-auto border-y border-gray-200">
                            {eligiblePanitia.map((user) => (
                                <label key={user.id} className="flex cursor-pointer items-center gap-3 py-3">
                                    <input
                                        type="checkbox"
                                        checked={assignmentForm.data.user_ids.includes(user.id)}
                                        onChange={(event) => togglePanitia(user.id, event.target.checked)}
                                        className="rounded border-gray-300 text-unusida-green focus:ring-unusida-green"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold text-gray-900">{user.name}</span>
                                        <span className="block truncate text-xs text-gray-500">{user.email}</span>
                                    </span>
                                    <span className="text-xs font-semibold text-gray-600">{roleLabels[user.role?.name]}</span>
                                    <InputError message={assignmentForm.errors[`user_ids.${eligiblePanitia.indexOf(user)}`]} />
                                </label>
                            ))}
                            {eligiblePanitia.length === 0 && (
                                <p className="py-8 text-center text-sm text-gray-600">
                                    Belum ada akun panitia. <Link href={route('admin.users.index')} className="font-semibold text-unusida-green underline">Kelola pengguna</Link>
                                </p>
                            )}
                        </div>
                        <div className="mt-7 flex justify-end gap-3">
                            <button type="button" onClick={() => setAssignmentDialogPeriod(null)} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Batal</button>
                            <button disabled={assignmentForm.processing} className="rounded-md bg-unusida-green px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                                {assignmentForm.processing ? 'Menyimpan...' : 'Simpan penugasan'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </AuthenticatedLayout>
    );
}