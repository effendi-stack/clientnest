<?php

namespace App\Support;

/**
 * Makes the small preview shown on design cards and project lists: the top of the
 * design, cropped to 4:3 and scaled down, as a JPEG. Web pages are tall, and the
 * top is the part people recognise.
 */
class Thumbnail
{
    public const WIDTH = 640;

    public const HEIGHT = 480;

    /** Larger images are skipped rather than risk running out of memory. */
    private const MAX_PIXELS = 40_000_000;

    /** @return string|null JPEG bytes, or null when the file isn't an image we can read */
    public static function fromFile(string $path): ?string
    {
        $info = @getimagesize($path);
        if (! $info || $info[0] * $info[1] > self::MAX_PIXELS) {
            return null;
        }

        $source = match ($info[2]) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            IMAGETYPE_PNG => @imagecreatefrompng($path),
            IMAGETYPE_WEBP => @imagecreatefromwebp($path),
            IMAGETYPE_GIF => @imagecreatefromgif($path),
            default => false,
        };
        if (! $source) {
            return null;
        }

        [$width, $height] = [$info[0], $info[1]];

        // Take the widest 4:3 area from the top, or the whole image if it's wider than 4:3.
        $cropWidth = (int) min($width, round($height * self::WIDTH / self::HEIGHT));
        $cropHeight = (int) min($height, round($cropWidth * self::HEIGHT / self::WIDTH));
        $cropX = intdiv($width - $cropWidth, 2);

        $outWidth = min(self::WIDTH, $cropWidth);
        $outHeight = (int) round($outWidth * $cropHeight / $cropWidth);

        $thumb = imagecreatetruecolor($outWidth, $outHeight);
        imagefill($thumb, 0, 0, imagecolorallocate($thumb, 255, 255, 255)); // transparent PNGs sit on white
        imagecopyresampled($thumb, $source, 0, 0, $cropX, 0, $outWidth, $outHeight, $cropWidth, $cropHeight);

        ob_start();
        imagejpeg($thumb, null, 82);

        return (string) ob_get_clean();
    }
}
