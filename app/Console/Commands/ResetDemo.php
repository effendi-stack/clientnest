<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

/** Puts the public demo back to its starting state: fresh data and no leftover uploads. */
class ResetDemo extends Command
{
    protected $signature = 'demo:reset {--force : Run even when DEMO_MODE is off}';

    protected $description = 'Wipe the demo database and uploaded files, then seed the demo data again';

    public function handle(): int
    {
        if (! config('clientnest.demo') && ! $this->option('force')) {
            $this->error('DEMO_MODE is off, so this would wipe real data. Use --force if you mean it.');

            return self::FAILURE;
        }

        Storage::disk(config('clientnest.deliverables_disk'))->deleteDirectory('workspaces');
        $this->call('migrate:fresh', ['--seed' => true, '--force' => true]);
        $this->info('Demo data reset.');

        return self::SUCCESS;
    }
}
