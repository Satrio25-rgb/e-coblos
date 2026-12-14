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
    Schema::create('votes', function (Blueprint $table) {
        $table->id();
        $table->foreignId('candidate_id')->constrained('candidates')->restrictOnDelete();
        $table->foreignId('periode_id')->constrained('periodes')->restrictOnDelete();
        $table->foreignId('kategori_id')->constrained('kategoris')->restrictOnDelete();
        // Tidak ada foreign key ke tabel voters untuk menjaga kerahasiaan suara
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('votes');
    }
};
