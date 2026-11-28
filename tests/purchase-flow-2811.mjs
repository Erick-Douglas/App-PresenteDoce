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
  const metrics = [];
  for (const width of [320, 393, 768, 1440]) {
    const page = await newPage(width, 844);
    await page.goto(origin);
    await page.locator(".catalog-grid").first().waitFor();
    assert.equal(await role(page, "Vitrine de produtos").count(), 0);
    await role(page, "Abrir menu").click();
    for (const label of [
      "Favoritos",
      "Perfil e aparência",
      "Como instalar",
      "Instalar app",
    ])
      assert.equal(await role(page, label).count(), 0);
    await role(page, "Fechar menu").click();
    for (const hash of ["saved", "welcome"]) {
      await page.goto(origin + "/#" + hash);
      await page.locator("#home-greeting").waitFor();
      assert.equal((await page.locator(".catalog-grid").count()) > 0, true);
    }
    // A search covers the whole storefront even after selecting another category.
    const rail = page.getByRole("group", { name: "Filtrar por categoria" });
    await rail
      .getByRole("button", { name: "Brigadeiros", exact: true })
      .click();
    const search = page.getByRole("searchbox", { name: "O que você procura?" });
    await search.fill("BOLO");
    assert.ok((await page.locator('[data-card-id="bt-1"]').count()) > 0);
    await search.fill("tematico");
    assert.ok((await page.locator('[data-card-id="bt-1"]').count()) > 0);
    if (width < 768)
      assert.equal(
        await search.evaluate((el) => getComputedStyle(el).fontSize),
        "16px",
      );
    await search.focus();
    await search.press("Enter");
    assert.equal(
      await search.evaluate((el) => document.activeElement === el),
      false,
    );
    await search.fill("produto-inexistente-123");
    assert.equal(await page.locator("[data-card-id]").count(), 0);
    await page
      .getByRole("status")
      .filter({ hasText: "Nenhum produto encontrado." })
      .waitFor();
    await search.fill("bolo");
    await rail.getByRole("button", { name: "Todos", exact: true }).click();
    assert.equal(await search.inputValue(), "");
    await role(page, "Entrar na conta").click();
    const login = page.getByRole("dialog", { name: "Login", exact: true });
    await login.waitFor();
    if (width < 768)
      for (const type of ["email", "password"])
        assert.equal(
          await login
            .locator('input[type="' + type + '"]')
            .evaluate((el) => getComputedStyle(el).fontSize),
          "16px",
        );
    await page.getByRole("button", { name: "Fechar", exact: true }).click();
    await page
      .locator('button[aria-label^="Adicionar ao carrinho"]')
      .first()
      .click();
    await page.locator('.floating-cart[data-expanded="true"]').waitFor();
    const bag = page.getByRole("button", { name: /^Ver carrinho,/ });
    assert.equal((await bag.boundingBox()).width, 196);
    await page.locator("#home-greeting").click();
    await page.locator('.floating-cart[data-expanded="false"]').waitFor();
    assert.equal((await bag.boundingBox()).width, 80);
    assert.equal(await page.locator(".cart-quantity").isVisible(), true);
    assert.equal(await page.locator(".cart-compact-copy").isVisible(), false);
    await bag.click();
    await page
      .getByRole("heading", { name: "Carrinho", exact: true })
      .waitFor();
    assert.equal(
      await page.locator(".checkout-summary .checkout-card").count(),
      0,
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
    metrics.push({ width, expanded: 196, minimized: 80 });
  }
  const page = await newPage(393, 620);
  await platform.query(async () => {
    await platform.db.exec("reset role");
    await platform.db.query(
      "update public.catalog_products set details=jsonb_set(details,'{description}',to_jsonb($1::text)) where id='bt-1'",
      [
        "Descrição completa de teste para verificar a leitura sem cortar o conteúdo. ".repeat(
          12,
        ),
      ],
    );
  });
  await page.goto(origin);
  await page.locator('[data-card-id="bt-1"]').click();
  await page.locator(".detail-card-media").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const geometry = await page.evaluate(() => ({
    photo: document
      .querySelector(".detail-card-media")
      .getBoundingClientRect()
      .toJSON(),
    panel: document.querySelector(".detail-sticky").getBoundingClientRect()
      .height,
    description: document
      .querySelector(".detail-description p")
      .getBoundingClientRect().height,
    descriptionOverflow:
      document.querySelector(".detail-description p").scrollHeight > 104,
    headerPosition: getComputedStyle(document.querySelector(".page-toolbar"))
      .position,
  }));
  assert.equal(geometry.photo.width, 280);
  assert.equal(geometry.photo.height, 250);
  assert.ok(geometry.panel < 410);
  assert.equal(geometry.description, 104);
  assert.equal(geometry.descriptionOverflow, true);
  assert.equal(geometry.headerPosition, "static");
  await page.evaluate(() => window.scrollTo(0, 220));
  assert.ok(
    await page
      .locator(".page-toolbar")
      .evaluate((el) => el.getBoundingClientRect().top < 0),
  );
  await role(page, /Mini \(800g\)/).click();
  await role(page, "Avançar").click();
  await role(page, /Chocolate/).click();
  await role(page, "Avançar").click();
  await role(page, /Brigadeiro/).click();
  await role(page, "Avançar").click();
  await page.getByLabel("Adicionar foto 1").setInputFiles([]);
  assert.equal(await page.getByLabel(/Detalhes da referência/).count(), 1);
  await role(page, "Avançar").click();
  await role(page, "Confirmar").click();
  await page.locator(".home-search input").fill("");
  await page.locator('.floating-cart[data-expanded="false"]').waitFor();
  await page.locator('[data-card-id="bt-1"]').click();
  assert.equal(await page.locator(".product-cart-context").count(), 0);
  assert.equal(
    await role(page, "Adicionar outro com novas escolhas").count(),
    0,
  );
  await role(page, "Aumentar quantidade").click();
  for (let i = 0; i < 4; i++) await role(page, "Avançar").click();
  await role(page, "Confirmar").click();
  await page.locator('.floating-cart[data-expanded="true"]').waitFor();
  await shot(page, "direct-home-expanded");
  await page.mouse.move(190, 220);
  await page.mouse.wheel(0, 120);
  await page.locator('.floating-cart[data-expanded="false"]').waitFor();
  await shot(page, "direct-home-minimized");
  await openBag(page);
  assert.equal(await page.locator(".checkout-items>li").count(), 1);
  await fill(page, "Cliente Fixture", "+351000000111");
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await page.getByLabel("Data pretendida", { exact: true }).fill(tomorrow);
  await page.getByLabel("Horário pretendido", { exact: true }).fill("12:00");
  await shot(page, "direct-finalizar");
  await role(page, "Finalizar pedido").click();
  const first = await receipt(page);
  await page.goto(origin + "/#cart");
  await role(page, "Finalizar pedido").waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0);
  for (const label of [
    "Criar conta",
    "Copiar mensagem",
    "Fazer outra encomenda",
    "Continuar como convidado",
  ])
    assert.equal(await role(page, label).count(), 0);
  assert.equal(
    await page
      .getByRole("link", { name: "Abrir mensagem no WhatsApp" })
      .count(),
    0,
  );
  assert.equal(
    await page.getByText("Ver mensagem do pedido", { exact: true }).count(),
    0,
  );
  const persisted = await page.evaluate(() =>
    JSON.parse(
      sessionStorage.getItem(
        "presente-doce:checkout:11111111-1111-4111-a111-111111111111",
      ),
    ),
  );
  assert.equal(String(persisted.receipt.order.reference), first);
  assert.ok(persisted.submittedCartKey);
  await role(page, "Finalizar pedido").click();
  assert.equal(await receipt(page), first);
  const count = async () =>
    platform.query(async () => {
      await platform.db.exec("reset role");
      return (
        await platform.db.query("select count(*)::int n from public.orders")
      ).rows[0].n;
    });
  assert.equal(await count(), 1);
  await page.goto(origin);
  await page.locator(".catalog-grid").first().waitFor();
  await page.locator(".floating-cart").waitFor({ state: "hidden" });
  const simple = page
    .locator(".product-card")
    .filter({
      has: page.locator('button[aria-label^="Adicionar ao carrinho"]'),
    })
    .first();
  await simple.locator("[data-card-id]").click();
  assert.equal(
    await page
      .locator(".detail-description p")
      .evaluate((el) => el.getBoundingClientRect().height),
    104,
  );
  assert.equal(await page.locator(".mvp-steps").count(), 0);
  await role(page, "Adicionar").click();
  await openBag(page);
  assert.equal(await page.locator(".checkout-items>li").count(), 1);
  await role(page, "Finalizar compra").click();
  await role(page, "Finalizar pedido").click();
  const second = await receipt(page);
  assert.notEqual(first, second);
  assert.equal(await count(), 2);
  const installed = await newPage();
  await installed.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", {
      value: true,
      configurable: true,
    }),
  );
  await installed.goto(origin);
  await installed.locator(".catalog-grid").first().waitFor();
  assert.equal(
    await installed.evaluate(() => document.documentElement.dataset.appDisplay),
    "standalone",
  );
  await role(installed, "Abrir menu").click();
  assert.equal(await role(installed, "Como instalar").count(), 0);
  assert.deepEqual(pageErrors, []);
  console.log(
    JSON.stringify({
      metrics,
      search:
        "global across category, accent-insensitive, empty state, Enter dismisses keyboard; search/login 16px on mobile",
      geometry,
      checkout:
        "direct save -> intercepted WhatsApp; no account or receipt actions; retry reuses reference; new visit begins new basket",
      description: "104px for simple/customized, long text scrollable",
      reservedRoutes: "welcome/saved -> storefront",
      pageErrors: pageErrors.length,
    }),
  );
} finally {
  await Promise.allSettled(contexts.map((c) => c.close()));
  await browser.close();
  await platform.close();
}
