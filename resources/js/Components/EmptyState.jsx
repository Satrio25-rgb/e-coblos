import { Inbox } from 'lucide-react';
import Button from '@/Components/Button';

export default function EmptyState({
    icon: Icon = Inbox,
    title,
    description,
    action = null,
    actionLabel = null,
    actionHref = null,
    actionOnClick = null,
    actionIcon = null,
    secondaryAction = null,
    compact = false,
    className = '',
}) {
    return (
        <div
            className={`flex flex-col items-center justify-center text-center ${
                compact ? 'py-8 px-4' : 'py-12 px-6 sm:py-16 sm:px-8'
            } ${className}`}
        >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 ring-8 ring-slate-50 mb-4 transition-transform group-hover:scale-105">
                <Icon className="h-7 w-7 text-primary/80" strokeWidth={1.75} aria-hidden="true" />
            </div>

            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                {title}
            </h3>

            {description && (
                <p className="mt-1.5 max-w-md text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {description}
                </p>
            )}

            {(action || actionLabel || secondaryAction) && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    {action ? (
                        action
                    ) : actionLabel ? (
                        actionHref ? (
                            <Button
                                href={actionHref}
                                variant="primary"
                                size={compact ? 'sm' : 'md'}
                                icon={actionIcon}
                            >
                                {actionLabel}
                            </Button>
                        ) : (
                            <Button
                                variant="primary"
                                size={compact ? 'sm' : 'md'}
                                onClick={actionOnClick}
                                icon={actionIcon}
                            >
                                {actionLabel}
                            </Button>
                        )
                    ) : null}

                    {secondaryAction}
                </div>
            )}
        </div>
    );
}
