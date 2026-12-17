<?php

namespace App\Http\Middleware;

use App\Http\Controllers\DemoController;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** On the public demo, nobody can change the shared accounts' email or password, or delete them. */
class ProtectDemoAccounts
{
    public function handle(Request $request, Closure $next): Response
    {
        $email = $request->user()?->email;

        if (config('clientnest.demo') && ! $request->isMethodSafe() && in_array($email, DemoController::ACCOUNTS, true)) {
            return back()->with('error', 'The demo accounts are shared, so their settings can’t be changed.');
        }

        return $next($request);
    }
}
