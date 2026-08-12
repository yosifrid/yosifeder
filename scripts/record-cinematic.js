/**
 * Record cinematic video using Playwright's built-in video capture
 */
import { chromium } from 'playwright';
import { mkdirSync, renameSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, '..');
const outDir = '/opt/cursor/artifacts';
const port = 3001;
const duration = 79000; // ms (78s + buffer)
const width = 1920;
const height = 1080;

mkdirSync(outDir, { recursive: true });
mkdirSync(join(outDir, 'video-tmp'), { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--ignore-gpu-blocklist',
  ],
});

const context = await browser.newContext({
  recordVideo: { dir: join(outDir, 'video-tmp'), size: { width, height } },
  viewport: { width, height },
});

const page = await context.newPage();
console.log(`Loading http://localhost:${port}/video.html ...`);
await page.goto(`http://localhost:${port}/video.html`, { waitUntil: 'networkidle', timeout: 60000 });
try {
  await page.waitForFunction(() => document.getElementById('loading')?.classList.contains('hidden'), { timeout: 15000 });
} catch {
  await page.evaluate(() => document.getElementById('loading')?.classList.add('hidden'));
}
await page.waitForTimeout(2000);

console.log(`Recording ${duration / 1000}s...`);
const video = page.video();
await page.waitForTimeout(duration);

const webmPath = join(outDir, 'pinui-binui-raw.webm');
const mp4Path = join(outDir, 'pinui-binui-simulation.mp4');

await page.close();
if (video) {
  try {
    await video.saveAs(webmPath);
    console.log(`WebM saved: ${webmPath}`);
  } catch {
    const { readdirSync, statSync, copyFileSync } = await import('fs');
    const tmpDir = join(outDir, 'video-tmp');
    const files = readdirSync(tmpDir).filter(f => f.endsWith('.webm'));
    if (files.length) {
      const latest = files.map(f => ({ f, m: statSync(join(tmpDir, f)).mtimeMs })).sort((a, b) => b.m - a.m)[0].f;
      copyFileSync(join(tmpDir, latest), webmPath);
      console.log(`WebM copied from tmp: ${latest}`);
    }
  }
}
await context.close();
await browser.close();

if (existsSync(webmPath)) {
  await new Promise((res, rej) => {
    const ff = spawn('ffmpeg', [
      '-y', '-i', webmPath,
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      mp4Path,
    ], { stdio: 'inherit' });
    ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg failed')));
  });
  console.log(`MP4 saved: ${mp4Path}`);
}
