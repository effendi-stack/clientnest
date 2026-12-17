<?php

namespace App\Models;

use App\Enums\WorkspaceRole;
use Illuminate\Database\Eloquent\Relations\Pivot;

class Membership extends Pivot
{
    protected $table = 'workspace_user';

    public $incrementing = true;

    protected function casts(): array
    {
        return ['role' => WorkspaceRole::class];
    }
}
