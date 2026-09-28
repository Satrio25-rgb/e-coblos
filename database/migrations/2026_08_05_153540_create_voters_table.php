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
    Schema::create('voters', function (Blueprint $table) {
        $table->id();
        $table->string('nim')->unique();
        $table->string('password');
        $table->string('nama');
        $table->foreignId('prodi_id')->constrained('prodis')->cascadeOnDelete();
        $table->boolean('is_active')->default(true);
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('voters');
    }
};
