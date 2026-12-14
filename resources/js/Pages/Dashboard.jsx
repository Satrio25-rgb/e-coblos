import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Card from '@/Components/Card';
import Badge from '@/Components/Badge';
import Button from '@/Components/Button';
import { Head, Link, usePage } from '@inertiajs/react';
import { User, Vote, CheckCircle2, ArrowRight, ShieldCheck, GraduationCap } from 'lucide-react';

export default function Dashboard() {
    const { auth } = usePage().props;
    const voter = auth?.user ?? {};

    return (
        <AuthenticatedLayout
            user={voter}
            header={
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    Dashboard Pemilih
                </h1>
            }
        >
            <Head title="Dashboard Pemilih - E-Coblos UNUSIDA" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Welcome Banner */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#006B2D] via-[#008239] to-[#009B4D] p-6 text-white shadow-sm sm:p-8">
                        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="max-w-xl">
                                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs text-white">
                                    <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                                    <span>Hak Suara Aktif</span>
                                </div>
                                <h2 className="mt-3 text-2xl font-black sm:text-3xl tracking-tight">
                                    Selamat Datang, {voter.nama}!
                                </h2>
                                <p className="mt-1.5 text-xs sm:text-sm text-green-50 leading-relaxed">
                                    Gunakan hak pilih Anda secara bijak untuk menentukan perwakilan mahasiswa terbaik.
                                </p>
                            </div>

                            <Button
                                href={route('pemilihan.index')}
                                variant="accent"
                                size="lg"
                                icon={Vote}
                                className="shadow-sm whitespace-nowrap"
                            >
                                Buka Surat Suara
                            </Button>
                        </div>
                    </div>

                    {/* Information Grid */}
                    <div className="grid gap-6 md:grid-cols-2">
                        {/* Profil Mahasiswa Card */}
                        <Card
                            title="Informasi Pemilih"
                            description="Data identitas mahasiswa terdaftar dalam DPT"
                        >
                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                    <span className="text-xs font-medium text-slate-500">
                                        Nomor Induk Mahasiswa (NIM)
                                    </span>
                                    <span className="font-mono text-sm font-bold text-slate-900">
                                        {voter.nim}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                    <span className="text-xs font-medium text-slate-500">
                                        Nama Lengkap
                                    </span>
                                    <span className="text-sm font-bold text-slate-900">
                                        {voter.nama}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                    <span className="text-xs font-medium text-slate-500">
                                        Program Studi
                                    </span>
                                    <span className="text-sm font-semibold text-slate-700">
                                        {voter.prodi ? voter.prodi.nama_prodi : 'Belum diatur'}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between pt-1">
                                    <span className="text-xs font-medium text-slate-500">
                                        Status Akun
                                    </span>
                                    <Badge tone="success" dot>
                                        DPT Aktif
                                    </Badge>
                                </div>
                            </div>
                        </Card>

                        {/* Petunjuk Pemilihan Card */}
                        <Card
                            title="Petunjuk Pemberian Suara"
                            description="Langkah-langkah dalam proses e-voting"
                        >
                            <div className="space-y-3.5 text-xs text-slate-600">
                                <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                                        1
                                    </span>
                                    <p className="leading-relaxed">
                                        Buka halaman <strong>Surat Suara</strong> dari menu navigasi atau tombol di atas.
                                    </p>
                                </div>

                                <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                                        2
                                    </span>
                                    <p className="leading-relaxed">
                                        Pelajari nomor urut, foto, serta visi &amp; misi masing-masing pasangan calon.
                                    </p>
                                </div>

                                <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                                        3
                                    </span>
                                    <p className="leading-relaxed">
                                        Klik tombol <strong>Coblos Paslon Ini</strong> dan lakukan konfirmasi pilihan.
                                    </p>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}