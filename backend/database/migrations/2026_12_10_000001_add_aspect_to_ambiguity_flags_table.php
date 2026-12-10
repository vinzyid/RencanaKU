<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ambiguity_flags', function (Blueprint $table) {
            // Sisi yang ditanyakan: 'tampilan' (frontend/desain), 'alur'
            // (alur penggunaan) atau 'teknis'. Null untuk data lama.
            $table->string('aspect', 20)->nullable()->after('code');
        });
    }

    public function down(): void
    {
        Schema::table('ambiguity_flags', function (Blueprint $table) {
            $table->dropColumn('aspect');
        });
    }
};
