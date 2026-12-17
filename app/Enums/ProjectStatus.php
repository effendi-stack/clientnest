<?php

namespace App\Enums;

enum ProjectStatus: string
{
    case Planning = 'planning';
    case InProgress = 'in_progress';
    case Review = 'review';
    case Done = 'done';

    /** @return list<self> */
    public static function active(): array
    {
        return [self::Planning, self::InProgress, self::Review];
    }
}
