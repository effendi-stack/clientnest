<?php

return [
    // Where design files are stored. "local" is private (storage/app/private);
    // point this at an S3 or Cloudflare R2 disk in production.
    'deliverables_disk' => env('DELIVERABLES_DISK', 'local'),

    // Kept in step with PHP's upload_max_filesize on the server.
    'max_upload_kb' => (int) env('MAX_UPLOAD_KB', 10240),
];
