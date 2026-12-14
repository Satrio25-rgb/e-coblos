import logoUrl from '../../images/unusida-logo.png';

export default function Logo({ className = 'h-10 w-auto', showText = false, textClassName = '', ...props }) {
    return (
        <div className="inline-flex items-center gap-2.5" {...props}>
            <img
                src={logoUrl}
                alt="Universitas Nahdlatul Ulama Sidoarjo"
                className={`${className} object-contain`}
            />
            {showText && (
                <div className="flex flex-col">
                    <span className={`text-base font-extrabold tracking-tight text-primary leading-tight ${textClassName}`}>
                        E-COBLOS
                    </span>
                    <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                        UNUSIDA
                    </span>
                </div>
            )}
        </div>
    );
}
