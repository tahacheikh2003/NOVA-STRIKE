// Optional developer test. The application itself has no package dependencies.
import assert from 'node:assert/strict';
let chromium;
const moduleName = process.env.PLAYWRIGHT_MODULE;
const load = name => import(name);
try { ({ chromium } = moduleName ? (await import('node:module')).createRequire(import.meta.url)(moduleName) : await load('playwright')); }
catch { try { ({ chromium } = await import('playwright-core')); } catch { throw new Error('This optional browser test needs Playwright available in the developer environment. npm test has no external dependencies.'); } }
const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}) });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, acceptDownloads: true });
  page.setDefaultTimeout(120000);
const openLab = async () => { if (await page.locator('#nova-menu:not([hidden])').count()) { if (!(await page.locator('[data-nav="lab-foveation"]').count())) { await page.locator('[data-nav="home"]').first().click(); await page.locator('[data-nav="labs"]').click(); } await page.locator('[data-nav="lab-foveation"]').click(); } else await page.locator('#advanced-lab-launch').click(); };
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  // Optional fully local transport when browser policy blocks localhost sockets.
  if (process.env.NOVA_OFFLINE_BROWSER === '1') {
    const fs = await import('node:fs'); const path = await import('node:path');
    const root = path.resolve((await import('node:url')).fileURLToPath(new URL('..', import.meta.url)));
    const mime = { '.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.gif':'image/gif', '.wav':'audio/wav' };
    await page.route('**/*', route => {
      const name = decodeURIComponent(new URL(route.request().url()).pathname);
      const file = path.resolve(root, name === '/' ? 'index.html' : '.' + name);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({status:404,body:''});
      return route.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)] || 'application/octet-stream'});
    });
  }
  await page.goto(process.argv[2] || 'http://127.0.0.1:8000');
  await openLab();
  await page.waitForFunction(() => document.querySelector('[data-output="uniform"]')?.width > 1);
  await page.locator('[data-action="freeze"]').click(); await page.locator('#lab-all').check();
  await page.waitForFunction(() => document.querySelectorAll('[data-output]').length === 6 && [...document.querySelectorAll('[data-output]')].every(canvas => canvas.width > 1));
  for (const geometry of ['uniform', 'radial', 'vertical', 'player-vertical', 'directional', 'gameplay-aware']) await page.locator('[data-setting="geometry"]').selectOption(geometry);
  for (const tracking of ['fixed', 'player', 'mouse', 'adaptive', 'predictive']) await page.locator('[data-setting="tracking"]').selectOption(tracking);
  await page.locator('[data-tab="roi"]').click(); await page.locator('[data-action="capture"]').click();
  assert(await page.evaluate(() => {
    const a = document.querySelector('[data-output="uniform"]'), b = document.querySelector('[data-roi-canvas="original"]');
    if (a.width !== b.width || a.height !== b.height) return false;
    const x = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, y = b.getContext('2d').getImageData(0, 0, b.width, b.height).data;
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }));
  await page.locator('[data-action="compress"]').click(); await page.waitForSelector('[data-roi-results] tbody tr:nth-child(3)');
  await page.locator('[data-tab="benchmark"]').click(); await page.locator('[data-action="quick-bench"]').click();
  await page.waitForSelector('[data-bench-results] tbody tr:nth-child(6)');
  const downloadEvent = page.waitForEvent('download'); await page.locator('[data-action="json"]').click();
  assert.equal((await downloadEvent).suggestedFilename(), 'nova-lab-results.json');
  await page.locator('[data-action="close"]').click(); await page.waitForSelector('#advanced-lab', { state: 'detached' });
  await openLab(); await page.waitForSelector('#advanced-lab');
  assert.deepEqual(errors, []); console.log('PASS: six geometries, five trackers, same-source pixels, real compression, benchmark, export and reopen');
} finally { await browser.close(); }
