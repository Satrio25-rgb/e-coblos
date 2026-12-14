import Badge from '@/Components/Badge';

export default function StatusBanner({ title, description, status, tone = 'active', action }) {
    return <div className="flex flex-col gap-4 rounded-2xl border border-green-900/10 bg-green-50 p-5 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex flex-wrap items-center gap-3"><h2 className="font-bold text-primary">{title}</h2>{status && <Badge tone={tone}>{status}</Badge>}</div>{description && <p className="mt-1 text-sm text-slate-600">{description}</p>}</div>{action}</div>;
}
