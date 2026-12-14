<?php

namespace Tests\Feature\Admin;

use App\Models\Candidate;
use App\Models\Fakultas;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\Prodi;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CandidateManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_create_and_edit_pages_receive_fakultas_and_prodis_props(): void
    {
        $superAdmin = $this->makeSuperAdmin();
        $periode = $this->makeDraftPeriod();
        $presmaId = Kategori::query()->where('nama', 'PRESMA')->value('id');

        $candidate = Candidate::create([
            'kategori_id' => $presmaId,
            'periode_id' => $periode->id,
            'nomor_urut' => 1,
            'nama_paslon' => 'Paslon Uji',
            'visi' => 'Visi Uji',
            'misi' => 'Misi Uji',
        ]);

        $this->actingAs($superAdmin, 'web')
            ->get(route('admin.candidates.create'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Candidates/Create')
                ->has('categories')
                ->has('periods')
                ->has('fakultas')
                ->has('prodis'));

        $this->actingAs($superAdmin, 'web')
            ->get(route('admin.candidates.edit', $candidate))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Candidates/Edit')
                ->where('candidate.id', $candidate->id)
                ->has('categories')
                ->has('periods')
                ->has('fakultas')
                ->has('prodis'));
    }

    public function test_presma_and_dpm_force_fakultas_and_prodi_to_null(): void
    {
        $superAdmin = $this->makeSuperAdmin();
        $periode = $this->makeDraftPeriod();
        $presmaId = Kategori::query()->where('nama', 'PRESMA')->value('id');
        $dpmId = Kategori::query()->where('nama', 'DPM')->value('id');
        $fakultas = Fakultas::query()->firstOrFail();
        $prodi = Prodi::query()->where('fakultas_id', $fakultas->id)->firstOrFail();

        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.candidates.store'), [
                'kategori_id' => $presmaId,
                'periode_id' => $periode->id,
                'fakultas_id' => $fakultas->id,
                'prodi_id' => $prodi->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Paslon Presma',
                'visi' => 'Visi Presma',
                'misi' => 'Misi Presma',
            ])
            ->assertRedirect(route('admin.candidates.index'));

        $candidate = Candidate::query()->where('nama_paslon', 'Paslon Presma')->firstOrFail();
        $this->assertNull($candidate->fakultas_id);
        $this->assertNull($candidate->prodi_id);

        $this->actingAs($superAdmin, 'web')
            ->put(route('admin.candidates.update', $candidate), [
                'kategori_id' => $dpmId,
                'periode_id' => $periode->id,
                'fakultas_id' => $fakultas->id,
                'prodi_id' => $prodi->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Paslon DPM Updated',
                'visi' => 'Visi DPM',
                'misi' => 'Misi DPM',
            ])
            ->assertRedirect(route('admin.candidates.index'));

        $candidate->refresh();
        $this->assertSame($dpmId, $candidate->kategori_id);
        $this->assertNull($candidate->fakultas_id);
        $this->assertNull($candidate->prodi_id);
    }

    public function test_bem_fakultas_requires_fakultas_and_forces_prodi_to_null(): void
    {
        $superAdmin = $this->makeSuperAdmin();
        $periode = $this->makeDraftPeriod();
        $bemFakultasId = Kategori::query()->where('nama', 'BEM_FAKULTAS')->value('id');
        $fakultas = Fakultas::query()->firstOrFail();
        $prodi = Prodi::query()->where('fakultas_id', $fakultas->id)->firstOrFail();

        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.candidates.store'), [
                'kategori_id' => $bemFakultasId,
                'periode_id' => $periode->id,
                'fakultas_id' => '',
                'prodi_id' => '',
                'nomor_urut' => 1,
                'nama_paslon' => 'Paslon BEM Tanpa Fakultas',
                'visi' => 'Visi',
                'misi' => 'Misi',
            ])
            ->assertSessionHasErrors('fakultas_id');

        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.candidates.store'), [
                'kategori_id' => $bemFakultasId,
                'periode_id' => $periode->id,
                'fakultas_id' => $fakultas->id,
                'prodi_id' => $prodi->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Paslon BEM Fakultas Valid',
                'visi' => 'Visi BEM',
                'misi' => 'Misi BEM',
            ])
            ->assertRedirect(route('admin.candidates.index'));

        $candidate = Candidate::query()->where('nama_paslon', 'Paslon BEM Fakultas Valid')->firstOrFail();
        $this->assertSame($fakultas->id, $candidate->fakultas_id);
        $this->assertNull($candidate->prodi_id);
    }

    public function test_hima_prodi_validates_fakultas_and_matching_prodi(): void
    {
        $superAdmin = $this->makeSuperAdmin();
        $periode = $this->makeDraftPeriod();
        $himaProdiId = Kategori::query()->where('nama', 'HIMA_PRODI')->value('id');

        $fakultasTeknik = Fakultas::query()->where('nama_fakultas', 'Fakultas Teknik')->firstOrFail();
        $fakultasEkonomi = Fakultas::query()->where('nama_fakultas', 'Fakultas Ekonomi')->firstOrFail();
        $prodiManajemen = Prodi::query()->where('fakultas_id', $fakultasEkonomi->id)->firstOrFail();
        $prodiTeknik = Prodi::query()->where('fakultas_id', $fakultasTeknik->id)->firstOrFail();

        // Missing both fakultas_id and prodi_id
        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.candidates.store'), [
                'kategori_id' => $himaProdiId,
                'periode_id' => $periode->id,
                'fakultas_id' => '',
                'prodi_id' => '',
                'nomor_urut' => 1,
                'nama_paslon' => 'Paslon HIMA Kosong',
                'visi' => 'Visi',
                'misi' => 'Misi',
            ])
            ->assertSessionHasErrors(['fakultas_id', 'prodi_id']);

        // Mismatched prodi_id (prodi belongs to Fakultas Ekonomi, but Fakultas Teknik was selected)
        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.candidates.store'), [
                'kategori_id' => $himaProdiId,
                'periode_id' => $periode->id,
                'fakultas_id' => $fakultasTeknik->id,
                'prodi_id' => $prodiManajemen->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Paslon HIMA Mismatch',
                'visi' => 'Visi',
                'misi' => 'Misi',
            ])
            ->assertSessionHasErrors('prodi_id');

        // Matching fakultas_id and prodi_id
        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.candidates.store'), [
                'kategori_id' => $himaProdiId,
                'periode_id' => $periode->id,
                'fakultas_id' => $fakultasTeknik->id,
                'prodi_id' => $prodiTeknik->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Paslon HIMA Valid',
                'visi' => 'Visi HIMA',
                'misi' => 'Misi HIMA',
            ])
            ->assertRedirect(route('admin.candidates.index'));

        $candidate = Candidate::query()->where('nama_paslon', 'Paslon HIMA Valid')->firstOrFail();
        $this->assertSame($fakultasTeknik->id, $candidate->fakultas_id);
        $this->assertSame($prodiTeknik->id, $candidate->prodi_id);
    }

    public function test_index_loads_fakultas_and_prodi_for_candidates(): void
    {
        $superAdmin = $this->makeSuperAdmin();

        $this->actingAs($superAdmin, 'web')
            ->get(route('admin.candidates.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Candidates/Index')
                ->has('candidates')
                ->where('candidates', function ($candidates) {
                    $items = collect($candidates);
                    $bem = $items->first(fn ($candidate) => ($candidate['kategori']['nama'] ?? null) === 'BEM_FAKULTAS');
                    $hima = $items->first(fn ($candidate) => ($candidate['kategori']['nama'] ?? null) === 'HIMA_PRODI');

                    return $bem !== null
                        && ! empty($bem['fakultas']['nama_fakultas'] ?? null)
                        && $hima !== null
                        && ! empty($hima['prodi']['nama_prodi'] ?? null);
                }));
    }

    private function makeSuperAdmin(): User
    {
        return User::factory()->create([
            'role' => 'super_admin',
            'role_id' => Role::query()->where('name', 'super_admin')->value('id'),
        ]);
    }

    private function makeDraftPeriod(): Periode
    {
        return Periode::create([
            'nama' => 'Pemira Draft Uji',
            'status' => 'DRAFT',
            'start_date' => '2027-09-01',
            'end_date' => '2027-09-30',
        ]);
    }
}
