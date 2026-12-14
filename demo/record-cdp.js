/* 四高一肾 — self-service demo video recorder (CDP app-only pixels, immune to other windows)
   Usage: node demo/record-cdp.js
   Requires: Chrome running with --remote-debugging-port=9222 (script auto-launches if not) */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { execSync, spawn } = require('child_process');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.join(__dirname, '..');

(async () => {
  // 0. ensure server
  try { execSync('curl -s -m 2 -o /dev/null http://127.0.0.1:8642/index.html'); }
  catch { spawn('python', ['-m', 'http.server', '8642', '--bind', '127.0.0.1'], { cwd: ROOT, detached: true, stdio: 'ignore' }); await sleep(2000); }
  // 1. ensure Chrome with CDP
  let browser;
  try { browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null }); }
  catch {
    console.log('launching Chrome...');
    spawn('C:\Program Files\Google\Chrome\Application\chrome.exe',
      ['--remote-debugging-port=9222', '--user-data-dir=C:\Users\Asus\chrome-demo-profile', '--no-first-run', '--window-size=500,940', 'http://127.0.0.1:8642/index.html'], { detached: true, stdio: 'ignore' });
    await sleep(6000);
    browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
  }
  // 2. get demo tab (recover if user navigated away)
  let page = (await browser.pages()).find(p => p.url().includes('8642'));
  if (!page) { page = await browser.newPage(); await page.goto('http://127.0.0.1:8642/index.html', { waitUntil: 'domcontentloaded' }); }
  await page.bringToFront();
  await page.setViewport({ width: 400, height: 820, deviceScaleFactor: 2 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(4000);

  // 3. recording loop: ~12fps app-only screenshots
  fs.rmSync(path.join(__dirname, 'frames'), { recursive: true, force: true });
  fs.mkdirSync(path.join(__dirname, 'frames'));
  const t0 = Date.now(); let n = 0; let recording = true;
  const shoot = async () => { const ts = String(Date.now() - t0).padStart(10, '0'); await page.screenshot({ path: path.join(__dirname, 'frames', ts + '.png') }); n++; };
  (async () => { while (recording) { await shoot().catch(() => {}); await sleep(83); } })();

  const act = async (fn, ms) => { await page.evaluate(fn).catch(e => console.log('act warn:', e.message.slice(0, 60))); await sleep(ms); };

  await sleep(2500); // opening: login screen
  await act(() => doLogin('patient'), 2200);
  await act(() => takeAllMeds(), 1100);
  await act(() => addWater(250), 500);
  await act(() => addWater(250), 1100);
  await act(() => saveWeight('62.5'), 600);
  await act(() => saveEdema(1), 900);
  await act(() => openCamera(), 1400);
  await act(() => simulateScan({ disabled: false, innerText: '' }), 2400);
  await act(() => { startWalk(); closeOverlay(); }, 3000);
  await act(() => { if (state.walkTimer) { clearInterval(state.walkTimer); state.walkTimer = null; } }, 400);
  await act(() => openSOS(), 1500);
  await act(() => { state.sos.mode = 'hypo'; renderSOS(); }, 1200);
  await act(() => startHypoTimer(), 1800);
  await act(() => { if (state.sos.timer) { clearInterval(state.sos.timer); state.sos.timer = null; } hypoNext(true); }, 800);
  await act(() => hypoNext(true), 2000);
  await act(() => closeOverlay(), 900);
  await act(() => switchTab('labs'), 1400);
  await act(() => openSheet('sheet-report'), 2200);
  await act(() => closeSheet('sheet-report'), 700);
  await act(() => switchTab('home'), 400);
  await act(() => toggleLang(), 1800);
  await act(() => toggleLang(), 1800);
  await act(() => toggleLang(), 1600);

  recording = false; await sleep(600);
  console.log('frames:', n);

  // 4. assemble with true pacing
  const files = fs.readdirSync(path.join(__dirname, 'frames')).filter(f => f.endsWith('.png')).sort();
  let list = '';
  for (let i = 0; i < files.length; i++) {
    const dur = i < files.length - 1 ? (parseInt(files[i + 1]) - parseInt(files[i])) / 1000 : 0.4;
    list += `file '` + path.join(__dirname, 'frames', files[i]).split(path.sep).join('/') + `'\nduration ` + Math.max(dur, 0.08).toFixed(3) + `\n`;
  }
  fs.writeFileSync(path.join(__dirname, 'frames.txt'), list);
  execSync(`ffmpeg -y -f concat -safe 0 -i "` + path.join(__dirname, 'frames.txt') + `" -vf "fps=12" -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart "` + path.join(__dirname, 'demo-final.mp4') + `"`, { stdio: 'pipe' });
  const kb = Math.round(fs.statSync(path.join(__dirname, 'demo-final.mp4')).size / 1024);
  console.log('DONE → demo/demo-final.mp4 (' + kb + ' KB, ' + Math.round(files.length / 12) + 's)');
  fs.rmSync(path.join(__dirname, 'frames'), { recursive: true, force: true });
  await browser.disconnect();
  console.log('Next: add voice-over per demo/NARRATION.md, upload to YouTube (unlisted) or Drive, paste link in Devpost.');
})().catch(e => { console.error('FAIL:', e.message.slice(0, 200)); process.exit(1); });
