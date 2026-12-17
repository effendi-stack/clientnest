<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('deliverable_versions', function (Blueprint $table) {
            // A small JPEG of the top of the design, for cards and lists. Null for PDFs.
            $table->string('thumb_path')->nullable()->after('path');
        });
    }

    public function down(): void
    {
        Schema::table('deliverable_versions', function (Blueprint $table) {
            $table->dropColumn('thumb_path');
        });
    }
};
