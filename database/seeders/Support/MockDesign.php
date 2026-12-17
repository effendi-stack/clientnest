<?php

namespace Database\Seeders\Support;

/**
 * Draws simple website mock-ups as PNGs so the demo has real files to review.
 * Shapes only (no fonts needed), coloured per client brand.
 */
class MockDesign
{
    /**
     * @param  array{bg: string, ink: string, accent: string, soft: string}  $palette
     * @param  int  $variant  Changes the layout a little between versions.
     */
    public static function png(array $palette, int $variant = 1, int $width = 1440, int $height = 1024): string
    {
        $img = imagecreatetruecolor($width, $height);
        $c = fn (string $hex) => imagecolorallocate($img, ...sscanf(ltrim($hex, '#'), '%02x%02x%02x'));
        [$bg, $ink, $accent, $soft] = [$c($palette['bg']), $c($palette['ink']), $c($palette['accent']), $c($palette['soft'])];
        $line = $c('#d9dce3');
        $faint = $c('#c3c7d1');

        imagefilledrectangle($img, 0, 0, $width, $height, $bg);

        // Navigation: logo, links, button. The logo grows in later versions.
        $logo = $variant > 1 ? 52 : 36;
        imagefilledellipse($img, 96, 60, $logo, $logo, $accent);
        imagefilledrectangle($img, 96 + $logo / 2 + 14, 52, 96 + $logo / 2 + 150, 68, $ink);
        foreach ([0, 1, 2, 3] as $i) {
            imagefilledrectangle($img, 760 + $i * 120, 54, 840 + $i * 120, 66, $faint);
        }
        self::block($img, 1240, 40, 1344, 80, $ink);
        imageline($img, 0, 120, $width, 120, $line);

        // Hero: headline bars, paragraph, buttons, image.
        $heroTop = 200;
        self::block($img, 96, $heroTop, 700, $heroTop + 56, $ink);
        self::block($img, 96, $heroTop + 76, $variant > 1 ? 620 : 540, $heroTop + 132, $ink);
        foreach ([0, 1, 2] as $i) {
            imagefilledrectangle($img, 96, $heroTop + 180 + $i * 28, 96 + [560, 520, 380][$i], $heroTop + 192 + $i * 28, $faint);
        }
        self::block($img, 96, $heroTop + 290, 296, $heroTop + 346, $accent);
        self::block($img, 316, $heroTop + 290, 496, $heroTop + 346, $soft);
        self::block($img, 800, 170, 1344, $variant > 2 ? 600 : 560, $soft);
        imagefilledellipse($img, 1072, 380, 260, 260, $accent);

        // Three feature cards.
        foreach ([0, 1, 2] as $i) {
            $x = 96 + $i * 424;
            imagerectangle($img, $x, 700, $x + 392, 940, $line);
            imagefilledellipse($img, $x + 52, 752, 48, 48, $i === 1 ? $accent : $soft);
            imagefilledrectangle($img, $x + 28, 800, $x + 260, 816, $ink);
            imagefilledrectangle($img, $x + 28, 836, $x + 360, 846, $faint);
            imagefilledrectangle($img, $x + 28, 860, $x + 300, 870, $faint);
        }

        ob_start();
        imagepng($img, null, 6);
        imagedestroy($img);

        return (string) ob_get_clean();
    }

    private static function block($img, int $x1, int $y1, int $x2, int $y2, int $color): void
    {
        imagefilledrectangle($img, $x1, $y1, $x2, $y2, $color);
    }
}
