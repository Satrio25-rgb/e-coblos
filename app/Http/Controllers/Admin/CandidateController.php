<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Candidate;
use App\Models\Fakultas;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\Prodi;
use App\Models\Vote;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CandidateController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('Admin/Candidates/Index', [
            'candidates' => Candidate::query()
                ->with([
                    'kategori:id,nama',
                    'periode:id,nama,status',
                    'fakultas:id,nama_fakultas',
                    'prodi:id,fakultas_id,nama_prodi',
                    'prodi.fakultas:id,nama_fakultas',
                ])
                ->whereIn('periode_id', $this->accessiblePeriods($request)->select('periodes.id'))
                ->orderBy('periode_id')
                ->orderBy('kategori_id')
                ->orderBy('nomor_urut')
                ->get(),
            'canCreateCandidate' => $this->accessiblePeriods($request)->where('status', 'DRAFT')->exists(),
        ]);
    }

    public function create(Request $request): Response
    {
        abort_unless($this->accessiblePeriods($request)->where('status', 'DRAFT')->exists(), 403);

        return Inertia::render('Admin/Candidates/Create', $this->formOptions($request));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validatedData($request);
        $this->assertCanManagePeriod($request, Periode::findOrFail($data['periode_id']));

        if ($request->hasFile('foto')) {
            $data['foto'] = $request->file('foto')->store('candidates', 'public');
        }

        Candidate::create($data);

        return to_route('admin.candidates.index')
            ->with('success', 'Data paslon berhasil ditambahkan.');
    }

    public function edit(Request $request, Candidate $candidate): Response
    {
        $this->assertCanManagePeriod($request, $candidate->periode);
        $candidate->load(['fakultas:id,nama_fakultas', 'prodi:id,fakultas_id,nama_prodi']);

        return Inertia::render('Admin/Candidates/Edit', [
            'candidate' => $candidate,
            ...$this->formOptions($request),
        ]);
    }

    public function update(Request $request, Candidate $candidate): RedirectResponse
    {
        $data = $this->validatedData($request, $candidate);
        unset($data['foto']);
        $this->assertCanManagePeriod($request, $candidate->periode);
        $this->assertCanManagePeriod($request, Periode::findOrFail($data['periode_id']));

        if ($request->hasFile('foto')) {
            if ($candidate->foto && Storage::disk('public')->exists($candidate->foto)) {
                Storage::disk('public')->delete($candidate->foto);
            }

            $data['foto'] = $request->file('foto')->store('candidates', 'public');
        }

        $candidate->update($data);

        return to_route('admin.candidates.index')
            ->with('success', 'Data paslon berhasil diperbarui.');
    }

    public function destroy(Request $request, Candidate $candidate): RedirectResponse
    {
        $this->assertCanManagePeriod($request, $candidate->periode);
        abort_if(Vote::query()->where('candidate_id', $candidate->id)->exists(), 403);

        if ($candidate->foto && Storage::disk('public')->exists($candidate->foto)) {
            Storage::disk('public')->delete($candidate->foto);
        }

        $candidate->delete();

        return to_route('admin.candidates.index')
            ->with('success', 'Data paslon berhasil dihapus.');
    }

    private function validatedData(Request $request, ?Candidate $candidate = null): array
    {
        $kategori = Kategori::query()->find($request->input('kategori_id'));
        $kategoriNama = $kategori?->nama;

        $fakultasRules = match ($kategoriNama) {
            'BEM_FAKULTAS', 'HIMA_PRODI' => ['required', 'integer', 'exists:fakultas,id'],
            default => ['nullable'],
        };

        $prodiRules = match ($kategoriNama) {
            'HIMA_PRODI' => [
                'required',
                'integer',
                Rule::exists('prodis', 'id')->where('fakultas_id', $request->integer('fakultas_id')),
            ],
            default => ['nullable'],
        };

        $uniqueNomorUrut = Rule::unique('candidates', 'nomor_urut')
            ->where('kategori_id', $request->integer('kategori_id'))
            ->where('periode_id', $request->integer('periode_id'))
            ->when(
                $kategoriNama === 'BEM_FAKULTAS',
                fn ($rule) => $rule->where('fakultas_id', $request->integer('fakultas_id'))
            )
            ->when(
                $kategoriNama === 'HIMA_PRODI',
                fn ($rule) => $rule->where('prodi_id', $request->integer('prodi_id'))
            )
            ->ignore($candidate);

        $data = $request->validate([
            'kategori_id' => ['required', 'exists:kategoris,id'],
            'periode_id' => ['required', 'exists:periodes,id'],
            'fakultas_id' => $fakultasRules,
            'prodi_id' => $prodiRules,
            'nomor_urut' => [
                'required',
                'integer',
                'min:1',
                $uniqueNomorUrut,
            ],
            'nama_paslon' => ['required', 'string', 'max:255'],
            'visi' => ['required', 'string'],
            'misi' => ['required', 'string'],
            'foto' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        if (in_array($kategoriNama, ['PRESMA', 'DPM'], true)) {
            $data['fakultas_id'] = null;
            $data['prodi_id'] = null;
        } elseif ($kategoriNama === 'BEM_FAKULTAS') {
            $data['fakultas_id'] = (int) $data['fakultas_id'];
            $data['prodi_id'] = null;
        } elseif ($kategoriNama === 'HIMA_PRODI') {
            $data['fakultas_id'] = (int) $data['fakultas_id'];
            $data['prodi_id'] = (int) $data['prodi_id'];
        }

        return $data;
    }

    private function formOptions(Request $request): array
    {
        return [
            'categories' => Kategori::query()->orderBy('nama')->get(['id', 'nama']),
            'periods' => $this->accessiblePeriods($request)
                ->where('status', 'DRAFT')
                ->orderByDesc('id')
                ->get(['id', 'nama', 'status']),
            'fakultas' => Fakultas::query()->orderBy('nama_fakultas')->get(['id', 'nama_fakultas']),
            'prodis' => Prodi::query()->orderBy('nama_prodi')->get(['id', 'fakultas_id', 'nama_prodi']),
        ];
    }

    private function accessiblePeriods(Request $request): Builder
    {
        $query = Periode::query();
        $user = $request->user('web');

        if ($user->effectiveRoleName() !== 'super_admin') {
            $query->whereHas('panitia', fn ($panitia) => $panitia->where('users.id', $user->id));
        }

        return $query;
    }

    private function assertCanManagePeriod(Request $request, Periode $periode): void
    {
        $user = $request->user('web');
        $isSuperAdmin = $user->effectiveRoleName() === 'super_admin';
        $isAssigned = $periode->panitia()->where('users.id', $user->id)->exists();

        abort_unless(($isSuperAdmin || $isAssigned) && $periode->status === 'DRAFT', 403);
    }
}
