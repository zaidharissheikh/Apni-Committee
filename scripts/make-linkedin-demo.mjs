import express from 'express';
import puppeteer from 'puppeteer-core';
import { mkdir, writeFile, mkdtemp } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { openStore } from '../server/store.js';
import { createApp } from '../server/app.js';

// Uses its own temporary SQLite database. Never reads .env or real app records.
const output = resolve('artifacts/linkedin-demo');
const source = join(output, 'source');
await mkdir(source, { recursive: true });
const verifyOnly = process.argv.includes('--verify-only');
const renderOnly = process.argv.includes('--render-only') || verifyOnly;
const captureOnly = process.argv.includes('--capture-only');
const dataDir = await mkdtemp(join(tmpdir(), 'apni-promo-'));
const store = await openStore(dataDir);
const app = createApp(store);
app.use('/demo-assets', express.static(output));
app.get('/demo-render', (_, res) => res.sendFile(resolve('scripts/demo-render.html')));
app.use(express.static(resolve('dist')));
app.get('/{*path}', (_, res) => res.sendFile(resolve('dist/index.html')));
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  protocolTimeout: 180000,
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  if (!renderOnly) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 820, deviceScaleFactor: 1.5 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin, { waitUntil: 'networkidle0' });
    await page.evaluate(async () => {
      const res = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'demo@example.com', passcode: '4826' }) });
      if (!res.ok) throw Error(await res.text());
      const demo = await fetch('/api/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!demo.ok) throw Error(await demo.text());
    });
    await page.reload({ waitUntil: 'networkidle0' });
    await page.waitForSelector('.overview-grid');
    await page.evaluate(() => document.fonts.ready);
    const click = async text => {
      await page.waitForFunction(text => [...document.querySelectorAll('button')].some(b => b.textContent.includes(text) && !b.disabled), {}, text);
      await page.evaluate(text => [...document.querySelectorAll('button')].find(b => b.textContent.includes(text) && !b.disabled).click(), text);
    };
    const scroll = y => page.evaluate(y => window.scrollTo({ top: y, behavior: 'smooth' }), y);
    const sections = {};
    async function capture(name, action) {
      const directory = join(source, name);
      await mkdir(directory, { recursive: true });
      const frames = [];
      let running = true;
      const begin = performance.now();
      const recorder = (async () => {
        while (running) {
          const t = (performance.now() - begin) / 1000;
          const file = `${name}/${String(frames.length).padStart(4, '0')}.jpg`;
          await page.screenshot({ path: join(source, file), type: 'jpeg', quality: 87 });
          frames.push({ t, file });
          await sleep(45);
        }
      })();
      try { await action(); } finally { running = false; await recorder; }
      sections[name] = { duration: (performance.now() - begin) / 1000, frames };
      console.log(`Captured ${name}: ${frames.length} frames`);
    }
    await capture('overview', async () => {
      await sleep(700);
      await scroll(160);
      await sleep(1000);
      await scroll(290);
      await sleep(1400);
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    await click('Members');
    await sleep(500);
    await scroll(205);
    await sleep(450);
    await capture('members', async () => { await sleep(1500); await scroll(320); await sleep(1400); });
    await page.evaluate(() => window.scrollTo(0, 0));
    await click('Draw room');
    await sleep(400);
    await scroll(310);
    await sleep(450);
    await capture('draw', async () => {
      await sleep(650);
      await click('Shuffle & draw');
      await page.waitForSelector('.is-shuffling');
      await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent.includes('Pick & open the first chit')));
      await sleep(350);
      await click('Pick & open the first chit');
      await page.waitForSelector('.opened-chit');
      await sleep(600);
      for (let i = 0; i < 5; i++) {
        await click('Next elimination: open a chit');
        await page.waitForSelector('.opened-chit');
        await sleep(220);
      }
      await click('Open the last chit');
      await page.waitForSelector('.winner-banner');
      await sleep(600);
    });
    // Keep the actual random result. The recorded ceremony is never rerolled.
    const state = await page.evaluate(async () => (await (await fetch('/api/committees')).json())[0]);
    const round = state.rounds.find(r => !r.paidAt);
    const winner = state.entries.find(e => e.id === round.winner).name;
    await scroll(180);
    await sleep(450);
    await capture('winner', async () => { await sleep(2400); });
    await click('View collections & payout');
    await scroll(300);
    await sleep(450);
    await capture('ledger', async () => {
      await sleep(600);
      for (let i = 0; i < 3; i++) { await click('Mark paid'); await sleep(600); }
      await scroll(500);
      await sleep(500);
      await click('Confirm payout received');
      await page.waitForFunction(() => document.querySelector('.ledger-total')?.textContent.includes('Paid out'));
      await sleep(550);
      await scroll(310);
      await sleep(1000);
    });
    if (errors.length) throw Error(`App errors: ${errors.join('; ')}`);
    await writeFile(join(source, 'capture.json'), JSON.stringify({ width: 1620, height: 1230, winner, sections }, null, 2));
    await page.close();
  }
  if (!captureOnly) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 1 });
    page.on('console', msg => console.log(`Render: ${msg.text()}`));
    page.on('pageerror', e => console.error(`Render error: ${e.message}`));
    await page.exposeFunction('saveVerificationFrame', async (name, b64) => writeFile(join(output, `check-${name}.jpg`), Buffer.from(b64, 'base64')));
    if (!verifyOnly) {
      const stream = createWriteStream(join(output, 'apni-committee-linkedin.mp4'));
      await page.exposeFunction('saveVideoChunk', async b64 => {
        if (!stream.write(Buffer.from(b64, 'base64'))) await once(stream, 'drain');
      });
      await page.exposeFunction('savePoster', async b64 => writeFile(join(output, 'apni-committee-poster.jpg'), Buffer.from(b64, 'base64')));
      await page.goto(`${origin}/demo-render`, { waitUntil: 'networkidle0' });
      const details = await page.evaluate(() => window.renderDemo());
      stream.end();
      await once(stream, 'finish');
      await writeFile(join(output, 'video-details.json'), JSON.stringify(details, null, 2));
    }
    await page.goto(`${origin}/demo-render`, { waitUntil: 'networkidle0' });
    // Decode the exported MP4 in Chrome and verify duration, dimensions and seekability.
    const validation = await page.evaluate(async () => {
      const v = document.createElement('video');
      v.src = '/demo-assets/apni-committee-linkedin.mp4';
      v.muted = true;
      await new Promise((ok, bad) => { v.onloadedmetadata = ok; v.onerror = () => bad(Error('MP4 failed to decode')); });
      const result = { width: v.videoWidth, height: v.videoHeight, duration: v.duration };
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
      for (const [name, time] of [['overview', 5], ['members', 8], ['draw', 16], ['winner', 19], ['ledger', 24], ['ending', 28]]) {
        const sought = new Promise(ok => { v.onseeked = ok; }); v.currentTime = time; await sought;
        c.getContext('2d').drawImage(v, 0, 0);
        await window.saveVerificationFrame(name, c.toDataURL('image/jpeg', 0.92).split(',')[1]);
      }
      const audio = new AudioContext();
      const decoded = await audio.decodeAudioData(await (await fetch(v.src)).arrayBuffer());
      let square = 0, peak = 0, count = 0;
      for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
        for (const sample of decoded.getChannelData(channel)) { square += sample * sample; peak = Math.max(peak, Math.abs(sample)); count++; }
      }
      await audio.close();
      return { ...result, audio: { channels: decoded.numberOfChannels, duration: decoded.duration, rms: Math.sqrt(square / count), peak } };
    });
    if (validation.width !== 1080 || validation.height !== 1350 || Math.abs(validation.duration - 30) > 1) throw Error(`Unexpected export: ${JSON.stringify(validation)}`);
    if (validation.audio.rms < 0.005 || validation.audio.peak > 1) throw Error(`Audio check failed: ${JSON.stringify(validation.audio)}`);
    await writeFile(join(output, 'validation.json'), JSON.stringify(validation, null, 2));
    console.log(JSON.stringify({ output, ...validation }, null, 2));
    await writeFile(join(output, 'linkedin-post.txt'), `I built Apni Committee to bring a familiar savings tradition into a simple digital app.\n\nManage members and shares, run a saved random chit draw, and keep monthly collections and payout history in one place.\n\nA short look at the app below. I would love to hear what you think.\n\n#BuildInPublic #React #WebDevelopment #SideProject\n`);
    await writeFile(join(output, 'README.txt'), 'Apni Committee — LinkedIn promo\n\nVideo: apni-committee-linkedin.mp4\n30 seconds / 1080 x 1350 / 4:5 / H.264 video + AAC audio\nBurned-in captions; no voiceover. Original synthesized instrumental.\nAll member names and records are fictional. Real app footage; draw shown at increased speed.\nThe app records collections and payouts. It does not transfer money.\n\nPoster: apni-committee-poster.jpg\nSuggested post: linkedin-post.txt\nRecreate after npm run build: node scripts/make-linkedin-demo.mjs\n');
  }
} finally {
  await browser.close();
  await new Promise(r => server.close(r));
  await store.close();
}
