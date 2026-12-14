import { forwardRef, useEffect, useRef } from 'react';

export default forwardRef(function TextInput({ type = 'text', className = '', isFocused = false, ...props }, ref) {
    const input = ref ? ref : useRef();

    useEffect(() => {
        if (isFocused) {
            input.current.focus();
        }
    }, []);

    return (
        <input
            {...props}
            type={type}
            className={
                'border-slate-300 rounded-xl shadow-xs text-slate-800 placeholder:text-slate-400 text-sm focus:border-primary focus:ring-primary ' +
                className
            }
            ref={input}
        />
    );
});
