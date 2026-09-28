import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import { Head, useForm } from '@inertiajs/react';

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
        <div className="flex min-h-screen items-center justify-center bg-unusida-bg px-4 py-8 sm:py-12">
            <Head title="Login Admin" />

            <main className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2">
                <section className="relative overflow-hidden bg-unusida-green p-8 text-white sm:p-12">
                    <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-unusida-green-light/70" />
                    <div className="absolute -bottom-28 -left-20 h-64 w-64 rounded-full border-[28px] border-unusida-yellow/30" />

                    <div className="relative flex h-full flex-col">
                        <div className="inline-flex w-fit items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-unusida-yellow text-lg font-black text-unusida-green-dark">
                                NU
                            </div>
                            <span className="text-xl font-bold tracking-wide">UNUSIDA</span>
                        </div>

                        <div className="my-10">
                            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-unusida-yellow">
                                E-Coblos UNUSIDA
                            </p>
                            <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
                                Selamat Datang di{' '}
                                <span className="text-unusida-yellow">Admin E-Coblos</span>
                            </h1>
                            <p className="mt-5 max-w-sm text-sm leading-6 text-green-100 sm:text-base">
                                Kelola proses pemilihan dengan aman, transparan, dan terintegrasi.
                            </p>
                        </div>

                        <ul className="space-y-4 text-sm text-green-50">
                            {[
                                'Kelola data pemilih dan kandidat',
                                'Pantau partisipasi pemilih secara real-time',
                                'Akses laporan quick count pemilihan',
                            ].map((feature) => (
                                <li key={feature} className="flex items-center gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-unusida-yellow text-unusida-green-dark">
                                        ✓
                                    </span>
                                    {feature}
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="p-8 sm:p-12">
                    <div className="mx-auto max-w-sm">
                        <p className="text-sm font-semibold uppercase tracking-wider text-unusida-green">
                            Portal Administrator
                        </p>
                        <h2 className="mt-2 text-2xl font-bold text-gray-900">Masuk ke akun Anda</h2>
                        <p className="mt-2 text-sm text-gray-500">
                            Gunakan email dan password akun administrasi.
                        </p>

                        <form onSubmit={submit} className="mt-8 space-y-5">
                            <div>
                                <InputLabel htmlFor="email" value="Email" />
                            <TextInput
                                id="email"
                                type="email"
                                name="email"
                                value={data.email}
                                className="mt-1 block w-full"
                                autoComplete="username"
                                autoFocus
                                onChange={(event) => setData('email', event.target.value)}
                            />
                            <InputError message={errors.email} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="password" value="Password" />
                            <TextInput
                                id="password"
                                type="password"
                                name="password"
                                value={data.password}
                                className="mt-1 block w-full"
                                autoComplete="current-password"
                                onChange={(event) => setData('password', event.target.value)}
                            />
                            <InputError message={errors.password} className="mt-2" />
                            </div>

                            <label className="flex cursor-pointer items-center gap-3">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(event) => setData('remember', event.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-unusida-green focus:ring-unusida-green"
                                />
                                <span className="text-sm text-gray-600">Ingat saya</span>
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex w-full items-center justify-center rounded-lg bg-unusida-green px-4 py-3 text-sm font-semibold text-white transition hover:bg-unusida-green-dark focus:outline-none focus:ring-2 focus:ring-unusida-green focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {processing ? 'Memproses...' : 'Masuk ke Dashboard'}
                            </button>
                        </form>

                        <p className="mt-8 text-center text-xs text-gray-400">
                            Akses ini khusus untuk staf administrasi E-Coblos UNUSIDA.
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
