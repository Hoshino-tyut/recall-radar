const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

function findBrowser() {
  const candidates = [
    process.env.BROWSER_PATH,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/microsoft-edge",
    "/usr/bin/chromium"
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function run() {
  const executablePath = findBrowser();
  if (!executablePath) {
    throw new Error("No local Edge/Chrome found. Set BROWSER_PATH and retry.");
  }

  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
      if (message.type() === "warning" && !message.text().includes("Import rejected:")) {
        consoleErrors.push(`warning: ${message.text()}`);
      }
    });

    const appUrl = pathToFileURL(path.resolve(__dirname, "..", "index.html")).href;
    await page.goto(appUrl, { waitUntil: "load" });
    await page.waitForSelector("#view-home.active");

    let state = await page.evaluate(() => window.__RECALL_RADAR__.getState());
    assert.equal(state.cards.length, 8, "starter deck should contain 8 cards");
    assert.equal(await page.locator("#metricTotal").textContent(), "8");
    const dueCount = await page.evaluate(() => window.__RECALL_RADAR__.getDueCards().length);
    assert.equal(await page.locator("#navDueCount").textContent(), String(dueCount));
    assert.equal(await page.locator("#metricDue").textContent(), String(dueCount));
    assert.equal(await page.locator("#orbitDue").textContent(), "0");
    assert.ok((await page.locator(".local-only-badge").textContent()).includes("仅存本机"));

    await page.locator('.up-next-item[data-action="add"]').click();
    await page.locator("#cardDialog").waitFor({ state: "visible" });
    await page.locator('[data-action="close-dialog"]').first().click();

    await page.locator('.up-next-item[data-view="library"]').click();
    await page.waitForSelector("#view-library.active");
    await page.locator('.nav-button[data-view="home"]').click();
    await page.locator('.up-next-item[data-action="start-review"]').click();
    await page.waitForSelector("#view-review.active");
    await page.locator('#view-review [data-view="home"]').click();

    await page.locator('button[data-action="add"]').first().click();
    await page.locator("#cardFront").fill("浏览器本地存储的作用是什么？");
    await page.locator("#cardBack").fill("在浏览器中持久保存键值数据，刷新页面后仍然存在。");
    await page.locator("#cardTags").fill("Web, 测试");
    await page.locator('#cardForm button[type="submit"]').click();
    await page.locator("#cardDialog").waitFor({ state: "hidden" });
    state = await page.evaluate(() => window.__RECALL_RADAR__.getState());
    assert.equal(state.cards.length, 9, "a valid card should be added");
    await page.reload({ waitUntil: "load" });
    state = await page.evaluate(() => window.__RECALL_RADAR__.getState());
    assert.equal(state.cards.length, 9, "added card should persist across reloads");

    await page.locator('button[data-action="add"]').first().click();
    await page.locator('#cardForm button[type="submit"]').click();
    assert.equal(await page.locator("#cardDialog").evaluate((dialog) => dialog.open), true);
    state = await page.evaluate(() => window.__RECALL_RADAR__.getState());
    assert.equal(state.cards.length, 9, "empty form must not add a card");
    await page.locator('[data-action="close-dialog"]').first().click();

    await page.setInputFiles("#importInput", {
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from("{ this is not json")
    });
    await page.waitForFunction(() =>
      document.querySelector("#toastStack")?.textContent.includes("导入失败")
    );
    state = await page.evaluate(() => window.__RECALL_RADAR__.getState());
    assert.equal(state.cards.length, 9, "invalid import must preserve existing cards");

    const scheduled = await page.evaluate(() => {
      const now = new Date("2026-11-12T08:00:00+08:00").getTime();
      return window.__RECALL_RADAR__.calculateSchedule(
        { intervalDays: 2, ease: 2.5, reviews: 2, repetitions: 2, lapses: 0 },
        "remember",
        now
      );
    });
    assert.equal(scheduled.intervalDays, 5);
    assert.equal(scheduled.ease, 2.6);
    assert.equal(scheduled.repetitions, 3);

    const fuzzySchedule = await page.evaluate(() => {
      const now = Date.now();
      return window.__RECALL_RADAR__.calculateSchedule(
        { intervalDays: 1, ease: 2.5, reviews: 1, repetitions: 1, lapses: 0 },
        "fuzzy",
        now
      );
    });
    assert.equal(fuzzySchedule.intervalDays, 6);
    assert.equal(fuzzySchedule.ease, 2.36);

    const reviewedId = await page.evaluate(() => window.__RECALL_RADAR__.getDueCards()[0].id);
    await page.locator("#startReviewButton").click();
    await page.keyboard.press("Space");
    await page.waitForSelector(".grade-grid");
    assert.equal(await page.locator("[data-grade]").count(), 3, "review should expose three ratings");
    await page.keyboard.press("2");
    const reviewed = await page.evaluate(
      (id) => window.__RECALL_RADAR__.getState().cards.find((card) => card.id === id),
      reviewedId
    );
    assert.equal(reviewed.reviews, 2);
    assert.equal(reviewed.repetitions, 2);
    assert.ok(reviewed.dueAt > Date.now());
    assert.equal(await page.locator("#orbitDue").textContent(), "1");

    await page.locator('.nav-button[data-view="library"]').click();
    assert.equal(await page.locator(".card-signals").count(), 9);
    assert.equal(await page.locator(".flashcard-item .stage-label").count(), 9);
    assert.equal(await page.locator(".flashcard-meta .status-dot").count(), 0);
    assert.ok(
      (await page.locator(".card-signals").first().textContent()).includes("下次复习")
    );
    await page.locator("#sortSelect").selectOption("mastery");
    assert.equal(await page.locator("#sortSelect").inputValue(), "mastery");
    assert.equal(
      await page.locator(".mastery-head strong").first().textContent(),
      "0%",
      "mastery sort should place the least mastered cards first"
    );

    await page.locator('.nav-button[data-view="home"]').click();
    await page.keyboard.press("/");
    await page.waitForSelector("#view-library.active");
    // The app focuses the search box on the next animation frame; wait for it instead of racing it.
    await page
      .waitForFunction(() => document.activeElement?.id === "searchInput", null, { timeout: 3000 })
      .catch(() => {});
    assert.equal(
      await page.evaluate(() => document.activeElement?.id),
      "searchInput",
      "slash should focus search"
    );

    const mobile = await context.newPage();
    await mobile.setViewportSize({ width: 390, height: 844 });
    await mobile.goto(appUrl, { waitUntil: "load" });
    const navBox = await mobile.locator(".nav").boundingBox();
    assert.ok(navBox && navBox.y > 700, "mobile navigation should stay at viewport bottom");

    // Regression: the 7-day forecast must count each future day on its own,
    // instead of accumulating every card due from today up to that day.
    const forecastPage = await context.newPage();
    await forecastPage.goto(appUrl, { waitUntil: "load" });
    await forecastPage.evaluate(() => {
      const stored = window.__RECALL_RADAR__.state();
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const todayStart = start.getTime();
      const day = 24 * 60 * 60 * 1000;
      const at = (offsetDays, hour) => {
        const date = new Date(todayStart + offsetDays * day);
        date.setHours(hour, 0, 0, 0);
        return date.getTime();
      };
      const base = stored.cards[0];
      stored.cards = [
        { ...base, id: "fc-overdue", front: "overdue", dueAt: at(-2, 12) },
        { ...base, id: "fc-today", front: "today", dueAt: at(0, 23) },
        { ...base, id: "fc-tomorrow", front: "tomorrow", dueAt: at(1, 12) },
        { ...base, id: "fc-day3", front: "day 3", dueAt: at(3, 9) }
      ];
      localStorage.setItem("recall-radar:v1", JSON.stringify(stored));
    });
    await forecastPage.reload({ waitUntil: "load" });
    await forecastPage.waitForSelector("#view-home.active");
    const forecastCounts = await forecastPage.$$eval("#forecastChart .forecast-value", (nodes) =>
      nodes.map((node) => Number(node.textContent.trim()))
    );
    assert.deepEqual(
      forecastCounts,
      [2, 1, 0, 1, 0, 0, 0],
      "forecast: today counts overdue + due today; each future day counts only its own cards"
    );

    // Regression: duplicate ids and ids containing quotes must stay editable/deletable.
    const idPage = await context.newPage();
    await idPage.goto(appUrl, { waitUntil: "load" });
    await idPage.evaluate(() => {
      const stored = window.__RECALL_RADAR__.state();
      const base = stored.cards[0];
      stored.cards = [
        { ...base, id: "same", front: "DUP-A" },
        { ...base, id: "same", front: "DUP-B" },
        { ...base, id: 'x" data-probe="1', front: "QUOTE" }
      ];
      localStorage.setItem("recall-radar:v1", JSON.stringify(stored));
    });
    await idPage.reload({ waitUntil: "load" });
    const storedIds = await idPage.evaluate(() => window.__RECALL_RADAR__.getState().cards.map((card) => card.id));
    assert.equal(new Set(storedIds).size, 3, "duplicate card ids should be reassigned on load");
    assert.equal(storedIds[0], "same", "the first card keeps its original id");
    await idPage.evaluate(() => {
      location.hash = "#library";
    });
    await idPage.reload({ waitUntil: "load" });
    await idPage.waitForSelector("#view-library.active");
    const quoteButton = idPage.locator(".flashcard-item", { hasText: "QUOTE" }).locator('[data-action="edit"]');
    assert.equal(await quoteButton.getAttribute("data-probe"), null, "quoted ids must not inject attributes");
    assert.equal(await quoteButton.getAttribute("data-id"), 'x" data-probe="1', "quoted ids should round-trip");
    await idPage.locator(".flashcard-item", { hasText: "DUP-B" }).locator('[data-action="edit"]').click();
    await idPage.locator("#cardDialog").waitFor({ state: "visible" });
    assert.equal(
      await idPage.locator("#cardFront").inputValue(),
      "DUP-B",
      "editing the second duplicate should open that card"
    );

    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);
    console.log("All browser checks passed.");
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
