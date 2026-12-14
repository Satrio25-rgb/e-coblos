<?php

namespace Tests\Feature\Admin;

use App\Models\Periode;
use App\Models\Role;
use App\Models\User;
use App\Models\Voter;
use App\Models\VoterPeriod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\TestCase;

class DptManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_super_admin_can_import_new_and_existing_voters_into_a_period(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('Import DPT Test');
        $existingVoter = $this->makeVoter('992612345');
        $prodi = $existingVoter->prodi()->firstOrFail();
        $file = UploadedFile::fake()->createWithContent('dpt.csv', implode("\n", [
            'NIM,Nama,Email,Prodi',
            "992612345,Existing Student,existing@example.test,{$prodi->nama_prodi}",
            "992612346,New Student,new@example.test,{$prodi->nama_prodi}",
        ]));

        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.import'), ['periode_id' => $periode->id, 'file' => $file])
            ->assertRedirect(route('admin.dpt.index', ['periode_id' => $periode->id]));

        $this->assertDatabaseHas('voters', ['nim' => '992612346']);
        $this->assertDatabaseHas('voter_periods', ['periode_id' => $periode->id, 'status' => 'ACTIVE']);
        $this->assertDatabaseHas('voter_periods', [
            'voter_id' => $existingVoter->id,
            'periode_id' => $periode->id,
            'status' => 'ACTIVE',
        ]);

        $retry = UploadedFile::fake()->createWithContent('retry.csv', implode("\n", [
            'NIM,Nama,Email,Prodi',
            "992612345,Existing Student,existing@example.test,{$prodi->nama_prodi}",
            "992612346,New Student,new@example.test,{$prodi->nama_prodi}",
        ]));
        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.import'), ['periode_id' => $periode->id, 'file' => $retry])
            ->assertRedirect();

        $this->assertSame(1, Voter::query()->where('nim', '992612346')->count());
        $this->assertSame(2, VoterPeriod::query()->where('periode_id', $periode->id)->count());
    }

    public function test_invalid_import_rolls_back_all_new_voters(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('Atomic DPT Test');
        $prodi = \App\Models\Prodi::query()->firstOrFail();
        $file = UploadedFile::fake()->createWithContent('invalid.csv', implode("\n", [
            'NIM,Nama,Email,Prodi',
            "202612347,Valid Student,valid@example.test,{$prodi->nama_prodi}",
            '202612348,,invalid@example.test,Missing Program',
        ]));

        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.import'), ['periode_id' => $periode->id, 'file' => $file])
            ->assertSessionHasErrors('file');

        $this->assertDatabaseMissing('voters', ['nim' => '202612347']);
        $this->assertSame(0, VoterPeriod::query()->where('periode_id', $periode->id)->count());
    }

    public function test_super_admin_can_import_an_excel_workbook(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('Excel DPT Test');
        $prodi = \App\Models\Prodi::query()->firstOrFail();
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray([
            ['NIM', 'Nama', 'Email', 'Prodi'],
            ['992612352', 'Excel Student', 'excel@example.test', $prodi->nama_prodi],
        ]);
        $temporaryFile = tempnam(sys_get_temp_dir(), 'dpt');

        try {
            (new Xlsx($spreadsheet))->save($temporaryFile);
            $file = UploadedFile::fake()->createWithContent('dpt.xlsx', file_get_contents($temporaryFile));
        } finally {
            unlink($temporaryFile);
            $spreadsheet->disconnectWorksheets();
        }

        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.import'), ['periode_id' => $periode->id, 'file' => $file])
            ->assertRedirect(route('admin.dpt.index', ['periode_id' => $periode->id]));

        $this->assertDatabaseHas('voters', ['nim' => '992612352']);
        $this->assertDatabaseHas('voter_periods', [
            'voter_id' => Voter::query()->where('nim', '992612352')->value('id'),
            'periode_id' => $periode->id,
            'status' => 'ACTIVE',
        ]);
    }

    public function test_import_accepts_standard_academic_headers_and_preview(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('Academic Header DPT Test');
        $prodi = \App\Models\Prodi::query()->firstOrFail();
        $spreadsheet = new Spreadsheet();
        $spreadsheet->getActiveSheet()->fromArray([
            ['NIM', 'Nama Lengkap', 'Email', 'Fakultas', 'Program Studi', 'Status'],
            ['992612353', 'Academic Student', 'academic@example.test', 'Fakultas Teknik', $prodi->nama_prodi, 'Aktif'],
        ]);
        $temporaryFile = tempnam(sys_get_temp_dir(), 'dpt-academic');

        try {
            (new Xlsx($spreadsheet))->save($temporaryFile);
            $content = file_get_contents($temporaryFile);
        } finally {
            unlink($temporaryFile);
            $spreadsheet->disconnectWorksheets();
        }

        $previewFile = UploadedFile::fake()->createWithContent('academic-dpt.xlsx', $content);
        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.preview'), ['file' => $previewFile])
            ->assertOk()
            ->assertJsonPath('rows.0.nim', '992612353')
            ->assertJsonPath('rows.0.nama', 'Academic Student')
            ->assertJsonPath('rows.0.prodi', $prodi->nama_prodi)
            ->assertJsonPath('rows.0.status', 'Aktif');

        $importFile = UploadedFile::fake()->createWithContent('academic-dpt.xlsx', $content);
        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.import'), ['periode_id' => $periode->id, 'file' => $importFile])
            ->assertRedirect(route('admin.dpt.index', ['periode_id' => $periode->id]));

        $this->assertDatabaseHas('voters', [
            'nim' => '992612353',
            'nama' => 'Academic Student',
            'email' => 'academic@example.test',
        ]);
        $this->assertDatabaseHas('voter_periods', [
            'voter_id' => Voter::query()->where('nim', '992612353')->value('id'),
            'periode_id' => $periode->id,
            'status' => 'ACTIVE',
        ]);
    }

    public function test_import_accepts_alias_headers_for_academic_fields(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('Alias Header DPT Test');
        $prodi = \App\Models\Prodi::query()->firstOrFail();
        $spreadsheet = new Spreadsheet();
        $spreadsheet->getActiveSheet()->fromArray([
            ['NIM', 'Nama Mahasiswa', 'Alamat Email', 'Nama Fakultas', 'Nama Prodi', 'Status Mahasiswa'],
            ['992612354', 'Alias Student', 'alias@example.test', 'Fakultas Teknik', $prodi->nama_prodi, 'Aktif'],
        ]);
        $temporaryFile = tempnam(sys_get_temp_dir(), 'dpt-alias');

        try {
            (new Xlsx($spreadsheet))->save($temporaryFile);
            $content = file_get_contents($temporaryFile);
        } finally {
            unlink($temporaryFile);
            $spreadsheet->disconnectWorksheets();
        }

        $previewFile = UploadedFile::fake()->createWithContent('alias-dpt.xlsx', $content);
        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.preview'), ['file' => $previewFile])
            ->assertOk()
            ->assertJsonPath('rows.0.nim', '992612354')
            ->assertJsonPath('rows.0.nama', 'Alias Student')
            ->assertJsonPath('rows.0.email', 'alias@example.test')
            ->assertJsonPath('rows.0.prodi', $prodi->nama_prodi)
            ->assertJsonPath('rows.0.status', 'Aktif');

        $importFile = UploadedFile::fake()->createWithContent('alias-dpt.xlsx', $content);
        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.import'), ['periode_id' => $periode->id, 'file' => $importFile])
            ->assertRedirect(route('admin.dpt.index', ['periode_id' => $periode->id]));

        $this->assertDatabaseHas('voters', [
            'nim' => '992612354',
            'nama' => 'Alias Student',
            'email' => 'alias@example.test',
        ]);
        $this->assertDatabaseHas('voter_periods', [
            'voter_id' => Voter::query()->where('nim', '992612354')->value('id'),
            'periode_id' => $periode->id,
            'status' => 'ACTIVE',
        ]);
    }

    public function test_period_dpt_can_only_be_changed_while_draft(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('Locked DPT Test');
        $voter = $this->makeVoter('992612349');
        $enrollment = VoterPeriod::create([
            'voter_id' => $voter->id,
            'periode_id' => $periode->id,
            'status' => 'ACTIVE',
        ]);
        $periode->update(['status' => 'OPEN']);
        $file = UploadedFile::fake()->createWithContent('locked.csv', "NIM,Nama,Prodi\n202612350,Locked Student,Test Prodi");

        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.import'), ['periode_id' => $periode->id, 'file' => $file])
            ->assertSessionHasErrors('periode_id');

        $this->actingAs($admin, 'web')
            ->patch(route('admin.dpt.status', $enrollment), [
                'periode_id' => $periode->id,
                'status' => 'INACTIVE',
            ])
            ->assertForbidden();

        $this->assertSame('ACTIVE', $enrollment->fresh()->status);
        $this->assertDatabaseMissing('voters', ['nim' => '992612350']);
    }

    public function test_dpt_management_is_restricted_to_super_admin(): void
    {
        $admin = $this->makeUser('admin_kpu');

        $this->actingAs($admin, 'web')
            ->get(route('admin.dpt.index'))
            ->assertForbidden();
    }

    public function test_super_admin_can_view_period_enrollments(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('Visible DPT Period');
        $voter = $this->makeVoter('992612351');
        VoterPeriod::create([
            'voter_id' => $voter->id,
            'periode_id' => $periode->id,
            'status' => 'ACTIVE',
        ]);

        $this->actingAs($admin, 'web')
            ->get(route('admin.dpt.index', ['periode_id' => $periode->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dpt/Index')
                ->where('selectedPeriod.id', $periode->id)
                ->has('enrollments.data', 1)
                ->where('enrollments.data.0.voter.nim', '992612351'));
    }

    public function test_import_matches_unusida_prodi_with_degree_prefixes_and_case_variations(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('UNUSIDA Prodi Prefix Test');
        $file = UploadedFile::fake()->createWithContent('unusida_dpt.csv', implode("\n", [
            'NIM,Nama Lengkap,Email,Fakultas,Program Studi,Status',
            '88260001,Mahasiswa TI,ti@unusida.ac.id,Fakultas Ilmu Komputer,S1 Teknik Informatika,Aktif',
            '88260002,Mahasiswa SI,si@unusida.ac.id,FIKOM,D3 sistem informasi,Aktif',
            '88260003,Mahasiswa DKV,dkv@unusida.ac.id,Fakultas Ilmu Komputer,S1 DKV,Aktif',
            '88260004,Mahasiswa DKV Full,dkv2@unusida.ac.id,Fakultas Ilmu Komputer,S1 Desain Komunikasi Visual,Aktif',
            '88260005,Mahasiswa TInd,tind@unusida.ac.id,Fakultas Teknik,S1 Teknik Industri,Aktif',
            '88260006,Mahasiswa TKim,tkim@unusida.ac.id,Fakultas Teknik,S1 Teknik Kimia,Aktif',
            '88260007,Mahasiswa TLing,tling@unusida.ac.id,Fakultas Teknik,S1 Teknik Lingkungan,Aktif',
            '88260008,Mahasiswa Man,man@unusida.ac.id,Fakultas Ekonomi,S1 Manajemen,Aktif',
            '88260009,Mahasiswa Akt,akt@unusida.ac.id,Fakultas Ekonomi,S1 Akuntansi,Aktif',
            '88260010,Mahasiswa PGSD,pgsd@unusida.ac.id,FKIP,S1 PGSD,Aktif',
            '88260011,Mahasiswa PBI,pbi@unusida.ac.id,Fakultas Keguruan dan Ilmu Pendidikan,S1 PBI,Aktif',
            '88260012,Mahasiswa PGMI,pgmi@unusida.ac.id,Fakultas Agama Islam,S1 PGMI,Aktif',
            '88260013,Mahasiswa PIAUD,piaud@unusida.ac.id,FAI,S1 PIAUD,Aktif',
        ]));

        $this->actingAs($admin, 'web')
            ->post(route('admin.dpt.import'), ['periode_id' => $periode->id, 'file' => $file])
            ->assertRedirect(route('admin.dpt.index', ['periode_id' => $periode->id]));

        $this->assertSame(13, VoterPeriod::query()->where('periode_id', $periode->id)->count());
    }

    private function makeUser(string $roleName): User
    {
        return User::factory()->create([
            'role' => $roleName,
            'role_id' => Role::query()->where('name', $roleName)->value('id'),
        ]);
    }

    private function makePeriod(string $name): Periode
    {
        return Periode::create([
            'nama' => $name,
            'status' => 'DRAFT',
            'start_date' => '2027-09-01',
            'end_date' => '2027-09-30',
        ]);
    }

    private function makeVoter(string $nim): Voter
    {
        return Voter::create([
            'nim' => $nim,
            'nama' => 'Student '.$nim,
            'email' => null,
            'prodi_id' => \App\Models\Prodi::query()->value('id'),
            'password' => bcrypt($nim),
            'is_active' => true,
        ]);
    }
}
