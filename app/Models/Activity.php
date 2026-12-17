<?php

namespace App\Models;

use App\Models\Concerns\BelongsToWorkspace;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/** An append-only log of what happened, shown as the activity feed. */
class Activity extends Model
{
    use BelongsToWorkspace;

    public const UPDATED_AT = null;

    protected $fillable = ['workspace_id', 'project_id', 'user_id', 'action', 'subject_type', 'subject_id', 'meta'];

    protected function casts(): array
    {
        return ['meta' => 'array'];
    }

    public static function record(string $action, Project $project, ?Model $subject = null, array $meta = [], ?User $user = null): self
    {
        return static::create([
            'workspace_id' => $project->workspace_id,
            'project_id' => $project->id,
            'user_id' => ($user ?? auth()->user())?->id,
            'action' => $action,
            'subject_type' => $subject?->getMorphClass(),
            'subject_id' => $subject?->getKey(),
            'meta' => ['project' => $project->name, ...$meta],
        ]);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function subject(): MorphTo
    {
        return $this->morphTo();
    }

    /** Clients only see activity on projects they were added to. */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->currentRole()?->isStaff()) {
            return $query;
        }

        return $query->whereIn('project_id', $user->projects()->select('projects.id'));
    }

    /** @return array<string, mixed> */
    public function toFeedItem(): array
    {
        return [
            'id' => $this->id,
            'action' => $this->action,
            'meta' => $this->meta ?? [],
            'user' => $this->user ? ['id' => $this->user->id, 'name' => $this->user->name] : null,
            'project_id' => $this->project_id,
            'subject_id' => $this->subject_id,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
