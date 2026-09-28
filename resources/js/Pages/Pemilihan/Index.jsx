import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import { Head, router, usePage } from '@inertiajs/react';

export default function Index({ candidates }) {
    const { auth, errors, flash } = usePage().props;
    const voter = auth.user;
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submitVote = () => {
        if (!selectedCandidate || isSubmitting) return;

        setIsSubmitting(true);

        router.post('/pemilihan/vote', {
            candidate_id: selectedCandidate.id,
        }, {
            preserveScroll: true,
            onSuccess: () => setSelectedCandidate(null),
            onFinish: () => setIsSubmitting(false),
        });
    };

    return (
        <AuthenticatedLayout
            user={voter}
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Surat Suara
                </h2>
            }
        >
            <Head title="Surat Suara" />

            <div className="py-8 sm:py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-8 text-center">
                        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
                            E-Voting
                        </p>
                        <h1 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">
                            Pilih Kandidat Anda
                        </h1>
                        <p className="mx-auto mt-3 max-w-2xl text-gray-600">
                            Kenali visi dan misi setiap pasangan calon sebelum menentukan pilihan.
                        </p>
                    </div>

                    {flash?.success && (
                        <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
                            {flash.success}
                        </div>
                    )}

                    {errors.candidate_id && (
                        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                            {errors.candidate_id}
                        </div>
                    )}

                    {candidates.length > 0 ? (
                        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                            {candidates.map((candidate) => (
                                <article
                                    key={candidate.id}
                                    className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                                >
                                    <div className="relative flex h-52 items-center justify-center bg-gradient-to-br from-indigo-600 to-violet-700">
                                        <span className="absolute left-5 top-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl font-bold text-indigo-700 shadow">
                                            {candidate.nomor_urut}
                                        </span>

                                        <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/40 bg-white/20 text-white">
                                            <svg
                                                className="h-14 w-14"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth="1.5"
                                                    d="M5.121 17.804A4 4 0 019 15h6a4 4 0 013.879 2.804M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                                />
                                            </svg>
                                        </div>
                                    </div>

                                    <div className="p-6">
                                        <p className="text-sm font-medium text-indigo-600">
                                            Paslon Nomor {candidate.nomor_urut}
                                        </p>
                                        <h2 className="mt-1 text-xl font-bold text-gray-900">
                                            {candidate.nama_paslon}
                                        </h2>

                                        <div className="mt-5 space-y-4">
                                            <div>
                                                <h3 className="text-sm font-semibold text-gray-900">Visi</h3>
                                                <p className="mt-1 text-sm leading-6 text-gray-600">
                                                    {candidate.visi}
                                                </p>
                                            </div>

                                            <div>
                                                <h3 className="text-sm font-semibold text-gray-900">Misi</h3>
                                                <p className="mt-1 whitespace-pre-line text-sm leading-6 text-gray-600">
                                                    {candidate.misi}
                                                </p>
                                            </div>
                                        </div>

                                        <PrimaryButton
                                            type="button"
                                            onClick={() => setSelectedCandidate(candidate)}
                                            disabled={isSubmitting}
                                            className="mt-6 w-full justify-center bg-indigo-600 hover:bg-indigo-700 focus:bg-indigo-700"
                                        >
                                            Coblos Paslon Ini
                                        </PrimaryButton>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl bg-white p-10 text-center shadow-sm ring-1 ring-gray-200">
                            <p className="text-gray-600">
                                Belum ada kandidat yang tersedia untuk dipilih.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {selectedCandidate && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="vote-confirmation-title"
                >
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z" />
                            </svg>
                        </div>

                        <h2 id="vote-confirmation-title" className="mt-4 text-xl font-bold text-gray-900">
                            Konfirmasi Pilihan Anda
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-gray-600">
                            Anda akan memilih <span className="font-semibold text-gray-900">{selectedCandidate.nama_paslon}</span> sebagai Paslon Nomor {selectedCandidate.nomor_urut}.
                        </p>
                        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-800">
                            Pastikan pilihan Anda benar. Suara yang telah dikirim tidak dapat dibatalkan atau diubah.
                        </p>

                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setSelectedCandidate(null)}
                                disabled={isSubmitting}
                                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <PrimaryButton
                                type="button"
                                onClick={submitVote}
                                disabled={isSubmitting}
                                className="justify-center bg-indigo-600 hover:bg-indigo-700 focus:bg-indigo-700"
                            >
                                {isSubmitting ? 'Merekam Suara...' : 'Ya, Coblos Sekarang'}
                            </PrimaryButton>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
