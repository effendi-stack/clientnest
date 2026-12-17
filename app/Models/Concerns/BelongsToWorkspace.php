<?php

namespace App\Models\Concerns;

use App\Models\Workspace;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;

/**
 * Multi-tenancy guard: while someone is signed in, every query on the model is limited
 * to their current workspace, and new records are stamped with it. A record from another
 * workspace behaves as if it does not exist (route model binding returns 404).
 */
trait BelongsToWorkspace
{
    public static function bootBelongsToWorkspace(): void
    {
        static::addGlobalScope('workspace', function (Builder $query) {
            $workspaceId = Auth::user()?->current_workspace_id;

            if (Auth::check()) {
                $query->where($query->qualifyColumn('workspace_id'), $workspaceId);
            }
        });

        static::creating(function ($model) {
            $model->workspace_id ??= Auth::user()?->current_workspace_id;
        });
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
