<?php

namespace App\Enums;

enum WorkspaceRole: string
{
    case Admin = 'admin';
    case Member = 'member';
    case Client = 'client';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Admin',
            self::Member => 'Team member',
            self::Client => 'Client',
        };
    }

    /** Agency staff can create and edit projects and clients. */
    public function isStaff(): bool
    {
        return $this !== self::Client;
    }
}
