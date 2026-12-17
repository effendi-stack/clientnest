<?php

namespace App\Models;

use App\Enums\WorkspaceRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function workspaces(): BelongsToMany
    {
        return $this->belongsToMany(Workspace::class, 'workspace_user')->using(Membership::class)->withPivot('role')->withTimestamps();
    }

    public function currentWorkspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class, 'current_workspace_id');
    }

    public function projects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class)->withTimestamps();
    }

    public function roleIn(Workspace|int|null $workspace): ?WorkspaceRole
    {
        $id = $workspace instanceof Workspace ? $workspace->id : $workspace;

        if ($id === null) {
            return null;
        }

        $membership = $this->relationLoaded('workspaces')
            ? $this->workspaces->firstWhere('id', $id)
            : $this->workspaces()->whereKey($id)->first();

        return $membership?->pivot->role;
    }

    /** The signed-in user's role in the workspace they are working in (memoised per request). */
    public function currentRole(): ?WorkspaceRole
    {
        return $this->currentRoleCache[$this->current_workspace_id] ??= $this->roleIn($this->current_workspace_id);
    }

    /** @var array<int, WorkspaceRole|null> */
    protected array $currentRoleCache = [];

    public function belongsToWorkspace(Workspace $workspace): bool
    {
        return $this->roleIn($workspace) !== null;
    }

    public function switchWorkspace(Workspace $workspace): void
    {
        $this->forceFill(['current_workspace_id' => $workspace->id])->save();
        $this->currentRoleCache = [];
    }

    /** Every new account starts with a workspace of its own, as its admin. */
    public function createPersonalWorkspace(?string $name = null): Workspace
    {
        $workspace = Workspace::create([
            'name' => $name ?? str($this->name)->before(' ')->append('’s studio')->toString(),
            'owner_id' => $this->id,
        ]);

        $workspace->addMember($this, WorkspaceRole::Admin);
        $this->switchWorkspace($workspace);

        return $workspace;
    }
}
