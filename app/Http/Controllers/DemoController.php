<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/** One-click sign-in to the seeded demo accounts. Only exists when DEMO_MODE is on. */
class DemoController extends Controller
{
    public const ACCOUNTS = [
        'agency' => 'admin@clientnest.test',
        'client' => 'client@clientnest.test',
    ];

    public function __invoke(Request $request, string $as): RedirectResponse
    {
        abort_unless(config('clientnest.demo') && isset(self::ACCOUNTS[$as]), 404);

        $user = User::where('email', self::ACCOUNTS[$as])->first();
        if (! $user) {
            return to_route('home')->with('error', 'The demo is being reset. Try again in a minute.');
        }

        Auth::login($user);
        $request->session()->regenerate();

        return to_route('dashboard');
    }
}
