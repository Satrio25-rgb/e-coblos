<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
{
    Schema::create('candidates', function (Blueprint $table) {
        $table->id();
        $table->foreignId('kategori_id')->constrained('kategoris')->cascadeOnDelete();
        $table->foreignId('periode_id')->constrained('periodes')->cascadeOnDelete();
        $table->foreignId('fakultas_id')->nullable()->constrained('fakultas')->cascadeOnDelete();
        $table->foreignId('prodi_id')->nullable()->constrained('prodis')->cascadeOnDelete();
        $table->integer('nomor_urut');
        $table->string('nama_paslon');
        $table->string('foto')->nullable();
        $table->text('visi');
        $table->text('misi');
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('candidates');
    }
};
