<?php

use App\Enums\WorkspaceRole;
use App\Models\User;
use App\Models\Workspace;

beforeEach(function () {
    $this->admin = User::factory()->create(['email' => 'admin@clientnest.test', 'name' => 'Nadia Hassan']);
    $workspace = Workspace::factory()->create(['owner_id' => $this->admin->id]);
    $this->admin->switchWorkspace($workspace);
    $this->client = User::factory()->create(['email' => 'client@clientnest.test']);
    $workspace->addMember($this->client, WorkspaceRole::Client);
    $this->client->switchWorkspace($workspace);
});

it('has no demo sign-in unless demo mode is on', function () {
    config(['clientnest.demo' => false]);

    $this->post('/demo/agency')->assertNotFound();
    $this->assertGuest();
    $this->get('/')->assertInertia(fn ($page) => $page->where('demo', false));
});

it('signs visitors straight in as the agency or the client', function () {
    config(['clientnest.demo' => true]);

    $this->get('/')->assertInertia(fn ($page) => $page->component('landing')->where('demo', true));

    $this->post('/demo/agency')->assertRedirect('/dashboard');
    $this->assertAuthenticatedAs($this->admin);

    auth()->logout();
    $this->post('/demo/client')->assertRedirect('/dashboard');
    $this->assertAuthenticatedAs($this->client);
});

it('only offers the two demo accounts', function () {
    config(['clientnest.demo' => true]);

    $this->post('/demo/admin@clientnest.test')->assertNotFound();
    $this->post('/demo/member')->assertNotFound();
});

it('stops anyone changing or deleting the shared demo accounts', function () {
    config(['clientnest.demo' => true]);
    $hash = $this->admin->password;

    $this->actingAs($this->admin)->from('/settings/password')
        ->put('/settings/password', ['current_password' => 'password', 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1'])
        ->assertRedirect('/settings/password')->assertSessionHas('error');
    $this->actingAs($this->admin)->delete('/settings/profile', ['password' => 'password'])->assertSessionHas('error');

    expect($this->admin->fresh()->password)->toBe($hash)
        ->and(User::whereKey($this->admin->id)->exists())->toBeTrue();
});

it('lets other people manage their own settings during the demo', function () {
    config(['clientnest.demo' => true]);
    $someone = User::factory()->withWorkspace()->create();

    $this->actingAs($someone)
        ->put('/settings/password', ['current_password' => 'password', 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1'])
        ->assertSessionHasNoErrors()->assertSessionMissing('error');
});

it('refuses to reset a real installation by accident', function () {
    config(['clientnest.demo' => false]);

    $this->artisan('demo:reset')->assertFailed();
    expect(User::count())->toBe(2);
});
