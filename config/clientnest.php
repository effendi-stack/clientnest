<?php

return [
    // Where design files are stored. "local" is private (storage/app/private);
    // point this at an S3 or Cloudflare R2 disk in production.
    'deliverables_disk' => env('DELIVERABLES_DISK', 'local'),

    // Kept in step with PHP's upload_max_filesize on the server.
    'max_upload_kb' => (int) env('MAX_UPLOAD_KB', 10240),

    // Public demo: one-click sign-in as the seeded accounts, no real emails,
    // demo passwords locked, and `php artisan demo:reset` every night.
    'demo' => (bool) env('DEMO_MODE', false),

    // Shown on the landing page.
    'source_url' => env('SOURCE_URL', 'https://github.com/effendi-stack/clientnest'),
    'author_url' => env('AUTHOR_URL', 'https://effendi-dev.com'),
];
