<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('voters', function (Blueprint $table) {
            $table->string('email')->nullable()->unique()->after('nama');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('voter_id')
                ->nullable()
                ->unique()
                ->after('id')
                ->constrained('voters')
                ->nullOnDelete();
            $table->string('role')->default('super_admin')->after('email');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique('users_voter_id_unique');
            $table->dropConstrainedForeignId('voter_id');
            $table->dropColumn('role');
        });

        Schema::table('voters', function (Blueprint $table) {
            $table->dropUnique('voters_email_unique');
            $table->dropColumn('email');
        });
    }
};
