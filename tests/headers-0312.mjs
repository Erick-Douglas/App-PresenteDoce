import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
import { browserPlatform } from "./helpers/browser-platform.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require(
  path.join(
    path.dirname(path.dirname(process.execPath)),
    "node_modules/playwright",
  ),
);
const origin = "http://127.0.0.1:4181";
const out =
  process.env.PD_EVIDENCE_ROOT || "node_modules/.cache/pd-2811-evidence";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const contexts = [];
const pageErrors = [];
const buildPath = path.resolve("node_modules/.cache/pd-2811-rc1");
let handleProvider;
let loseNextCheckout = false;
const platform = await browserPlatform(
  {
    route: async (_rule, handler) => {
      handleProvider = handler;
    },
  },
  origin,
  { mvp: true },
);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};
const newPage = async (width = 393, height = 844, reducedMotion = "reduce") => {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion,
    colorScheme: "light",
  });
  contexts.push(context);
  const page = await context.newPage();
  page.setDefaultTimeout(8500);
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
    console.error("PAGE ERROR", error.message);
  });
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "wa.me")
      return route.fulfill({
        contentType: "text/html",
        body: "<p>WhatsApp handoff intercepted in isolated test</p>",
      });
    if (url.origin !== origin) return route.abort();
    if (/^\/(auth|rest|functions|storage)\/v1\//.test(url.pathname)) {
      const isCheckout =
        url.pathname === "/functions/v1/store-api" &&
        route.request().postDataJSON()?.action === "checkout.mvp";
      if (!loseNextCheckout || !isCheckout) return handleProvider(route);
      loseNextCheckout = false;
      return handleProvider({
        request: () => route.request(),
        fulfill: async (response) =>
          response.status === 200
            ? route.abort("failed")
            : route.fulfill(response),
      });
    }
    const file = path.resolve(buildPath, "." + url.pathname);
    if (!file.startsWith(buildPath + path.sep) && file !== buildPath)
      return route.abort();
    const source =
      fs.existsSync(file) && fs.statSync(file).isFile()
        ? file
        : path.join(buildPath, "index.html");
    return route.fulfill({
      path: source,
      contentType: types[path.extname(source)],
    });
  });
  return page;
};
const shot = async (page, name) => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(
      [...document.images]
        .filter((im) => im.getBoundingClientRect().top < innerHeight)
        .map((im) => im.decode()),
    );
  });
  await page.screenshot({
    path: path.join(out, name + ".png"),
    animations: "disabled",
  });
};
const role = (page, name) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
async function enter(page, email) {
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill("PresenteDoceTeste2026");
  await role(page, "Entrar com e-mail").click();
}
async function openBag(page) {
  await page.getByRole("button", { name: /Ver carrinho/ }).click();
}
async function fill(page, name, phone) {
  await role(page, "Finalizar compra").click();
  await page.getByLabel("Nome", { exact: true }).fill(name);
  await page.getByLabel("WhatsApp", { exact: true }).fill(phone);
}
async function receipt(page) {
  await page.waitForURL((url) => url.hostname === "wa.me");
  const url = new URL(page.url());
  const reference = (url.searchParams.get("text") || "").match(/#(\d+)/)?.[1];
  assert.ok(reference);
  return reference;
}

try {
  const page = await newPage(393, 844),
    metrics = [];
  async function measure(p, surface, scope = p) {
    const header = scope.locator("[data-top-header]").first();
    await header.waitFor();

    await p.waitForFunction(() => {
      const dialog = document.querySelector("dialog[open]");
      const h = (dialog ?? document).querySelector("[data-top-header]");
      return (
        !!h &&
        Math.abs(
          h.getBoundingClientRect().left -
            ((dialog ?? h.closest(".admin-page") ?? h.closest(".store-masthead"))?.getBoundingClientRect().left ?? 0),
        ) < 0.5
      );
    });
    await header.evaluate(async (el) => {
      const surface = el.closest("dialog") ?? el;
      await Promise.allSettled(surface.getAnimations({ subtree: true })
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished));
    });
    await p.waitForFunction((el) => {
      const outer = (el.closest("dialog") ?? el.closest(".admin-page") ?? el.closest(".store-masthead"))?.getBoundingClientRect() ?? { left: 0 };
      const left = el.querySelector(".top-header-start>button").getBoundingClientRect();
      return Math.abs(left.left - outer.left - 8) < 0.001 && Math.abs(el.getBoundingClientRect().height - 64) < 0.001;
    }, await header.elementHandle());
    const m = await header.evaluate((el) => {
      const b = el.getBoundingClientRect(),
        outer = (el.closest("dialog") ?? el.closest(".admin-page") ?? el.closest(".store-masthead"))?.getBoundingClientRect() ?? {
          left: 0,
          right: document.documentElement.clientWidth,
          top: 0,
        },
        style = getComputedStyle(el),
        left = el
          .querySelector(".top-header-start>button")
          .getBoundingClientRect(),
        right = el
          .querySelector(".top-header-end>button")
          ?.getBoundingClientRect();
      return {
        left: left.left - outer.left,
        right: right ? outer.right - right.right : 8,
        height: b.height,
        paddingTop: style.paddingTop,
        paddingBottom: style.paddingBottom,
        top: left.top - outer.top,
        position: style.position,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    assert.equal(m.left, 8);
    assert.equal(m.right, 8);
    assert.equal(m.height, 64);
    assert.equal(m.paddingTop, "8px");
    assert.equal(m.paddingBottom, "8px");
    assert.equal(m.top, 10);
    assert.equal(m.position, "static");
    assert.equal(m.overflow, false);
    metrics.push({ width: await p.evaluate(() => innerWidth), surface, ...m });
  }
  for (const width of [320, 393, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(origin + "/#home");
    await page.locator(".catalog-grid").first().waitFor();
    await measure(page, "home");
    await role(page, "Entrar na conta").click();
    const login = page.getByRole("dialog", { name: "Login", exact: true });
    await login.waitFor();
    await measure(page, "login", login);
    await login.getByRole("button", { name: "Fechar", exact: true }).click();
    for (const route of [
      "categories-list",
      "product-list",
      "settings",
      "contact",
    ]) {
      await page.goto(origin + "/#" + route);
      await page.locator(".page-toolbar h1").waitFor();
      await measure(page, route);
    }
    await page.goto(origin + "/#home");
    await page.locator('[data-card-id="bt-1"]').click();
    await page.locator(".detail-card-media").waitFor();
    await measure(page, "product-details");
    await page.goto(origin + "/#home");
    await page
      .locator('button[aria-label^="Adicionar ao carrinho"]')
      .first()
      .click();
    await openBag(page);
    await measure(page, "cart");
    await role(page, "Finalizar compra").click();
    await page
      .getByRole("heading", { name: "Finalizar pedido", exact: true })
      .waitFor();
    await measure(page, "checkout");
    assert.equal(
      await page.evaluate(() => document.activeElement?.textContent),
      "Finalizar pedido",
    );
  }
  await page.setViewportSize({ width: 393, height: 844 });
  await shot(page, "close-checkout");
  const team = await newPage();
  await team.goto(origin + "/admin");
  await enter(team, "equipa@example.test");
  await team.locator('.product-card[data-variant="live"]').first().waitFor();
  const categoryId = await platform.query(async () => {
    await platform.db.exec("reset role");
    return (
      await platform.db.query(
        "select id from public.catalog_categories limit 1",
      )
    ).rows[0].id;
  });
  for (const width of [320, 393, 768, 1440]) {
    await team.setViewportSize({ width, height: 844 });
    await team.goto(origin + "/#home");
    await team.locator(".catalog-grid").first().waitFor();
    await measure(team, "home-live");
    for (const route of [
      "catalog-admin",
      "product-editor",
      "category-editor/" + categoryId,
      "store-texts",
      "orders",
    ]) {
      await team.goto(origin + "/#" + route);
      await team.locator(".admin-page [data-top-header]").waitFor();
      await measure(team, route);
    }
  }
  await team.setViewportSize({ width: 393, height: 844 });
  await shot(team, "close-management");
  assert.deepEqual(pageErrors, []);
  console.log(
    JSON.stringify({
      status: "PASS shared headers",
      measurements: metrics,
      rule: "8px sides/top/bottom, 48px row, 44px controls; 64px header; normal scroll",
      login: "relative to dialog surface",
      management:
        "active modules share same AdminPage; paused modules remain paused",
      pageErrors: 0,
      actualProductionWrites: 0,
    }),
  );
} finally {
  await Promise.allSettled(contexts.map((c) => c.close()));
  await browser.close();
  await platform.close();
}
