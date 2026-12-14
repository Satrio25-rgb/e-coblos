export default function Checkbox({ className = '', ...props }) {
    return (
        <input
            {...props}
            type="checkbox"
            className={
                'rounded border-slate-300 text-primary shadow-xs focus:ring-primary focus:ring-offset-0 ' +
                className
            }
        />
    );
}
