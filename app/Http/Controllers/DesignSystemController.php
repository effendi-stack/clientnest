<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * A living reference of ClientNest's shared components.
 * The demo form goes through real server validation and flash messages.
 */
class DesignSystemController extends Controller
{
    public function show(): Response
    {
        return Inertia::render('design-system');
    }

    public function submitDemo(Request $request): RedirectResponse
    {
        $request->validate([
            'project_name' => ['required', 'string', 'min:3', 'max:80'],
            'client_email' => ['required', 'email'],
            'brief' => ['nullable', 'string', 'max:500'],
        ], [
            'project_name.required' => 'Enter a project name.',
            'project_name.min' => 'Use at least 3 characters for the project name.',
            'client_email.required' => 'Enter the client’s email so they can be invited.',
            'client_email.email' => 'Enter an email address like name@company.com.',
        ]);

        return back()->with('success', 'Project details saved.');
    }
}
