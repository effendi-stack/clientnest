<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One uploaded file. Never public: files are served through an authorised route. */
class DeliverableVersion extends Model
{
    protected $fillable = ['number', 'disk', 'path', 'thumb_path', 'original_name', 'mime_type', 'size_bytes', 'width', 'height', 'note', 'uploaded_by'];

    protected function casts(): array
    {
        return ['size_bytes' => 'integer', 'width' => 'integer', 'height' => 'integer', 'number' => 'integer'];
    }

    public function deliverable(): BelongsTo
    {
        return $this->belongsTo(Deliverable::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function isImage(): bool
    {
        return str_starts_with($this->mime_type, 'image/');
    }
}
