<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pesan user yang sedang diproses AI. Pesan baru resmi masuk thread setelah AI
 * selesai, jadi kolom ini dipakai UI agar bubble user tetap tampil selama
 * proses dan tidak hilang bila pemrosesan gagal (bisa dikirim ulang).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->text('pending_message')->nullable()->after('prd_error');
        });
    }

    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn('pending_message');
        });
    }
};
