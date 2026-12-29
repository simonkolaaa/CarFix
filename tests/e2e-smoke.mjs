import { chromium } from 'playwright';

const URL = process.argv[2] || 'http://127.0.0.1:4173/';
const ROUTES = ['showroom', 'compare', 'garage', 'simulator', 'wiki', 'euro', 'community'];

function assert(cond, msg) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`OK: ${msg}`);
}

async function dismissTourIfOpen(page) {
  const dismiss = page.locator('[data-carfix-tour-dismiss="true"]');
  if ((await dismiss.count()) > 0 && (await dismiss.isVisible())) {
    await dismiss.click();
    await page.waitForTimeout(200);
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    // 1. Desktop 1366x768: Tour guidato, Showroom above-the-fold, AuthModal zero scroll, 0 collisioni navbar
    const ctxD = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: 'reduce',
    });
    const pageD = await ctxD.newPage();
    await pageD.goto(URL, { waitUntil: 'domcontentloaded' });
    await pageD.waitForTimeout(700);

    // Verifica GuidedTour Step 1/5 centrato, senza Indietro, completamento e chaining automatico -> Mini-Tour 3 step
    const popover = pageD.locator('.carfix-driver-popover');
    assert(await popover.isVisible(), '[desktop] GuidedTour Step 1/5 aperto automaticamente dopo intro');
    const prevVisible = await popover.locator('.driver-popover-prev-btn').isVisible();
    assert(!prevVisible, '[desktop] Step 1/5 nasconde pulsante Indietro');
    for (let i = 0; i < 5; i++) {
      await popover.locator('.driver-popover-next-btn').click();
      await pageD.waitForTimeout(220);
    }
    await popover.waitFor({ state: 'visible', timeout: 1800 });
    const miniProgressD = await popover.locator('.driver-popover-progress-text').innerText();
    assert(miniProgressD.includes('1 / 3'), `[desktop] Chaining automatico -> Mini-Tour 3 step (${miniProgressD})`);
    await pageD.locator('[data-carfix-section-tour-dismiss="true"]').click();
    await pageD.waitForTimeout(200);

    // Verifica AuthModal su desktop 1366x768: Google + GitHub affiancati, ZERO scroll verticale
    await pageD.getByRole('button', { name: 'Accedi' }).click();
    await pageD.waitForTimeout(250);
    const authMetrics = await pageD.evaluate(() => {
      const box = document.querySelector('[data-auth-scroll-container="true"]');
      const g = Array.from(document.querySelectorAll('[role="dialog"] button')).find((b) =>
        b.textContent?.includes('Google'),
      );
      const gh = Array.from(document.querySelectorAll('[role="dialog"] button')).find((b) =>
        b.textContent?.includes('GitHub'),
      );
      const gRect = g?.getBoundingClientRect();
      const ghRect = gh?.getBoundingClientRect();
      return {
        scrollHeight: box?.scrollHeight ?? 0,
        clientHeight: box?.clientHeight ?? 0,
        sameRow: gRect && ghRect ? Math.abs(gRect.top - ghRect.top) < 4 : false,
      };
    });
    assert(authMetrics.sameRow, '[desktop] AuthModal Google & GitHub affiancati su 1 riga');
    assert(
      authMetrics.scrollHeight <= authMetrics.clientHeight + 2,
      `[desktop 1366x768] AuthModal senza scroll verticale (${authMetrics.scrollHeight} <= ${authMetrics.clientHeight})`,
    );
    await pageD.getByRole('button', { name: 'Chiudi finestra accesso' }).click();
    await pageD.waitForTimeout(200);

    // Controllo 0 collisioni navbar su tutte e 7 le viste (incluso Showroom kicker & Il Mio Garage H1)
    for (const r of ROUTES) {
      await pageD.evaluate((hash) => {
        window.location.hash = `#${hash}`;
        window.scrollTo(0, 0);
      }, r);
      await pageD.waitForTimeout(350);
      const dm = await pageD.evaluate(() => {
        const nav = document.querySelector('header .glass-hud').getBoundingClientRect();
        const h1 = document.querySelector('main h1').getBoundingClientRect();
        const kicker = document.querySelector('[data-showroom-kicker="true"]')?.getBoundingClientRect();
        return {
          navBottom: nav.bottom,
          h1Top: h1.top,
          kickerTop: kicker ? kicker.top : null,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert(dm.h1Top >= dm.navBottom + 12, `[desktop ${r}] H1 non tocca navbar (gap >= 12px)`);
      if (dm.kickerTop !== null) {
        assert(dm.kickerTop >= dm.navBottom + 12, `[desktop ${r}] Kicker Showroom non tocca navbar (gap >= 12px)`);
      }
      assert(dm.overflowX <= 0, `[desktop ${r}] 0px overflow`);
    }
    await ctxD.close();

    // 2. Mobile 390x844: 0 overflow, 0 collisioni, GDPR Consent Gate, Golf V R32, Ospite libero
    const ctxM = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    });
    const pageM = await ctxM.newPage();
    await pageM.goto(URL, { waitUntil: 'domcontentloaded' });
    await pageM.waitForTimeout(650);
    await dismissTourIfOpen(pageM);

    assert((await pageM.locator('iframe').count()) === 0, '[mobile] Zero iframe Sketchfab pre-consenso');
    const srText = await pageM.locator('main').innerText();
    assert(srText.includes('6.5s') && !srText.includes('+ Scarico R32'), '[mobile] Non-regressione Golf V R32');

    for (const r of ROUTES) {
      await pageM.evaluate((hash) => {
        window.location.hash = `#${hash}`;
        window.scrollTo(0, 0);
      }, r);
      await pageM.waitForTimeout(350);
      const mm = await pageM.evaluate(() => {
        const nav = document.querySelector('header .glass-hud').getBoundingClientRect();
        const h1 = document.querySelector('main h1').getBoundingClientRect();
        return {
          navBottom: nav.bottom,
          h1Top: h1.top,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert(mm.h1Top >= mm.navBottom, `[mobile ${r}] H1 non tocca navbar`);
      assert(mm.overflowX <= 0, `[mobile ${r}] 0px overflow orizzontale`);
    }
    await ctxM.close();
    console.log('\nALL PHASE 3 CI SMOKE TESTS PASSED!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
