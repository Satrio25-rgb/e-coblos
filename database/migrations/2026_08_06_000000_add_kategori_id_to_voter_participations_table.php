<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('voter_participations', function (Blueprint $table) {
            $table->foreignId('kategori_id')
                ->nullable()
                ->after('periode_id')
                ->constrained('kategoris')
                ->cascadeOnDelete();

            $table->unique(
                ['voter_id', 'periode_id', 'kategori_id'],
                'voter_periode_kategori_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::table('voter_participations', function (Blueprint $table) {
            $table->dropUnique('voter_periode_kategori_unique');
            $table->dropConstrainedForeignId('kategori_id');
        });
    }
};
