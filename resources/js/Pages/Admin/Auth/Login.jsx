import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import Button from '@/Components/Button';
import Checkbox from '@/Components/Checkbox';
import Logo from '@/Components/Logo';
import { Head, Link, useForm } from '@inertiajs/react';
import { ShieldCheck, CheckCircle2, LogIn, ArrowLeft } from 'lucide-react';

export default function Login() {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (event) => {
        event.preventDefault();
        post('/admin/login', {
            onFinish: () => reset('password'),
        });
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-8 sm:py-12 font-sans text-slate-800">
            <Head title="Login Administrator - E-Coblos UNUSIDA" />

            <main className="grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl border border-slate-200/80 md:grid-cols-2">
                {/* Left Side: Brand & Feature Highlights */}
                <section className="relative overflow-hidden bg-gradient-to-br from-[#006B2D] via-[#008239] to-[#009B4D] p-8 text-white sm:p-10 flex flex-col justify-between">
                    <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                    <div className="absolute -bottom-28 -left-20 h-64 w-64 rounded-full border-[28px] border-white/5 pointer-events-none" />

                    <div className="relative z-10">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2 shadow-xs transition hover:bg-white"
                            aria-label="Kembali ke beranda"
                        >
                            <Logo className="h-8 w-auto" showText textClassName="text-[#006B2D]" />
                        </Link>

                        <div className="my-8">
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-white">
                                <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                                <span>Portal Administrasi</span>
                            </div>

                            <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-tight">
                                Selamat Datang di <span className="text-accent">Admin E-Coblos</span>
                            </h1>

                            <p className="mt-2 text-xs sm:text-sm text-green-50 leading-relaxed">
                                Kelola tahapan pemilihan, enrolment DPT, penugasan panitia, dan rekapitulasi secara terpadu.
                            </p>
                        </div>

                        <ul className="space-y-3 text-xs sm:text-sm text-green-50">
                            {[
                                'Manajemen data pemilih tetap (DPT)',
                                'Pengaturan paslon dan surat suara',
                                'Monitoring kehadiran & partisipasi real-time',
                            ].map((feature) => (
                                <li key={feature} className="flex items-center gap-2.5">
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-slate-950 font-bold">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                    </span>
                                    <span>{feature}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="relative z-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-green-100/70">
                        <span>UNUSIDA Election System</span>
                        <Link href="/" className="inline-flex items-center gap-1 hover:text-white transition">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Beranda</span>
                        </Link>
                    </div>
                </section>

                {/* Right Side: Login Form */}
                <section className="p-8 sm:p-10 flex flex-col justify-center">
                    <div className="mx-auto w-full max-w-sm">
                        <span className="text-xs font-bold uppercase tracking-widest text-secondary">
                            Autentikasi Staf
                        </span>
                        <h2 className="mt-1 text-2xl font-black text-slate-900 tracking-tight">
                            Masuk ke Akun Admin
                        </h2>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
                            Gunakan kredensial akun panitia atau administrator Anda.
                        </p>

                        <form onSubmit={submit} className="mt-6 space-y-4">
                            <div>
                                <InputLabel
                                    htmlFor="email"
                                    value="Email Administrasi"
                                    className="text-xs font-bold text-slate-700 uppercase tracking-wide"
                                />
                                <TextInput
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={data.email}
                                    className="mt-1.5 block w-full rounded-xl border-slate-300 px-3.5 py-2.5 text-sm shadow-xs placeholder:text-slate-400 focus:border-primary focus:ring-primary"
                                    autoComplete="username"
                                    autoFocus
                                    placeholder="admin@unusida.ac.id"
                                    onChange={(event) => setData('email', event.target.value)}
                                />
                                <InputError message={errors.email} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="password"
                                    value="Password"
                                    className="text-xs font-bold text-slate-700 uppercase tracking-wide"
                                />
                                <TextInput
                                    id="password"
                                    type="password"
                                    name="password"
                                    value={data.password}
                                    className="mt-1.5 block w-full rounded-xl border-slate-300 px-3.5 py-2.5 text-sm shadow-xs placeholder:text-slate-400 focus:border-primary focus:ring-primary"
                                    autoComplete="current-password"
                                    placeholder="Masukkan password admin"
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
                                    <span>Ingat sesi ini</span>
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
                                {processing ? 'Memproses...' : 'Masuk ke Dashboard'}
                            </Button>
                        </form>

                        <p className="mt-6 text-center text-xs text-slate-400">
                            Akses khusus staf KPU, Saksi, Bawaslu, &amp; Super Admin.
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
