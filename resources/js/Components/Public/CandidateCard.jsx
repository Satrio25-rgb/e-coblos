import React, { useState } from 'react';

export default function CandidateCard({ candidate }) {
    const [showDetail, setShowDetail] = useState(false);

    const getCategoryBadge = (categoryName) => {
        switch (categoryName) {
            case 'PRESMA':
                return {
                    label: 'President Mahasiswa (BEMU)',
                    color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
                };
            case 'DPM':
                return {
                    label: 'Dewan Perwakilan Mahasiswa',
                    color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
                };
            case 'BEM_FAKULTAS':
                return {
                    label: candidate.fakultas ? `BEM ${candidate.fakultas.nama_fakultas}` : 'BEM Fakultas',
                    color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800',
                };
            case 'HIMA_PRODI':
                return {
                    label: candidate.prodi ? `HIMA ${candidate.prodi.nama_prodi}` : 'HIMA Prodi',
                    color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 border-sky-200 dark:border-sky-800',
                };
            default:
                return {
                    label: categoryName || 'Kandidat',
                    color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
                };
        }
    };

    const categoryInfo = getCategoryBadge(candidate.kategori?.nama);

    const photoUrl = candidate.foto
        ? (candidate.foto.startsWith('http') ? candidate.foto : `/storage/${candidate.foto}`)
        : null;

    return (
        <div className="group relative flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-lg shadow-slate-200/50 dark:shadow-none hover:shadow-xl hover:border-emerald-500/40 transition-all duration-300 overflow-hidden">
            {/* Top Header & Number Badge */}
            <div className="relative h-48 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 overflow-hidden flex items-center justify-center">
                <div className="absolute inset-0 bg-dots-pattern opacity-10"></div>
                
                {photoUrl ? (
                    <img
                        src={photoUrl}
                        alt={candidate.nama_paslon}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                        <div className="w-20 h-20 rounded-full bg-emerald-900/50 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-2xl mb-2">
                            {candidate.nomor_urut}
                        </div>
                        <span className="text-xs text-slate-400">Foto Paslon Belum Diunggah</span>
                    </div>
                )}

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-80"></div>

                {/* Candidate Number Badge */}
                <div className="absolute top-3 left-3 bg-emerald-600 text-white font-extrabold text-sm px-3.5 py-1.5 rounded-full shadow-lg border border-emerald-400/30 flex items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-wider font-semibold opacity-80">No.</span>
                    <span className="text-base">{candidate.nomor_urut}</span>
                </div>

                {/* Category Badge */}
                <div className="absolute top-3 right-3 max-w-[65%]">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-md truncate shadow-sm ${categoryInfo.color}`}>
                        {categoryInfo.label}
                    </span>
                </div>
            </div>

            {/* Candidate Content Body */}
            <div className="p-6 flex-1 flex flex-col justify-between bg-white dark:bg-slate-900">
                <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
                        {candidate.nama_paslon}
                    </h3>
                    
                    {/* Scope metadata */}
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span>
                            {candidate.prodi ? candidate.prodi.nama_prodi : (candidate.fakultas ? candidate.fakultas.nama_fakultas : 'Tingkat Universitas')}
                        </span>
                    </div>

                    {/* Visi Teaser */}
                    <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">Visi Utama</span>
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed italic">
                            "{candidate.visi}"
                        </p>
                    </div>
                </div>

                {/* Detail Modal Trigger */}
                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <button
                        onClick={() => setShowDetail(true)}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/80 transition-all duration-200"
                    >
                        <span>Lihat Visi & Misi Lengkap</span>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Visi Misi Modal */}
            {showDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
                    <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
                        
                        {/* Modal Header */}
                        <div className="p-5 bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="w-10 h-10 rounded-full bg-emerald-500 font-extrabold text-lg flex items-center justify-center text-white shadow-md">
                                    {candidate.nomor_urut}
                                </span>
                                <div>
                                    <h4 className="font-bold text-base leading-tight">{candidate.nama_paslon}</h4>
                                    <span className="text-xs text-emerald-400 font-medium">{categoryInfo.label}</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowDetail(false)}
                                className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto space-y-6 text-sm">
                            {/* Visi */}
                            <div>
                                <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2 flex items-center gap-2">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                    Visi Kandidat
                                </h5>
                                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                                    {candidate.visi}
                                </div>
                            </div>

                            {/* Misi */}
                            <div>
                                <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2 flex items-center gap-2">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 002 2h2a2 2 0 002-2m-6 9l2 2 4-4" />
                                    </svg>
                                    Misi Kandidat
                                </h5>
                                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                                    {candidate.misi}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                            <button
                                onClick={() => setShowDetail(false)}
                                className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md transition-colors"
                            >
                                Tutup Detail
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
