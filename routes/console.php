<?php

use Illuminate\Support\Facades\Schedule;

// The public demo starts clean every night (Malaysia time).
Schedule::command('demo:reset')->dailyAt('03:00')->timezone('Asia/Kuala_Lumpur')
    ->when(fn () => config('clientnest.demo'));
