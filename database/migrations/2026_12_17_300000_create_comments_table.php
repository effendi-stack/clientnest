<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('deliverable_id')->constrained()->cascadeOnDelete();
            // Pins belong to the version they were placed on.
            $table->foreignId('deliverable_version_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('comments')->cascadeOnDelete();
            $table->text('body');
            // Position as a fraction of the image (0 to 1), so pins stay put at any zoom or screen size.
            $table->decimal('pin_x', 6, 5)->nullable();
            $table->decimal('pin_y', 6, 5)->nullable();
            $table->unsignedInteger('pin_number')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['deliverable_version_id', 'parent_id']);
            $table->unique(['deliverable_version_id', 'pin_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comments');
    }
};
