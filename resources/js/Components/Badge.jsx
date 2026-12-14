const styles = {
    primary: 'bg-[#006B2D]/10 text-[#006B2D] border border-[#006B2D]/20',
    success: 'bg-[#009B4D]/10 text-[#006B2D] border border-[#009B4D]/25',
    active: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    warning: 'bg-[#F5B700]/15 text-amber-900 border border-[#F5B700]/30',
    danger: 'bg-rose-50 text-rose-800 border border-rose-200',
    neutral: 'bg-slate-100 text-slate-700 border border-slate-200',
    info: 'bg-blue-50 text-blue-800 border border-blue-200',
};

const dotColors = {
    primary: 'bg-[#006B2D]',
    success: 'bg-[#009B4D]',
    active: 'bg-emerald-500',
    warning: 'bg-[#F5B700]',
    danger: 'bg-rose-500',
    neutral: 'bg-slate-400',
    info: 'bg-blue-500',
};

export default function Badge({
    tone = 'neutral',
    dot = false,
    children,
    className = '',
    ...props
}) {
    const toneKey = styles[tone] ? tone : 'neutral';

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[toneKey]} ${className}`}
            {...props}
        >
            {dot && (
                <span className={`h-1.5 w-1.5 rounded-full ${dotColors[toneKey]}`} aria-hidden="true" />
            )}
            {children}
        </span>
    );
}
