import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import Card from '@/Components/Card';
import Button from '@/Components/Button';
import Badge from '@/Components/Badge';
import EmptyState from '@/Components/EmptyState';
import Modal from '@/Components/Modal';
import {
    Users,
    CheckCircle2,
    TrendingUp,
    ArrowRight,
    LogIn,
    FileText,
    Calendar,
    Award,
    X,
    Vote,
    ShieldCheck,
    UserRound,
    ClipboardCheck,
    Clock3,
    ChevronRight,
    ScrollText,
} from 'lucide-react';

const number = new Intl.NumberFormat('id-ID');

function VotingIllustration() {
    return (
        <>
            <div className="hero-artwork-glow pointer-events-none absolute right-[8%] top-1/2 z-0 h-[32rem] w-[32rem] -translate-y-1/2 rounded-full bg-[#91FFC1]/15 blur-3xl" />
            <div className="hero-artwork-overlay pointer-events-none absolute right-[-8%] top-1/2 z-10 h-[90%] w-[65%] -translate-y-1/2" />
            <img
                src="/images/e-coblos-hero.png"
                alt="Mahasiswa menggunakan E-Coblos untuk memberikan suara"
                className="hero-artwork absolute h-auto object-contain"
            />
        </>
    );
}

export default function Landing({ activePeriod, candidates = [], categories = [], statistics = {}, hasPublishedResults = false }) {
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const periodStatusLabel = { OPEN: 'Pemira sedang berlangsung', PUBLISHED: 'Hasil telah dipublikasikan', FINALIZE: 'Menunggu pengumuman resmi', CLOSE: 'Pemungutan suara selesai' }[activePeriod?.status] ?? 'Pemira Belum Dibuka';
    const statCards = [
        { label: 'Total DPT', value: statistics.totalDpt ?? 0, icon: Users, note: 'Mahasiswa terdaftar' },
        { label: 'Sudah memilih', value: statistics.votesIn ?? 0, icon: CheckCircle2, note: 'Suara sah terekam' },
        { label: 'Partisipasi', value: `${statistics.participationRate ?? 0}%`, icon: TrendingUp, note: 'Tingkat kehadiran pemilih' },
    ];
    const timeline = [
        { icon: Calendar, title: 'Pendaftaran & verifikasi', desc: 'Data pemilih dan kandidat diverifikasi panitia.', date: activePeriod?.start_date ? new Date(activePeriod.start_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Tahap 01' },
        { icon: Vote, title: 'Masa pemungutan suara', desc: 'Gunakan hak suara Anda secara online dan rahasia.', date: activePeriod?.status === 'OPEN' ? 'Berlangsung' : 'Tahap 02' },
        { icon: Award, title: 'Pengumuman hasil', desc: 'Rekap suara diumumkan secara transparan.', date: activePeriod?.end_date ? new Date(activePeriod.end_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Tahap 03' },
    ];

    return (
        <>
            <Head title="E-Coblos UNUSIDA - Pemilihan Umum Raya Mahasiswa" />
            <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-800">
                <Navbar links={[{ label: 'Kandidat', href: '#kandidat' }, { label: 'Tahapan', href: '#tahapan' }, { label: 'Cara memilih', href: '#panduan' }, ...(hasPublishedResults ? [{ label: 'Hasil Pemira', href: route('public.results.index') }] : [])]} action={<Button href={route('login')} variant="primary" size="sm" icon={LogIn}>Masuk Pemilih</Button>} />
                <main>
                    <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#005423] via-[#006B2D] to-[#009B4D] text-white">
                        <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-[#009B4D]/70 blur-3xl" />
                        <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#43D98A]/15 blur-3xl" />
                        <div className="pointer-events-none absolute right-[8%] top-1/2 h-[40rem] w-[40rem] -translate-y-1/2 bg-[radial-gradient(ellipse,rgba(112,255,180,0.25)_0%,rgba(57,204,127,0.12)_42%,transparent_72%)] blur-2xl" />
                        <div className="pointer-events-none absolute -bottom-44 left-[28%] h-[32rem] w-[32rem] rounded-full bg-[#00391d]/35 blur-3xl" />
                        <div className="mx-auto grid min-h-[34rem] max-w-7xl items-center gap-10 px-4 pt-20 pb-14 sm:px-6 sm:pt-24 sm:pb-20 lg:min-h-[32rem] lg:grid-cols-[.88fr_1.12fr] lg:px-8 lg:py-14 xl:min-h-[34rem]">
                            <div className="relative z-20 max-w-2xl lg:py-6">
                                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-emerald-50 backdrop-blur-sm"><Calendar className="h-3.5 w-3.5 text-[#FBBF24]" /><span>{periodStatusLabel}</span></div>
                                <h1 className="mt-6 text-4xl font-black leading-[1.02] tracking-tight sm:text-5xl lg:text-[3.45rem] xl:text-6xl">Satu suara untuk kampus yang lebih berarti.</h1>
                                <p className="mt-5 max-w-xl text-sm leading-7 text-emerald-50 sm:text-base">E-Coblos adalah portal pemilihan mahasiswa UNUSIDA yang aman, mudah, dan transparan. Kenali kandidatnya, tentukan pilihanmu, dan ikut membentuk masa depan kampus.</p>
                                <div className="mt-8 flex flex-wrap gap-3"><Button href={route('login')} variant="accent" size="lg" icon={LogIn} className="shadow-lg">Mulai Memilih</Button><Button href="#kandidat" variant="secondary" size="lg" icon={Users} className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">Lihat Kandidat</Button></div>
                                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-emerald-100"><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#FBBF24]" />Terpercaya &amp; rahasia</span><span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4 text-[#FBBF24]" />Akses 24/7 selama periode</span><span className="inline-flex items-center gap-2"><ScrollText className="h-4 w-4 text-[#FBBF24]" />Audit transparan</span></div>
                            </div>
                            <div className="z-10 w-full lg:col-start-2 lg:row-start-1 lg:min-h-[30rem]"><VotingIllustration /></div>
                        </div>
                    </section>

                    <section className="relative z-20 mx-auto -mt-7 max-w-7xl px-4 sm:px-6 lg:px-8"><div className="grid gap-4 sm:grid-cols-3">{statCards.map(({ label, value, icon: Icon, note }) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/50"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</p><p className="mt-2 text-3xl font-black tracking-tight text-slate-900">{typeof value === 'number' ? number.format(value) : value}</p><p className="mt-1 text-xs text-slate-500">{note}</p></div><span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-[#006B2D]"><Icon className="h-5 w-5" /></span></div></div>)}</div></section>

                    <section id="tahapan" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8"><div className="mb-9 max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#009B4D]">Alur Pemira</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Ikuti setiap tahapnya</h2><p className="mt-3 text-sm leading-6 text-slate-500">Semua proses dirancang ringkas dan transparan agar setiap mahasiswa dapat berpartisipasi dengan percaya diri.</p></div><div className="grid gap-4 md:grid-cols-3">{timeline.map(({ icon: Icon, title, desc, date }, index) => <div key={title} className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-[#006B2D]"><Icon className="h-5 w-5" /></span><span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700">{date}</span></div><p className="mt-5 text-xs font-bold uppercase tracking-widest text-slate-400">0{index + 1}</p><h3 className="mt-1 text-lg font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{desc}</p>{index < timeline.length - 1 && <ChevronRight className="absolute -right-4 top-1/2 z-10 hidden h-7 w-7 -translate-y-1/2 rounded-full border border-slate-200 bg-white p-1 text-slate-400 md:block" />}</div>)}</div></section>

                    <section id="kandidat" className="scroll-mt-20 bg-white py-20"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="mb-9 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#009B4D]">Kontestasi Pemira</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Kenali kandidat pilihanmu</h2><p className="mt-3 text-sm text-slate-500">Pelajari visi dan misi sebelum menentukan suara.</p></div>{activePeriod && <Badge tone="primary">{candidates.length} Paslon <span aria-hidden="true">•</span> {categories.length} Kategori</Badge>}</div>{!activePeriod ? <Card className="p-8"><EmptyState icon={Calendar} title="Belum Ada Periode Pemira Aktif" description="Daftar pasangan calon akan ditampilkan setelah panitia membuka periode pemilihan resmi." actionLabel="Masuk Portal Pemilih" actionHref={route('login')} actionIcon={LogIn} /></Card> : candidates.length === 0 ? <Card className="p-8"><EmptyState icon={Users} title="Belum Ada Data Kandidat" description="Kandidat paslon untuk periode ini belum ditetapkan oleh panitia Pemira." /></Card> : <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{candidates.slice(0, 3).map((cand) => <article key={cand.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><div className="relative h-52 overflow-hidden bg-emerald-50"><img src={cand.foto ? `/storage/${cand.foto}` : 'https://placehold.co/800x500?text=Paslon'} alt={cand.nama_paslon} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" onError={(e) => { e.currentTarget.src = 'https://placehold.co/800x500?text=Paslon'; }} /><span className="absolute left-4 top-4 rounded-xl bg-slate-900/85 px-3 py-1.5 text-xs font-black text-white">No. {cand.nomor_urut}</span><span className="absolute right-4 top-4 rounded-xl bg-white/90 px-3 py-1.5 text-[11px] font-bold capitalize text-[#006B2D] backdrop-blur">{cand.kategori?.nama?.replaceAll('_', ' ') ?? 'Pemira'}</span></div><div className="flex flex-1 flex-col p-5"><h3 className="text-lg font-bold text-slate-900">{cand.nama_paslon}</h3><p className="mt-2 line-clamp-3 text-sm italic leading-6 text-slate-500">“{cand.visi ?? 'Visi belum dicantumkan'}”</p><Button variant="secondary" size="sm" className="mt-5 w-full" icon={FileText} onClick={() => setSelectedCandidate(cand)}>Lihat Visi &amp; Misi</Button></div></article>)}</div>}</div></section>

                    <section id="panduan" className="scroll-mt-20 bg-[#F8FAFC] py-20"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="mx-auto mb-10 max-w-xl text-center"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#009B4D]">Panduan singkat</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Cara memilih</h2><p className="mt-3 text-sm leading-6 text-slate-500">Tiga langkah sederhana untuk menyuarakan pilihanmu.</p></div><div className="grid gap-5 md:grid-cols-3">{[{ icon: UserRound, title: 'Masuk ke portal', desc: 'Login menggunakan NIM dan password terdaftar.' }, { icon: ClipboardCheck, title: 'Pelajari kandidat', desc: 'Baca visi, misi, dan program kerja setiap paslon.' }, { icon: CheckCircle2, title: 'Kirim suara', desc: 'Pilih paslon, konfirmasi, dan suara tersimpan secara rahasia.' }].map(({ icon: Icon, title, desc }, index) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#006B2D] text-white shadow-lg shadow-emerald-900/10"><Icon className="h-5 w-5" /></span><p className="mt-5 text-xs font-bold text-[#009B4D]">LANGKAH 0{index + 1}</p><h3 className="mt-1 text-lg font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{desc}</p></div>)}</div></div></section>

                    {hasPublishedResults && <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:flex-row sm:items-center"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#006B2D] text-white"><Award className="h-5 w-5" /></span><div><h3 className="font-bold text-slate-900">Hasil Pemira telah dipublikasikan</h3><p className="mt-1 text-xs text-slate-600">Lihat rekapitulasi suara resmi dari panitia.</p></div></div><Button href={route('public.results.index')} variant="primary" size="sm" icon={ArrowRight}>Buka Hasil Pemira</Button></div></section>}
                </main>
                <footer className="border-t border-slate-200 bg-white py-9 text-center text-xs text-slate-500"><p className="font-bold text-slate-800">E-COBLOS <span className="text-[#FBBF24]">•</span> UNIVERSITAS NAHDLATUL ULAMA SIDOARJO</p><p className="mt-2 text-slate-400">Sistem Pemilihan Umum Raya Kampus berbasis elektronik yang aman dan transparan</p></footer>
            </div>
            <Modal show={Boolean(selectedCandidate)} onClose={() => setSelectedCandidate(null)} maxWidth="lg"><div className="p-6"><div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4"><div><span className="text-xs font-bold uppercase tracking-wider text-[#009B4D]">Nomor Urut {selectedCandidate?.nomor_urut}</span><h2 className="mt-1 text-xl font-black text-slate-900">{selectedCandidate?.nama_paslon}</h2><p className="text-xs capitalize text-slate-500">{selectedCandidate?.kategori?.nama?.replaceAll('_', ' ')}</p></div><button type="button" onClick={() => setSelectedCandidate(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button></div><div className="mt-4 space-y-4 text-sm text-slate-600"><div><h3 className="mb-1 font-bold text-slate-900">Visi</h3><p className="rounded-xl bg-slate-50 p-3 leading-relaxed">{selectedCandidate?.visi || 'Tidak ada visi yang dicantumkan.'}</p></div><div><h3 className="mb-1 font-bold text-slate-900">Misi</h3><div className="rounded-xl bg-slate-50 p-3 leading-relaxed whitespace-pre-line">{selectedCandidate?.misi || 'Tidak ada misi yang dicantumkan.'}</div></div></div><div className="mt-6 flex justify-end"><Button variant="secondary" size="sm" onClick={() => setSelectedCandidate(null)}>Tutup</Button></div></div></Modal>
        </>
    );
}
