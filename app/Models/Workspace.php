<?php

namespace App\Models;

use App\Enums\WorkspaceRole;
use Database\Factories\WorkspaceFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

class Workspace extends Model
{
    /** @use HasFactory<WorkspaceFactory> */
    use HasFactory;

    protected $fillable = ['name', 'slug', 'owner_id'];

    /**
     * Setting the name also gives a new workspace its slug. Done here rather than in a
     * "creating" model event so it still works when events are faked or muted.
     */
    protected function name(): Attribute
    {
        return Attribute::make(set: fn (string $value) => array_filter([
            'name' => $value,
            'slug' => $this->slug ?? Str::slug($value).'-'.Str::lower(Str::random(6)),
        ]));
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'workspace_user')->using(Membership::class)->withPivot('role')->withTimestamps();
    }

    public function addMember(User $user, WorkspaceRole $role): void
    {
        $this->members()->syncWithoutDetaching([$user->id => ['role' => $role->value]]);
    }
}
