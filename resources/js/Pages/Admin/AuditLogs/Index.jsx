import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import Button from '@/Components/Button';
import EmptyState from '@/Components/EmptyState';
import { Head, router, usePage } from '@inertiajs/react';
import { ShieldAlert, Filter, Clock, User, ShieldCheck } from 'lucide-react';

const dateTime = (value) =>
    value
        ? new Intl.DateTimeFormat('id-ID', {
              dateStyle: 'medium',
              timeStyle: 'short',
          }).format(new Date(value))
        : '-';

export default function Index({ logs, filters = {} }) {
    const { auth } = usePage().props;
    const entries = logs?.data ?? [];

    const filter = (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        router.get(
            route('admin.audit-logs.index'),
            { module: form.get('module'), action: form.get('action') },
            { preserveState: true, preserveScroll: true }
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    Audit Log Sistem
                </h1>
            }
        >
            <Head title="Audit Log Sistem" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Header Banner */}
                    <div className="rounded-2xl bg-gradient-to-r from-[#006B2D] via-[#008239] to-[#009B4D] p-6 text-white shadow-sm sm:p-7">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-green-100">
                            <ShieldCheck className="h-4 w-4 text-accent" />
                            <span>Integritas &amp; Akuntabilitas</span>
                        </div>
                        <h2 className="mt-2 text-2xl font-black tracking-tight">
                            Jejak Audit Aktivitas
                        </h2>
                        <p className="mt-1 max-w-2xl text-xs sm:text-sm text-green-50 leading-relaxed">
                            Merekam seluruh aksi administratif krusial secara transparan. Seluruh data rahasia seperti password dan suara pemilih disanitasi dari rekam log.
                        </p>
                    </div>

                    {/* Filter Card */}
                    <Card>
                        <form
                            onSubmit={filter}
                            className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                        >
                            <div>
                                <label
                                    htmlFor="module"
                                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
                                >
                                    Modul
                                </label>
                                <input
                                    id="module"
                                    name="module"
                                    defaultValue={filters.module ?? ''}
                                    placeholder="Contoh: Periode, VoterPeriod"
                                    className="block w-full rounded-xl border-slate-300 text-xs sm:text-sm shadow-xs focus:border-primary focus:ring-primary placeholder:text-slate-400"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="action"
                                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
                                >
                                    Aksi
                                </label>
                                <input
                                    id="action"
                                    name="action"
                                    defaultValue={filters.action ?? ''}
                                    placeholder="Contoh: CHANGE_PERIODE_STATUS"
                                    className="block w-full rounded-xl border-slate-300 text-xs sm:text-sm shadow-xs focus:border-primary focus:ring-primary placeholder:text-slate-400"
                                />
                            </div>

                            <Button type="submit" variant="primary" size="md" icon={Filter}>
                                Terapkan Filter
                            </Button>
                        </form>
                    </Card>

                    {/* Table Card or Empty State */}
                    <Card noPadding>
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div>
                                <h3 className="font-bold text-slate-900 text-sm">
                                    Riwayat Aktivitas
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Total {logs?.total ?? 0} log tercatat di sistem
                                </p>
                            </div>
                        </div>

                        {entries.length === 0 ? (
                            <EmptyState
                                icon={ShieldAlert}
                                title="Belum Ada Catatan Audit Log"
                                description="Tidak ditemukan riwayat log aktivitas administratif dengan filter yang dipilih."
                            />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-100">
                                    <thead className="bg-slate-50/75">
                                        <tr>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Waktu
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Aktor
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Modul
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Aksi
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Perubahan Nilai
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {entries.map((log) => (
                                            <tr
                                                key={log.id}
                                                className="align-top transition hover:bg-slate-50/50"
                                            >
                                                <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                                                    {dateTime(log.created_at)}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <p className="text-xs font-bold text-slate-900">
                                                        {log.user?.name ?? 'Sistem'}
                                                    </p>
                                                    <p className="text-[11px] text-slate-400">
                                                        {log.user?.email ?? '-'}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                                                    {log.module}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <Badge tone="primary">
                                                        {log.action}
                                                    </Badge>
                                                </td>
                                                <td className="max-w-md px-5 py-3.5 text-xs text-slate-500">
                                                    <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-2 font-mono text-[11px] border border-slate-100 text-slate-600">
                                                        {JSON.stringify(log.new_values ?? {}, null, 2)}
                                                    </pre>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {logs?.links?.length > 3 && (
                            <nav className="flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 p-4">
                                {logs.links.map((link, idx) =>
                                    link.url ? (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() =>
                                                router.get(
                                                    link.url,
                                                    {},
                                                    { preserveScroll: true }
                                                )
                                            }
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
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
