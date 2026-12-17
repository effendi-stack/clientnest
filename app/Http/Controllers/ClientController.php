<?php

namespace App\Http\Controllers;

use App\Http\Requests\Clients\ClientRequest;
use App\Models\Client;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(): Response
    {
        $this->authorize('viewAny', Client::class);

        return Inertia::render('clients/index', [
            'clients' => Client::withCount('projects')->orderBy('name')->get()
                ->map(fn (Client $client) => [
                    'id' => $client->id,
                    'name' => $client->name,
                    'contact_name' => $client->contact_name,
                    'contact_email' => $client->contact_email,
                    'projects_count' => $client->projects_count,
                ]),
        ]);
    }

    public function store(ClientRequest $request): RedirectResponse
    {
        $this->authorize('create', Client::class);

        $client = Client::create($request->validated());

        return back()->with('success', "{$client->name} added.");
    }
}
