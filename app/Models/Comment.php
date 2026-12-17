<?php

namespace App\Models;

use App\Models\Concerns\BelongsToWorkspace;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A comment on a design. Top-level comments can be pinned to a spot on a version;
 * replies (parent_id) are always one level deep.
 */
class Comment extends Model
{
    use BelongsToWorkspace;

    protected $fillable = ['deliverable_id', 'deliverable_version_id', 'user_id', 'parent_id', 'body', 'pin_x', 'pin_y', 'pin_number', 'resolved_at', 'resolved_by'];

    protected function casts(): array
    {
        return [
            'pin_x' => 'float',
            'pin_y' => 'float',
            'pin_number' => 'integer',
            'resolved_at' => 'datetime',
        ];
    }

    public function deliverable(): BelongsTo
    {
        return $this->belongsTo(Deliverable::class);
    }

    public function version(): BelongsTo
    {
        return $this->belongsTo(DeliverableVersion::class, 'deliverable_version_id');
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->oldest();
    }

    /** @return array<string, mixed> */
    public function toThread(): array
    {
        return [
            'id' => $this->id,
            'version_id' => $this->deliverable_version_id,
            'body' => $this->body,
            'pin' => $this->pin_number ? ['x' => $this->pin_x, 'y' => $this->pin_y, 'number' => $this->pin_number] : null,
            'author' => $this->author?->only(['id', 'name']),
            'created_at' => $this->created_at?->toIso8601String(),
            'resolved_at' => $this->resolved_at?->toIso8601String(),
            'resolver' => $this->resolver?->only(['id', 'name']),
            'replies' => $this->relationLoaded('replies')
                ? $this->replies->map(fn (Comment $r) => [
                    'id' => $r->id,
                    'body' => $r->body,
                    'author' => $r->author?->only(['id', 'name']),
                    'created_at' => $r->created_at?->toIso8601String(),
                ])->values()
                : [],
        ];
    }
}
