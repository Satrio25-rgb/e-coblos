import { useEffect, useState } from 'react';

export default function Countdown({ endAt, label = 'Berakhir dalam' }) {
    const calculate = () => Math.max(0, Math.floor((new Date(endAt).getTime() - Date.now()) / 1000));
    const [remaining, setRemaining] = useState(endAt ? calculate() : null);
    useEffect(() => {
        if (!endAt) return undefined;
        const timer = window.setInterval(() => setRemaining(calculate()), 1000);
        return () => window.clearInterval(timer);
    }, [endAt]);

    if (remaining === null || Number.isNaN(remaining)) return null;
    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    const seconds = remaining % 60;
    const time = days ? `${days}h ${hours}j ${minutes}m` : `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    return <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-widest text-red-800">{label}</p><p className="mt-1 font-mono text-xl font-bold tabular-nums text-red-700">{remaining ? time : 'Waktu berakhir'}</p></div>;
}
