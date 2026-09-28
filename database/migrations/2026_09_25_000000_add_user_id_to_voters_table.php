<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('voters', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->unique()->after('id')
                ->constrained('users')->nullOnDelete();
        });

        // Preserve links created by the legacy users.voter_id relationship.
        if (Schema::hasColumn('users', 'voter_id')) {
            DB::table('users')->whereNotNull('voter_id')->orderBy('id')->get(['id', 'voter_id'])
                ->each(function ($link) {
                    DB::table('voters')->where('id', $link->voter_id)
                        ->whereNull('user_id')->update(['user_id' => $link->id]);
                });
        }
    }

    public function down(): void
    {
        Schema::table('voters', function (Blueprint $table) {
            $table->dropUnique('voters_user_id_unique');
            $table->dropConstrainedForeignId('user_id');
        });
    }
};
