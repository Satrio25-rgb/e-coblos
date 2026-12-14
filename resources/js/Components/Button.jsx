import { Link } from '@inertiajs/react';

export default function Button({
    variant = 'primary',
    size = 'md',
    className = '',
    children,
    loading = false,
    disabled = false,
    icon: Icon = null,
    type = 'button',
    href = null,
    ...props
}) {
    const variants = {
        primary: 'bg-primary text-white shadow-sm hover:bg-secondary focus:ring-primary shadow-primary/10',
        secondary: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-primary hover:border-slate-300 focus:ring-secondary',
        accent: 'bg-accent text-slate-950 font-bold shadow-sm hover:bg-[#e0a700] focus:ring-accent',
        outline: 'border border-primary text-primary bg-transparent hover:bg-primary/5 focus:ring-primary',
        danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 focus:ring-red-500',
        subtle: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:ring-slate-400',
    };

    const sizes = {
        sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
        md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
        lg: 'px-5 py-3 text-base rounded-xl gap-2.5',
    };

    const classes = `inline-flex items-center justify-center font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 select-none ${variants[variant] ?? variants.primary} ${sizes[size] ?? sizes.md} ${className}`;

    const content = (
        <>
            {loading ? (
                <svg className="h-4 w-4 animate-spin text-current" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
            ) : Icon ? (
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : null}
            {children}
        </>
    );

    if (href) {
        const isNativeAnchor =
            href.startsWith('#') ||
            props.download !== undefined ||
            props.target !== undefined;

        if (isNativeAnchor) {
            return (
                <a href={href} className={classes} {...props}>
                    {content}
                </a>
            );
        }

        return (
            <Link href={href} className={classes} {...props}>
                {content}
            </Link>
        );
    }

    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={classes}
            {...props}
        >
            {content}
        </button>
    );
}
