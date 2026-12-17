<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('shares the app name with every page', function () {
    $this->get('/login')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('name', 'ClientNest')
            ->missing('quote'));
});

it('shows the dashboard to a signed-in user', function () {
    $user = User::factory()->create(['name' => 'Effendi Kamal']);

    $this->actingAs($user)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('auth.user.name', 'Effendi Kamal'));
});
