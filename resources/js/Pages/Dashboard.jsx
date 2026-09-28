import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';

export default function Dashboard() {
    // Mengambil data user (voter) yang sedang login dari Inertia props
    const { auth } = usePage().props;
    const voter = auth.user;

    return (
        <AuthenticatedLayout
            user={voter}
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Dashboard Pemilih</h2>}
        >
            <Head title="Dashboard" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            <h3 className="text-2xl font-bold mb-4 text-indigo-600">Selamat datang, {voter.nama}!</h3>
                            
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                <h4 className="font-semibold text-lg border-b pb-2 mb-3">Informasi Pemilih</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-500">Nomor Induk Mahasiswa (NIM)</p>
                                        <p className="font-medium text-gray-900">{voter.nim}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">Program Studi</p>
                                        <p className="font-medium text-gray-900">
                                            {voter.prodi ? voter.prodi.nama_prodi : 'Belum diatur'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">Status Hak Suara</p>
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 mt-1">
                                            Belum Memilih
                                        </span>
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}