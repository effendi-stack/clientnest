<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Local demo account. The factory sets the password to "password".
        User::factory()->create([
            'name' => 'Demo Admin',
            'email' => 'admin@clientnest.test',
        ]);
    }
}
