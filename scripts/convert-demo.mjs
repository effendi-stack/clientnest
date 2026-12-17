// Turns storage/demo/demo.webm (from `npm run record-demo`) into:
//   public/videos/clientnest-demo.mp4  for the landing page and portfolio (H.264, plays everywhere)
//   public/images/clientnest-demo.gif  for the README (GitHub only plays GIFs inline)
// Uses the Chromium that Playwright already installed, so no ffmpeg is needed.
// The first moment of the recording is the page loading, so it is cut (START, in seconds).
import { chromium } from '@playwright/test';
import gifenc from 'gifenc';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const { GIFEncoder, applyPalette, quantize } = gifenc; // CommonJS package

const source = 'storage/demo/demo.webm';
const start = Number(process.env.START ?? 1.5);
const mp4 = { width: 1280, height: 800, fps: 25 };
const gif = { width: 800, height: 500, fps: 10 };

const browser = await chromium.launch();
const page = await (await browser.newContext()).newPage();
page.on('console', (message) => console.log('[page]', message.text()));

// The video encoder only exists on secure pages, so serve a tiny page over a made-up https address.
await page.route('https://convert.local/**', (route) =>
    route.request().url().endsWith('.webm')
        ? route.fulfill({ contentType: 'video/webm', body: readFileSync(source) })
        : route.fulfill({ contentType: 'text/html', body: '<!doctype html><video muted playsinline></video><canvas></canvas>' }),
);
await page.goto('https://convert.local/');
await page.addScriptTag({ path: 'node_modules/mp4-muxer/build/mp4-muxer.js' });

await page.evaluate(async () => {
    const video = document.querySelector('video');
    // As a blob, so the browser can read it at its own pace.
    video.src = URL.createObjectURL(await (await fetch('/demo.webm')).blob());
    await new Promise((resolve, reject) => {
        video.onloadeddata = resolve;
        video.onerror = () => reject(new Error('Could not read the recording'));
    });
});

// Play the recording once at half speed, handing each frame to the MP4 encoder as it's
// shown, and one every tenth of a second to the GIF. Each frame keeps its real time.
const frames = [];
await page.exposeFunction('gifFrame', (b64) => frames.push(new Uint8Array(Buffer.from(b64, 'base64'))));

const mp4Bytes = await page.evaluate(
    async ({ start, mp4, gif }) => {
        const video = document.querySelector('video');
        const canvas = document.querySelector('canvas');
        canvas.width = gif.width;
        canvas.height = gif.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        const { Mp4Muxer } = window; // loaded into the page above
        const muxer = new Mp4Muxer.Muxer({
            target: new Mp4Muxer.ArrayBufferTarget(),
            video: { codec: 'avc', width: mp4.width, height: mp4.height },
            fastStart: 'in-memory',
            firstTimestampBehavior: 'offset', // the trimmed video starts a moment after 0
        });
        const encoder = new VideoEncoder({
            output: (chunk, meta) => {
                try {
                    muxer.addVideoChunk(chunk, meta);
                } catch (e) {
                    console.error(`MP4: ${e.message}`);
                }
            },
            error: (e) => console.error(`Encoder: ${e.message}`),
        });
        encoder.configure({ codec: 'avc1.640028', width: mp4.width, height: mp4.height, bitrate: 2_500_000, framerate: mp4.fps });

        let count = 0;
        let nextGif = start;
        await new Promise((resolve) => {
            const onFrame = (_now, { mediaTime }) => {
                if (mediaTime >= start) {
                    const frame = new VideoFrame(video, { timestamp: Math.round((mediaTime - start) * 1e6) });
                    encoder.encode(frame, { keyFrame: count % (mp4.fps * 2) === 0 });
                    frame.close();
                    count++;
                    if (mediaTime >= nextGif) {
                        ctx.drawImage(video, 0, 0, gif.width, gif.height);
                        const data = ctx.getImageData(0, 0, gif.width, gif.height).data;
                        let binary = '';
                        for (let i = 0; i < data.length; i += 0x8000) binary += String.fromCharCode(...data.subarray(i, i + 0x8000));
                        window.gifFrame(btoa(binary));
                        nextGif += 1 / gif.fps;
                    }
                }
                if (!video.ended) video.requestVideoFrameCallback(onFrame);
            };
            video.onended = () => resolve();
            video.requestVideoFrameCallback(onFrame);
            video.playbackRate = 0.5; // gives each frame time to be captured
            video.play();
        });
        console.log(`${count} video frames`);

        await encoder.flush();
        muxer.finalize();
        const bytes = new Uint8Array(muxer.target.buffer);
        let binary = '';
        for (let j = 0; j < bytes.length; j += 0x8000) binary += String.fromCharCode(...bytes.subarray(j, j + 0x8000));
        return btoa(binary);
    },
    { start, mp4, gif },
);
mkdirSync('public/videos', { recursive: true });
writeFileSync('public/videos/clientnest-demo.mp4', Buffer.from(mp4Bytes, 'base64'));
await browser.close();

const sample = new Uint8Array(frames.filter((_, i) => i % 12 === 0).flatMap((f) => Array.from(f)));
const palette = quantize(sample, 255);
const transparent = palette.length;
palette.push([255, 0, 255]); // never drawn: marks "same as the last frame"

const encoder = GIFEncoder();
let previous = null;
for (const rgba of frames) {
    const index = applyPalette(rgba, palette.slice(0, transparent));
    const output = previous ? index.map((value, i) => (value === previous[i] ? transparent : value)) : index;
    encoder.writeFrame(output, gif.width, gif.height, {
        palette: previous ? undefined : palette,
        delay: 1000 / gif.fps,
        transparent: previous !== null,
        transparentIndex: transparent,
        dispose: 1,
    });
    previous = index;
}
encoder.finish();
writeFileSync('public/images/clientnest-demo.gif', encoder.bytes());

const mb = (path) => (statSync(path).size / 1024 / 1024).toFixed(1);
console.log(`public/videos/clientnest-demo.mp4 ${mb('public/videos/clientnest-demo.mp4')} MB`);
console.log(`public/images/clientnest-demo.gif ${mb('public/images/clientnest-demo.gif')} MB, ${frames.length} frames`);
