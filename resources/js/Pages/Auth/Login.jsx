import { useEffect } from 'react';
import Checkbox from '@/Components/Checkbox';
import Button from '@/Components/Button';
import BrandLogo from '@/Components/BrandLogo';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import { Head, Link, useForm } from '@inertiajs/react';
import { LogIn, ShieldCheck, CheckCircle2, ArrowLeft } from 'lucide-react';

export default function Login({ status }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        nim: '',
        password: '',
        remember: false,
    });

    useEffect(() => () => reset('password'), []);

    const submit = (event) => {
        event.preventDefault();
        post(route('login'));
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-8 font-sans text-slate-800 sm:py-12">
            <Head title="Masuk Sebagai Pemilih - E-Coblos UNUSIDA" />

            <main className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl md:grid-cols-2">
                <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#006B2D] via-[#008239] to-[#009B4D] p-8 text-white sm:p-10">
                    <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full border-[28px] border-white/5" />

                    <div className="relative z-10">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2 shadow-xs transition hover:bg-white"
                            aria-label="Kembali ke beranda"
                        >
                            <BrandLogo className="h-8 w-auto" showText textClassName="text-[#006B2D]" />
                        </Link>

                        <div className="my-8">
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-white">
                                <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                                <span>Portal Pemilih</span>
                            </div>

                            <h1 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">
                                Selamat Datang di <span className="text-accent">E-Coblos</span>
                            </h1>

                            <p className="mt-2 text-xs leading-relaxed text-green-50 sm:text-sm">
                                Salurkan hak suara Anda secara langsung, rahasia, dan transparan melalui platform e-voting resmi kampus.
                            </p>
                        </div>

                        <ul className="space-y-3 text-xs text-green-50 sm:text-sm">
                            {[
                                'Pemilihan sesuai DPT aktif',
                                'Suara dijaga kerahasiaannya',
                                'Pemira yang aman dan transparan',
                            ].map((feature) => (
                                <li key={feature} className="flex items-center gap-2.5">
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-slate-950">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                    </span>
                                    <span>{feature}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-green-100/70">
                        <span>UNUSIDA Election System</span>
                        <Link href="/" className="inline-flex items-center gap-1 transition hover:text-white">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Beranda</span>
                        </Link>
                    </div>
                </section>

                <section className="flex flex-col justify-center p-8 sm:p-10">
                    <div className="mx-auto w-full max-w-sm">
                        <span className="text-xs font-bold uppercase tracking-widest text-secondary">
                            Autentikasi Pemilih
                        </span>
                        <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
                            Masuk Sebagai Pemilih
                        </h2>
                        <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
                            Masukkan NIM dan password Anda untuk mengakses surat suara.
                        </p>

                        {status && (
                            <div
                                role="status"
                                className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 sm:text-sm"
                            >
                                {status}
                            </div>
                        )}

                        <form onSubmit={submit} className="mt-6 space-y-4">
                            <div>
                                <InputLabel
                                    htmlFor="nim"
                                    value="NIM"
                                    className="text-xs font-bold uppercase tracking-wide text-slate-700"
                                />
                                <TextInput
                                    id="nim"
                                    type="text"
                                    name="nim"
                                    value={data.nim}
                                    className="mt-1.5 block w-full rounded-xl border-slate-300 px-3.5 py-2.5 text-sm shadow-xs placeholder:text-slate-400 focus:border-primary focus:ring-primary"
                                    autoComplete="username"
                                    isFocused
                                    placeholder="Masukkan NIM Anda"
                                    onChange={(event) => setData('nim', event.target.value)}
                                />
                                <InputError message={errors.nim} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="password"
                                    value="Password"
                                    className="text-xs font-bold uppercase tracking-wide text-slate-700"
                                />
                                <TextInput
                                    id="password"
                                    type="password"
                                    name="password"
                                    value={data.password}
                                    className="mt-1.5 block w-full rounded-xl border-slate-300 px-3.5 py-2.5 text-sm shadow-xs placeholder:text-slate-400 focus:border-primary focus:ring-primary"
                                    autoComplete="current-password"
                                    placeholder="Masukkan password Anda"
                                    onChange={(event) => setData('password', event.target.value)}
                                />
                                <InputError message={errors.password} className="mt-1.5" />
                            </div>

                            <div className="flex items-center justify-between pt-1">
                                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-600">
                                    <Checkbox
                                        name="remember"
                                        checked={data.remember}
                                        onChange={(event) => setData('remember', event.target.checked)}
                                    />
                                    <span>Ingat saya</span>
                                </label>
                            </div>

                            <Button
                                type="submit"
                                variant="primary"
                                disabled={processing}
                                loading={processing}
                                icon={LogIn}
                                className="w-full py-2.5 text-sm font-bold shadow-sm"
                            >
                                {processing ? 'Memverifikasi...' : 'Masuk ke Pemilihan'}
                            </Button>
                        </form>

                        <p className="mt-6 text-center text-xs text-slate-400">
                            Gunakan akun pemilih Anda. Jaga kerahasiaan password.
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
