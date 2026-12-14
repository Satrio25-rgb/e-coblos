import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, usePage } from '@inertiajs/react';

export default function Index({ ballots, hasVoted = false, activePeriod }) {
    const { auth, flash } = usePage().props;
    const [activeCandidate, setActiveCandidate] = useState(null);
    const [confirming, setConfirming] = useState(false);
    const { data, setData, post, processing, errors } = useForm({ selections: {} });
    const activeBallots = ballots.filter((ballot) => ballot.candidates.length > 0);
    const completed = activeBallots.length > 0 && activeBallots.every((ballot) => data.selections[ballot.key]);

    const chooseCandidate = (ballotKey, candidateId) => {
        setData('selections', { ...data.selections, [ballotKey]: candidateId });
    };

    const submit = () => {
        if (!completed || processing) return;

        post(route('pemilihan.vote'), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout user={auth.user} header={<h2 className="text-xl font-semibold text-gray-800">Surat Suara</h2>}>
            <Head title="Surat Suara" />

            <div className="py-8 sm:py-12"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <section className="rounded-2xl border border-unusida-green-dark bg-unusida-green px-6 py-8 text-white shadow-lg sm:px-10"><p className="text-sm font-semibold uppercase tracking-widest text-unusida-yellow">E-Coblos UNUSIDA</p><h1 className="mt-2 text-3xl font-bold">Surat Suara Mahasiswa</h1><p className="mt-3 max-w-3xl text-green-100">Pilih satu pasangan calon pada setiap kategori yang tersedia. Pilihan tidak dapat diubah setelah dikirim.</p></section>
                {flash?.success && <div className="mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{flash.success}</div>}
                {hasVoted && <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">Anda sudah menggunakan hak pilih.</div>}
                {errors.selections && <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{errors.selections}</div>}

                <div className="mt-8 space-y-8">{activeBallots.map((ballot, index) => <section key={ballot.key} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 sm:p-8"><div className="mb-6 flex items-center gap-4"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-unusida-green text-sm font-bold text-white">{index + 1}</span><div><h2 className="text-xl font-bold text-gray-900">{ballot.title}</h2><p className="text-sm text-gray-500">Pilih satu pasangan calon.</p></div></div><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{ballot.candidates.map((candidate) => { const selected = Number(data.selections[ballot.key]) === candidate.id; return <article key={candidate.id} className={`overflow-hidden rounded-xl border-2 bg-white transition ${selected ? 'border-unusida-green shadow-lg' : 'border-gray-200'}`}><img src={candidate.foto ? `/storage/${candidate.foto}` : 'https://placehold.co/600x360?text=Paslon'} alt={candidate.nama_paslon} className="h-44 w-full object-cover" onError={(event) => { event.currentTarget.src = 'https://placehold.co/600x360?text=Paslon'; }} /><div className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-unusida-green">Nomor Urut {candidate.nomor_urut}</p><h3 className="mt-1 text-lg font-bold text-gray-900">{candidate.nama_paslon}</h3></div><input type="radio" name={ballot.key} checked={selected} onChange={() => chooseCandidate(ballot.key, candidate.id)} className="mt-1 h-5 w-5 border-gray-300 text-unusida-green focus:ring-unusida-green" /></div><button type="button" onClick={() => setActiveCandidate(candidate)} className="mt-5 text-sm font-semibold text-unusida-green hover:text-unusida-green-dark">Lihat Visi & Misi</button><button type="button" onClick={() => chooseCandidate(ballot.key, candidate.id)} className={`mt-4 w-full rounded-lg px-4 py-2 text-sm font-semibold transition ${selected ? 'bg-unusida-green text-white' : 'border border-unusida-green text-unusida-green hover:bg-green-50'}`}>{selected ? 'Pilihan Anda' : 'Pilih Paslon Ini'}</button></div></article>; })}</div></section>)}</div>

                {activeBallots.length === 0 || hasVoted ? <div className="mt-8 rounded-xl bg-white p-10 text-center text-gray-600 shadow-sm ring-1 ring-gray-200">{hasVoted ? 'Hak pilih Anda telah digunakan.' : 'Belum ada surat suara yang tersedia untuk Anda.'}</div> : <div className="sticky bottom-4 mt-8 rounded-2xl border border-gray-200 bg-white/95 p-4 shadow-lg backdrop-blur sm:flex sm:items-center sm:justify-between"><p className="text-sm text-gray-600">{Object.keys(data.selections).length} dari {activeBallots.length} kategori telah dipilih.</p><button type="button" disabled={!completed || processing} onClick={() => setConfirming(true)} className="mt-3 w-full rounded-lg bg-unusida-green px-5 py-3 text-sm font-semibold text-white hover:bg-unusida-green-dark disabled:cursor-not-allowed disabled:opacity-50 sm:mt-0 sm:w-auto">{processing ? 'Merekam Suara...' : 'Submit Suara'}</button></div>}
            </div></div>

            {activeCandidate && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/60 p-4"><div role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-unusida-green">Paslon Nomor {activeCandidate.nomor_urut}</p><h2 className="mt-1 text-2xl font-bold text-gray-900">{activeCandidate.nama_paslon}</h2></div><button type="button" onClick={() => setActiveCandidate(null)} className="text-2xl leading-none text-gray-400 hover:text-gray-700">×</button></div><div className="mt-6 space-y-5"><div><h3 className="font-bold text-gray-900">Visi</h3><p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-600">{activeCandidate.visi}</p></div><div><h3 className="font-bold text-gray-900">Misi</h3><p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-600">{activeCandidate.misi}</p></div></div><button type="button" onClick={() => setActiveCandidate(null)} className="mt-7 rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white hover:bg-unusida-green-dark">Tutup</button></div></div>}
            {confirming && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/60 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-bold text-gray-900">Konfirmasi pilihan</h2><p className="mt-3 text-sm text-gray-600">Apakah Anda yakin dengan pilihan ini?</p><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setConfirming(false)} className="rounded-lg border px-4 py-2 text-sm font-semibold">Batal</button><button type="button" onClick={() => { setConfirming(false); submit(); }} className="rounded-lg bg-unusida-green px-4 py-2 text-sm font-semibold text-white">Ya, kirim suara</button></div></div></div>}
        </AuthenticatedLayout>
    );
}
