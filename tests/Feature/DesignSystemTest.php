<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('redirects guests to the login page', function () {
    $this->get('/design-system')->assertRedirect('/login');
});

it('shows the design system to signed-in users', function () {
    $this->actingAs(User::factory()->create())
        ->get('/design-system')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('design-system'));
});

it('returns friendly validation errors for the demo form', function () {
    $this->actingAs(User::factory()->create())
        ->from('/design-system')
        ->post('/design-system/demo', ['project_name' => 'ab', 'client_email' => 'not-an-email'])
        ->assertRedirect('/design-system')
        ->assertSessionHasErrors([
            'project_name' => 'Use at least 3 characters for the project name.',
            'client_email' => 'Enter an email address like name@company.com.',
        ]);
});

it('flashes a success message that every page receives', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from('/design-system')
        ->post('/design-system/demo', ['project_name' => 'Homepage redesign', 'client_email' => 'aisyah@kopihartal.my'])
        ->assertRedirect('/design-system')
        ->assertSessionHas('success', 'Project details saved.');

    $this->actingAs($user)
        ->get('/design-system')
        ->assertInertia(fn (Assert $page) => $page
            ->where('flash.success', 'Project details saved.')
            ->where('flash.error', null));
});
