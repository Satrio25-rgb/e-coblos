import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import { Head, Link, useForm, usePage } from '@inertiajs/react';

export default function CandidateForm({ candidate = null, categories, periods }) {
    const { auth } = usePage().props;
    const editing = Boolean(candidate);
    const { data, setData, post, processing, errors, transform } = useForm({
        kategori_id: candidate ? String(candidate.kategori_id) : '',
        periode_id: candidate ? String(candidate.periode_id) : '',
        nomor_urut: candidate ? String(candidate.nomor_urut) : '',
        nama_paslon: candidate?.nama_paslon ?? '',
        visi: candidate?.visi ?? '',
        misi: candidate?.misi ?? '',
        foto: null,
    });

    const submit = (event) => {
        event.preventDefault();

        if (editing) {
            transform((formData) => ({ ...formData, _method: 'put' }));
            post(route('admin.candidates.update', candidate.id), { forceFormData: true });
            return;
        }

        post(route('admin.candidates.store'), { forceFormData: true });
    };

    return (
        <AuthenticatedLayout user={auth.user} header={<h2 className="text-xl font-semibold text-gray-800">{editing ? 'Edit Paslon' : 'Tambah Paslon'}</h2>}>
            <Head title={editing ? 'Edit Paslon' : 'Tambah Paslon'} />

            <div className="py-8"><div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
                <form onSubmit={submit} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 sm:p-8">
                    {editing && candidate.foto && <img src={`/storage/${candidate.foto}`} alt={candidate.nama_paslon} className="mb-6 h-40 w-40 rounded-xl object-cover" />}
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div><InputLabel value="Kategori" /><select value={data.kategori_id} onChange={(e) => setData('kategori_id', e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"><option value="">Pilih kategori</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.nama}</option>)}</select><InputError message={errors.kategori_id} className="mt-2" /></div>
                        <div><InputLabel value="Periode" /><select value={data.periode_id} onChange={(e) => setData('periode_id', e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"><option value="">Pilih periode</option>{periods.map((period) => <option key={period.id} value={period.id}>{period.nama} — {period.status}</option>)}</select><InputError message={errors.periode_id} className="mt-2" /></div>
                    </div>
                    <div className="mt-5"><InputLabel value="Nomor Urut" /><TextInput type="number" min="1" value={data.nomor_urut} className="mt-1 block w-full" onChange={(e) => setData('nomor_urut', e.target.value)} /><InputError message={errors.nomor_urut} className="mt-2" /></div>
                    <div className="mt-5"><InputLabel value="Nama Paslon (Ketua & Wakil)" /><TextInput value={data.nama_paslon} className="mt-1 block w-full" placeholder="Contoh: Ahmad & Budi" onChange={(e) => setData('nama_paslon', e.target.value)} /><InputError message={errors.nama_paslon} className="mt-2" /></div>
                    <div className="mt-5"><InputLabel value="Visi" /><textarea value={data.visi} rows="4" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" onChange={(e) => setData('visi', e.target.value)} /><InputError message={errors.visi} className="mt-2" /></div>
                    <div className="mt-5"><InputLabel value="Misi" /><textarea value={data.misi} rows="5" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" onChange={(e) => setData('misi', e.target.value)} /><InputError message={errors.misi} className="mt-2" /></div>
                    <div className="mt-5"><InputLabel value={editing ? 'Ganti Foto (opsional)' : 'Foto Paslon'} /><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setData('foto', e.target.files[0])} className="mt-1 block w-full text-sm text-gray-600 file:mr-4 file:rounded-md file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700" /><InputError message={errors.foto} className="mt-2" /></div>
                    <div className="mt-8 flex justify-end gap-3"><Link href={route('admin.candidates.index')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Batal</Link><button disabled={processing} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{processing ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Paslon'}</button></div>
                </form>
            </div></div>
        </AuthenticatedLayout>
    );
}
