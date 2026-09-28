import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import PeriodBadge from '@/Components/Public/PeriodBadge';
import CandidateCard from '@/Components/Public/CandidateCard';

export default function Welcome({ activePeriod, candidates = [], categories = [], hasPublishedResults = false }) {
    const [selectedCategory, setSelectedCategory] = useState('ALL');

    const categoryList = [
        { key: 'ALL', label: 'Semua Kategori' },
        ...categories.map((category) => ({
            key: category.nama,
            label: category.nama.replaceAll('_', ' '),
        })),
    ];

    const filteredCandidates = selectedCategory === 'ALL'
        ? candidates
        : candidates.filter((c) => c.kategori?.nama === selectedCategory);

    return (
        <>
            <Head title="Platform Pemilihan Elektronik Mahasiswa - E-Coblos" />

            <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans selection:bg-emerald-500 selection:text-white">
                
                {/* Header Navbar */}
                <header className="sticky top-0 z-40 w-full backdrop-blur-lg bg-white/80 dark:bg-slate-950/80 border-b border-slate-200/80 dark:border-slate-800/80 transition-all">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                        
                        {/* Logo & Title */}
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div>
                                <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                                    E-COBLOS <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 font-bold border border-emerald-300/50 dark:border-emerald-800">UNUSIDA</span>
                                </span>
                                <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-medium">Platform E-Voting Pemira Berkelanjutan</span>
                            </div>
                        </div>

                        {/* Right Auth Action */}
                        <div className="flex items-center gap-3">
                            <Link
                                href="/login"
                                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-600/25 hover:shadow-emerald-600/40 hover:-translate-y-0.5 transition-all duration-200"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                                </svg>
                                <span>Masuk Pemilih</span>
                            </Link>
                        </div>
                    </div>
                </header>

                {/* Hero Section */}
                <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
                    {/* Background Gradients */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-emerald-500/10 via-teal-500/5 to-transparent blur-3xl pointer-events-none"></div>

                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                        <div className="text-center max-w-3xl mx-auto space-y-6">
                            
                            {/* Active Period Status Badge */}
                            <div className="flex justify-center">
                                <PeriodBadge period={activePeriod} />
                            </div>

                            {/* Main Heading */}
                            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                                Suara Anda Menentukan Masa Depan <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400">Kampus UNUSIDA</span>
                            </h1>

                            {/* Subtitle */}
                            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                                Selamat datang di Portal Pemilihan Umum Raya (Pemira). Salurkan hak pilih Anda secara aman, cepat, dan transparan melalui platform e-voting terintegrasi.
                            </p>

                            {/* Quick CTA Links */}
                            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                                <a
                                    href="#kandidat"
                                    className="px-6 py-3 rounded-xl font-bold text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/60 hover:bg-emerald-200/80 dark:hover:bg-emerald-900/80 border border-emerald-300/60 dark:border-emerald-800 transition-all"
                                >
                                    Lihat Galeri Paslon
                                </a>
                                <a
                                    href="#tata-cara"
                                    className="px-6 py-3 rounded-xl font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-sm transition-all"
                                >
                                    Panduan Pencoblosan
                                </a>
                                {hasPublishedResults && (
                                    <Link href={route('public.results.index')} className="px-6 py-3 text-xs font-bold text-emerald-800 hover:text-emerald-600 sm:text-sm">
                                        Hasil Pemira
                                    </Link>
                                )}
                            </div>

                            {/* Quick Stats Grid */}
                            <div className="pt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
                                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                                    <span className="block text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                                        {candidates.length}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Paslon Terdaftar</span>
                                </div>
                                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                                    <span className="block text-2xl sm:text-3xl font-black text-teal-600 dark:text-teal-400">
                                        {categories.length || 4}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Kategori Pemilihan</span>
                                </div>
                                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                                    <span className="block text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400">
                                        100%
                                    </span>
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Asas LUBER JURDIL</span>
                                </div>
                                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                                    <span className="block text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
                                        {activePeriod?.status || 'AKTIF'}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Status Periode</span>
                                </div>
                            </div>

                        </div>
                    </div>
                </section>

                {/* Candidate Gallery Section */}
                <section id="kandidat" className="py-16 bg-white dark:bg-slate-900/60 border-y border-slate-200/80 dark:border-slate-800/80">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                        
                        {/* Section Title */}
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Galeri Kontestasi</span>
                                <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">
                                    Kandidat & Paslon Pemira
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                                    Kenali visi, misi, dan program kerja calon pemimpin ormawa Anda.
                                </p>
                            </div>

                            {/* Category Filter Tabs */}
                            <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                                {categoryList.map((cat) => (
                                    <button
                                        key={cat.key}
                                        onClick={() => setSelectedCategory(cat.key)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                            selectedCategory === cat.key
                                                ? 'bg-emerald-600 text-white shadow-sm'
                                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                        }`}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Candidates Cards Grid */}
                        {filteredCandidates.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                {filteredCandidates.map((candidate) => (
                                    <CandidateCard key={candidate.id} candidate={candidate} />
                                ))}
                            </div>
                        ) : (
                            <div className="p-12 text-center rounded-3xl bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800">
                                <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 mx-auto flex items-center justify-center mb-4">
                                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                </div>
                                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Belum Ada Paslon Terdaftar</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                                    {selectedCategory === 'ALL'
                                        ? 'Belum ada data kandidat yang terdaftar pada periode aktif saat ini.'
                                        : `Belum ada data kandidat untuk kategori ${selectedCategory}.`}
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* Voting Guidelines Section */}
                <section id="tata-cara" className="py-16 bg-slate-50 dark:bg-slate-950">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                        
                        <div className="text-center max-w-2xl mx-auto">
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Petunjuk Pemilih</span>
                            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">
                                4 Langkah Mudah Pencoblosan Digital
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2">
                                Ikuti tahapan berikut untuk memberikan hak suara Anda secara sah pada platform E-Coblos.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-emerald-500 transition-colors">
                                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 font-black text-xl flex items-center justify-center mb-4">
                                    01
                                </div>
                                <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2">Login dengan NIM</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                    Gunakan NIM mahasiswa dan password DPT yang telah terdaftar untuk masuk ke bilik suara digital.
                                </p>
                            </div>

                            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-emerald-500 transition-colors">
                                <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-400 font-black text-xl flex items-center justify-center mb-4">
                                    02
                                </div>
                                <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2">Cek Hak Pilih</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                    Sistem akan menampilkan daftar surat suara yang berhak Anda pilih sesuai fakultas dan prodi.
                                </p>
                            </div>

                            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-emerald-500 transition-colors">
                                <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400 font-black text-xl flex items-center justify-center mb-4">
                                    03
                                </div>
                                <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2">Coblos Paslon</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                    Pilih paslon favorit Anda pada masing-masing kategori surat suara, lalu tekan tombol konfirmasi.
                                </p>
                            </div>

                            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-emerald-500 transition-colors">
                                <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 font-black text-xl flex items-center justify-center mb-4">
                                    04
                                </div>
                                <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2">Simpan Resi</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                    Suara Anda terekam secara anonim. Dapatkan bukti timestamp digital pencoblosan selesai.
                                </p>
                            </div>
                        </div>

                    </div>
                </section>

                {/* Footer */}
                <footer className="py-12 bg-white dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">
                                E
                            </div>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                E-Coblos Platform Pemira Multi-Periode &copy; {new Date().getFullYear()} Komisi Pemilihan Umum Mahasiswa UNUSIDA.
                            </span>
                        </div>

                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Dikembangkan dengan Laravel 10 & Inertia React.
                        </div>
                    </div>
                </footer>

            </div>
        </>
    );
}
