# ClientNest

A client portal for design agencies. The agency uploads each version of a design, the client clicks on it to leave feedback right where the problem is, approves it when it's right, and pays the invoice by card. No more "the logo on page 3, second email from Tuesday".

I built it as a portfolio project to show how I work across the whole stack: database design, permissions, real-time features, payments, testing and the frontend.

![A client opens a homepage design, compares it with the first version, pins a comment on the coffee bag photo and approves it](public/images/clientnest-demo.gif)

There's also an [MP4 of the same walkthrough](public/videos/clientnest-demo.mp4).

## What it does

- **Versions.** Every upload is a numbered version. Clients always review the latest one, and can flip back to compare.
- **Pinned feedback.** Clients click on the design to drop a numbered pin and write a note. The team replies and resolves threads.
- **Live.** Comments, approvals and who's looking at the same design show up in every open browser without refreshing.
- **Approvals.** One click to approve, or request changes with a note. Everything stays in the project history.
- **Invoices.** Line items with optional 8% SST, numbered only when sent, paid by card through Stripe or marked as paid by hand.
- **Workspaces and roles.** An agency is a workspace with admins, team members and clients. Clients only see the projects they're added to.
- **Invitations.** Admins invite people by email. The link works once and expires after a week.
- **Dashboard.** What's waiting on clients, what's due, money invoiced over six months, and how long clients take to reply.

It works on phones too, and every screen passes automated accessibility checks in light and dark mode.

|                                                          |                                                      |
| -------------------------------------------------------- | ---------------------------------------------------- |
| ![Agency dashboard](public/images/screens/dashboard.jpg) | ![A paid invoice](public/images/screens/invoice.jpg) |

## Built with

- Laravel 12 on PHP 8.4, PostgreSQL 17
- React 19 and TypeScript through Inertia, Tailwind CSS 4, shadcn/ui components
- Laravel Reverb for websockets, queued jobs for emails
- Stripe Checkout and webhooks for card payments
- Pest for backend tests, Playwright and axe for browser and accessibility tests

## Some decisions worth mentioning

**Keeping agencies apart.** Every workspace's data goes through a global query scope, so a controller can't accidentally load another agency's project. Asking for something outside your workspace gives a 404 rather than a 403, so it doesn't even confirm the thing exists. There are tests for this.

**Money.** Amounts are stored as whole sen (integers), never floats. The totals are worked out with the same rules in PHP and in the browser, so the total you see while typing is the one that gets saved. Invoice numbers are given out inside a locked transaction when an invoice is sent, so there are no gaps even if two people send at once. Drafts don't get a number.

**Pins that stay put.** A pin is saved as a fraction of the image's width and height, not in pixels, so it lands on the same spot on any screen size.

**Payments.** An invoice is only marked paid when Stripe confirms it: either through a signed webhook, or on the page after checkout, which asks Stripe directly and checks the amount, currency and invoice match. Nothing the browser sends is trusted. The team can also mark an invoice paid by hand for bank transfers.

**Files.** Designs are stored privately and served through a controller that checks you can see the project. A small thumbnail is made at upload so lists don't download full-size files.

## Running it locally

You'll need PHP 8.2 or newer, Composer, Node 20 or newer, and PostgreSQL.

```bash
git clone https://github.com/effendi-stack/clientnest.git
cd clientnest
composer install
npm install
cp .env.example .env
php artisan key:generate
```

Set your database user in `.env` (`DB_USERNAME`, `DB_PASSWORD`), create a database called `clientnest`, then:

```bash
php artisan migrate --seed
composer dev
```

`composer dev` starts the web server, queue worker, Reverb and Vite together. Open http://127.0.0.1:8010 and log in with one of the demo accounts. They all use the password `password`:

| Email                  | Who                                                  |
| ---------------------- | ---------------------------------------------------- |
| admin@clientnest.test  | Nadia, the agency admin                              |
| member@clientnest.test | Hafiz, a designer on the team                        |
| client@clientnest.test | Aisyah, a client reviewing her coffee shop's website |

Card payments are off until you add Stripe test keys (`STRIPE_SECRET` and `STRIPE_WEBHOOK_SECRET`) to `.env`. Everything else works without them. Emails are written to `storage/logs/laravel.log` instead of being sent.

## Tests

```bash
php artisan test        # backend
npm run test:e2e        # browser tests (run `npm run build` first)
```

The browser tests start their own copy of the app on port 8020 with a separate `clientnest_e2e` database, so they don't touch your data. They cover the review flow with two people on the same design, invoicing, permissions, phone layouts, and run axe on every screen. The first time, run `npx playwright install chromium`.

Code style and types:

```bash
vendor/bin/pint --test
npm run lint
npm run format:check
npm run types
```

## Screenshots and the demo video

The images in this README and on the landing page come from the app itself. With the app running and fresh demo data (`php artisan migrate:fresh --seed`):

```bash
npm run screenshots     # public/images/screens/*.jpg
npm run record-demo     # records the walkthrough with Playwright
npm run convert-demo    # turns it into the MP4 and the GIF
```

The conversion runs in Playwright's Chromium, so it doesn't need ffmpeg.

## Demo mode

Setting `DEMO_MODE=true` turns on the one-click "Try it as the agency / client" buttons on the landing page. In demo mode the shared demo accounts can't be changed or deleted, no real emails are sent, and `php artisan demo:reset` runs every night to put the data back.

## Credits

The sample client websites use photos from Unsplash. The photographers are listed in [resources/designs/CREDITS.md](resources/designs/CREDITS.md). The brands in the demo data are made up.

Built by [Effendi](https://effendi-dev.com).
