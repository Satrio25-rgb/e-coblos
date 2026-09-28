import React from 'react';

export default function PeriodBadge({ period }) {
    if (!period) {
        return (
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-xs font-semibold shadow-sm border border-slate-200 dark:border-slate-700">
                <span className="w-2 h-2 rounded-full bg-slate-400 mr-2"></span>
                Belum Ada Periode Aktif
            </div>
        );
    }

    const statusConfig = {
        OPEN: {
            label: 'Pemilihan Dibuka',
            badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800',
            dotBg: 'bg-emerald-500 animate-pulse',
        },
        PUBLISHED: {
            label: 'Hasil Dipublikasi',
            badgeBg: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800',
            dotBg: 'bg-blue-500',
        },
        CLOSE: {
            label: 'Pemilihan Ditutup',
            badgeBg: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800',
            dotBg: 'bg-amber-500',
        },
        FINALIZE: {
            label: 'Rekapitulasi Final',
            badgeBg: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-400 dark:border-purple-800',
            dotBg: 'bg-purple-500',
        },
        DRAFT: {
            label: 'Persiapan / Draft',
            badgeBg: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
            dotBg: 'bg-slate-400',
        },
    };

    const currentStatus = statusConfig[period.status] || statusConfig.DRAFT;

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        try {
            const d = new Date(dateStr);
            return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    return (
        <div className="inline-flex flex-wrap items-center gap-2 p-1.5 pr-4 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${currentStatus.badgeBg}`}>
                <span className={`w-2 h-2 rounded-full mr-2 ${currentStatus.dotBg}`}></span>
                {currentStatus.label}
            </span>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {period.nama}
            </span>
            {(period.start_date || period.end_date) && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 pl-1 border-l border-slate-200 dark:border-slate-700 hidden sm:inline">
                    {formatDate(period.start_date)} - {formatDate(period.end_date)}
                </span>
            )}
        </div>
    );
}
