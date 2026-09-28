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
    Schema::create('voter_participations', function (Blueprint $table) {
        $table->id();
        $table->foreignId('voter_id')->constrained('voters')->cascadeOnDelete();
        $table->foreignId('periode_id')->constrained('periodes')->cascadeOnDelete();
        $table->timestamp('waktu_memilih');
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('voter_participations');
    }
};
