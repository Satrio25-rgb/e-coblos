export default function Card({
    title,
    description,
    action,
    footer,
    noPadding = false,
    className = '',
    children,
    as: Component = 'section',
    ...props
}) {
    return (
        <Component
            className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm ${className}`}
            {...props}
        >
            {(title || description || action) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div>
                        {title && <h2 className="font-bold text-slate-900">{title}</h2>}
                        {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
                    </div>
                    {action && <div className="flex items-center gap-2">{action}</div>}
                </div>
            )}
            {children && (
                <div className={noPadding ? '' : 'p-5 sm:p-6'}>
                    {children}
                </div>
            )}
            {footer && (
                <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 sm:px-6">
                    {footer}
                </div>
            )}
        </Component>
    );
}
