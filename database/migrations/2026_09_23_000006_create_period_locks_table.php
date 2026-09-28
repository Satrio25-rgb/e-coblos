<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('period_locks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('periode_id')->constrained('periodes')->restrictOnDelete();
            $table->boolean('lock_candidate')->default(false);
            $table->boolean('lock_voting')->default(false);
            $table->boolean('lock_result')->default(false);
            $table->foreignId('locked_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('locked_at')->useCurrent();

            $table->unique('periode_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('period_locks');
    }
};