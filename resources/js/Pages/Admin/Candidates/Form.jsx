import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import Button from '@/Components/Button';
import Card from '@/Components/Card';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';

export const CATEGORY_LABELS = {
    PRESMA: 'PRESMA',
    DPM: 'DPM',
    BEM_FAKULTAS: 'BEM Fakultas',
    HIMA_PRODI: 'HIMA Program Studi',
};

export function formatCategoryLabel(nama) {
    if (!nama) return 'Pemira';
    return CATEGORY_LABELS[nama] ?? nama.replaceAll('_', ' ');
}

export default function CandidateForm({
    candidate = null,
    categories = [],
    periods = [],
    fakultas = [],
    prodis = [],
}) {
    const { auth } = usePage().props;
    const editing = Boolean(candidate);

    const initialProdiId = candidate?.prodi_id ? String(candidate.prodi_id) : '';
    const initialFakultasId = candidate?.fakultas_id
        ? String(candidate.fakultas_id)
        : initialProdiId
          ? String(prodis.find((p) => String(p.id) === initialProdiId)?.fakultas_id ?? '')
          : '';

    const { data, setData, post, processing, errors, transform } = useForm({
        kategori_id: candidate ? String(candidate.kategori_id) : '',
        periode_id: candidate ? String(candidate.periode_id) : '',
        fakultas_id: initialFakultasId,
        prodi_id: initialProdiId,
        nomor_urut: candidate ? String(candidate.nomor_urut) : '',
        nama_paslon: candidate?.nama_paslon ?? '',
        visi: candidate?.visi ?? '',
        misi: candidate?.misi ?? '',
        foto: null,
    });

    const selectedCategory = categories.find((cat) => String(cat.id) === String(data.kategori_id));
    const categoryName = selectedCategory?.nama ?? '';
    const showFakultas = categoryName === 'BEM_FAKULTAS' || categoryName === 'HIMA_PRODI';
    const showProdi = categoryName === 'HIMA_PRODI';

    const filteredProdis = data.fakultas_id
        ? prodis.filter((prodi) => String(prodi.fakultas_id) === String(data.fakultas_id))
        : [];

    const handleCategoryChange = (e) => {
        const nextKategoriId = e.target.value;
        const nextCategory = categories.find((cat) => String(cat.id) === String(nextKategoriId));
        const nextName = nextCategory?.nama ?? '';

        if (nextName === 'BEM_FAKULTAS') {
            setData((prev) => ({
                ...prev,
                kategori_id: nextKategoriId,
                prodi_id: '',
            }));
        } else if (nextName === 'HIMA_PRODI') {
            setData((prev) => ({
                ...prev,
                kategori_id: nextKategoriId,
            }));
        } else {
            setData((prev) => ({
                ...prev,
                kategori_id: nextKategoriId,
                fakultas_id: '',
                prodi_id: '',
            }));
        }
    };

    const handleFakultasChange = (e) => {
        const nextFakultasId = e.target.value;
        setData((prev) => ({
            ...prev,
            fakultas_id: nextFakultasId,
            prodi_id: '',
        }));
    };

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
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex items-center gap-3">
                    <Link
                        href={route('admin.candidates.index')}
                        className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                        {editing ? 'Edit Pasangan Calon' : 'Tambah Pasangan Calon'}
                    </h1>
                </div>
            }
        >
            <Head title={editing ? 'Edit Pasangan Calon' : 'Tambah Pasangan Calon'} />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
                    <Card>
                        <form onSubmit={submit} className="space-y-5">
                            {editing && candidate.foto && (
                                <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4 border border-slate-200">
                                    <img
                                        src={`/storage/${candidate.foto}`}
                                        alt={candidate.nama_paslon}
                                        className="h-20 w-20 rounded-xl object-cover border border-slate-200"
                                    />
                                    <div>
                                        <p className="text-xs font-bold uppercase text-slate-400">
                                            Foto Saat Ini
                                        </p>
                                        <p className="text-sm font-semibold text-slate-800">
                                            {candidate.nama_paslon}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Pilih file baru jika ingin mengganti foto.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <InputLabel value="Kategori Pemira" />
                                    <select
                                        value={data.kategori_id}
                                        onChange={handleCategoryChange}
                                        className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                                    >
                                        <option value="">Pilih kategori</option>
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {formatCategoryLabel(cat.nama)}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={errors.kategori_id} className="mt-1" />
                                </div>

                                <div>
                                    <InputLabel value="Periode Pemira" />
                                    <select
                                        value={data.periode_id}
                                        onChange={(e) => setData('periode_id', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                                    >
                                        <option value="">Pilih periode</option>
                                        {periods.map((period) => (
                                            <option key={period.id} value={period.id}>
                                                {period.nama} — {period.status}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={errors.periode_id} className="mt-1" />
                                </div>
                            </div>

                            {showFakultas && (
                                <div className={`grid gap-4 ${showProdi ? 'sm:grid-cols-2' : 'sm:grid-cols-1'}`}>
                                    <div>
                                        <InputLabel value="Pilih Fakultas" />
                                        <select
                                            value={data.fakultas_id}
                                            onChange={handleFakultasChange}
                                            required
                                            className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                                        >
                                            <option value="">Pilih Fakultas</option>
                                            {fakultas.map((fak) => (
                                                <option key={fak.id} value={fak.id}>
                                                    {fak.nama_fakultas}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={errors.fakultas_id} className="mt-1" />
                                    </div>

                                    {showProdi && (
                                        <div>
                                            <InputLabel value="Pilih Program Studi" />
                                            <select
                                                value={data.prodi_id}
                                                onChange={(e) => setData('prodi_id', e.target.value)}
                                                disabled={!data.fakultas_id}
                                                required
                                                className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700 disabled:bg-slate-100 disabled:text-slate-400"
                                            >
                                                <option value="">
                                                    {data.fakultas_id
                                                        ? 'Pilih Program Studi'
                                                        : 'Pilih Fakultas terlebih dahulu'}
                                                </option>
                                                {filteredProdis.map((prodi) => (
                                                    <option key={prodi.id} value={prodi.id}>
                                                        {prodi.nama_prodi}
                                                    </option>
                                                ))}
                                            </select>
                                            <InputError message={errors.prodi_id} className="mt-1" />
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                    <InputLabel value="Nomor Urut" />
                                    <TextInput
                                        type="number"
                                        min="1"
                                        value={data.nomor_urut}
                                        onChange={(e) => setData('nomor_urut', e.target.value)}
                                        placeholder="1"
                                        className="mt-1 block w-full"
                                    />
                                    <InputError message={errors.nomor_urut} className="mt-1" />
                                </div>

                                <div className="sm:col-span-2">
                                    <InputLabel value="Nama Pasangan Calon (Ketua & Wakil)" />
                                    <TextInput
                                        value={data.nama_paslon}
                                        onChange={(e) => setData('nama_paslon', e.target.value)}
                                        placeholder="Contoh: Muhammad Ali & Siti Fatimah"
                                        className="mt-1 block w-full"
                                    />
                                    <InputError message={errors.nama_paslon} className="mt-1" />
                                </div>
                            </div>

                            <div>
                                <InputLabel value="Visi Paslon" />
                                <textarea
                                    value={data.visi}
                                    rows="3"
                                    onChange={(e) => setData('visi', e.target.value)}
                                    placeholder="Tuliskan visi kandidat..."
                                    className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                                />
                                <InputError message={errors.visi} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel value="Misi Paslon" />
                                <textarea
                                    value={data.misi}
                                    rows="5"
                                    onChange={(e) => setData('misi', e.target.value)}
                                    placeholder="Tuliskan butir-butir misi kandidat..."
                                    className="mt-1 block w-full rounded-xl border-slate-300 text-sm shadow-xs focus:border-primary focus:ring-primary text-slate-700"
                                />
                                <InputError message={errors.misi} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel value={editing ? 'Ganti Foto (Opsional)' : 'Foto Paslon'} />
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={(e) => setData('foto', e.target.files[0])}
                                    className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-primary hover:file:bg-primary/20"
                                />
                                <InputError message={errors.foto} className="mt-1" />
                            </div>

                            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                                <Button href={route('admin.candidates.index')} variant="secondary" size="md">
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    size="md"
                                    disabled={processing}
                                    loading={processing}
                                    icon={Save}
                                >
                                    {editing ? 'Simpan Perubahan' : 'Simpan Paslon'}
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
