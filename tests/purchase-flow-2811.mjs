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
  const status = page
    .getByRole("status")
    .filter({ hasText: /Pedido #\d+.*Aguardando confirmação/ });
  try {
    await status.waitFor();
  } catch (error) {
    console.error(
      (await page.locator("body").innerText()).slice(-2500),
      platform.errors,
    );
    throw error;
  }
  const reference = (await status.textContent()).match(/#(\d+)/)[1];
  const href = await page
    .getByRole("link", { name: "Abrir mensagem no WhatsApp" })
    .getAttribute("href");
  assert.equal(new URL(href).hostname, "wa.me");
  assert.match(
    decodeURIComponent(href),
    new RegExp("Solicitação #" + reference),
  );
  return reference;
}
try {
  const page = await newPage();
  await page.goto(origin + "/#home");
  await page.locator('[data-card-id="bt-1"]').click();
  await page.locator(".detail-card-media").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const photo = await page.locator(".detail-card-media").boundingBox();
  assert.equal(photo.width, 280);
  assert.equal(photo.height, 250);
  assert.equal(
    await page.getByRole("button", { name: "Favorito", exact: true }).count(),
    0,
  );
  assert.equal(await page.getByText("Observações", { exact: true }).count(), 0);
  const quantity = page.getByRole("group", {
    name: "Quantidade do produto",
    exact: true,
  });
  assert.ok(
    (await quantity.boundingBox()).y <
      (await page.locator(".detail-description").boundingBox()).y,
  );
  await role(page, "Aumentar quantidade").click();
  assert.equal(await page.getByText("Incluído", { exact: true }).count(), 0);
  await page.getByText("1 de 5", { exact: true }).waitFor();
  await role(page, /Mini \(800g\)/).click();
  const dot = await page
    .locator('.purchase-option-list [aria-pressed="true"] .choice-indicator')
    .evaluate((el) => ({
      radius: getComputedStyle(el).borderRadius,
      text: el.textContent.trim(),
      background: getComputedStyle(el, "::after").backgroundColor,
      font: getComputedStyle(el.parentElement).fontSize,
    }));
  assert.equal(dot.radius, "50%");
  assert.equal(dot.text, "");
  assert.ok(parseFloat(dot.font) >= 14);
  await shot(page, "flow-detalhe");
  await role(page, "Avançar").click();
  await role(page, /Chocolate/).click();
  await role(page, "Avançar").click();
  await role(page, /Brigadeiro/).click();
  await role(page, /Morango/).click();
  await role(page, /Morango/).click();
  assert.equal(
    await role(page, /Brigadeiro/).getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await role(page, /Morango/).getAttribute("aria-pressed"),
    "false",
  );
  await role(page, "Avançar").click();
  await page.getByLabel("Adicionar foto 1").setInputFiles([]);
  assert.equal(await page.locator("textarea").count(), 0);
  await role(page, "Avançar").click();
  await page
    .getByRole("heading", { name: "Basta conferir e confirmar!" })
    .waitFor();
  await page
    .getByText("2x Bolo Temático Personalizado", { exact: true })
    .waitFor();
  await shot(page, "flow-confirmacao");
  assert.equal(
    await page
      .locator(".page-toolbar")
      .evaluate((el) => Math.round(el.getBoundingClientRect().top)),
    0,
  );
  await role(page, "Confirmar").click();
  const bag = page.getByRole("button", { name: /^Ver carrinho,/ });
  await bag.waitFor();
  assert.equal((await bag.boundingBox()).width, 196);
  await bag.click();
  await page.getByRole("heading", { name: "Carrinho", exact: true }).waitFor();
  assert.equal(
    await page
      .getByRole("heading", { name: "Resumo da encomenda", exact: true })
      .count(),
    0,
  );
  assert.equal(
    await page.locator(".checkout-summary .checkout-card").count(),
    0,
  );
  const line = page.locator(".checkout-items > li").first();
  const title = await line.locator("h3").boundingBox(),
    price = await line.locator(".checkout-line-total").boundingBox();
  assert.ok(price.y >= title.y + title.height);
  assert.ok(price.x < 200);
  await shot(page, "flow-sacola");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await role(page, "Finalizar compra").click();
  await page
    .getByRole("heading", { name: "Finalizar pedido", exact: true })
    .waitFor();
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => Math.round(scrollY)), 0);
  assert.equal(
    await page.evaluate(() => document.activeElement?.tagName),
    "H1",
  );
  assert.ok(
    (await page.locator(".checkout-items").boundingBox()).y <
      (await page.locator(".fulfillment-card").boundingBox()).y,
  );
  await page.getByRole("radio", { name: "Recolha", exact: true }).waitFor();
  assert.equal(
    await page.locator(".pickup-address address").textContent(),
    "Rua da Fixture, 10, Lisboa",
  );
  assert.equal(await page.getByText(/antecedência mínima de 48/).count(), 0);
  assert.equal(await page.getByText(/pagamento é combinado/).count(), 0);
  assert.ok(
    (await page.locator(".schedule-card").boundingBox()).y <
      (await page.locator(".payment-card").boundingBox()).y,
  );
  await shot(page, "flow-finalizar-topo");
  await page.getByRole("radio", { name: "Entrega", exact: true }).check();
  for (const label of [
    "Rua ou avenida",
    "Número, andar ou porta",
    "Código postal",
    "Localidade",
  ])
    assert.equal(
      await page.getByLabel(label, { exact: true }).getAttribute("required"),
      "",
    );
  await page.getByLabel("Rua ou avenida").fill("Rua dos Testes");
  await page.getByLabel("Número, andar ou porta").fill("42");
  await page.getByLabel("Código postal").fill("0000-000");
  await page.getByLabel("Localidade").fill("Lisboa fictícia");
  await page.getByLabel("Nome", { exact: true }).fill("Cliente Fixture");
  await page.getByLabel("WhatsApp", { exact: true }).fill("+351000000111");
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await page.getByLabel("Data pretendida", { exact: true }).fill(tomorrow);
  await page.getByLabel("Horário pretendido", { exact: true }).fill("12:00");
  await page.getByRole("radio", { name: "Dinheiro", exact: true }).check();
  await page.getByLabel("Troco para (opcional)").fill("100");
  await shot(page, "flow-finalizar-entrega");
  await role(page, "Finalizar pedido").click();
  await role(page, "Continuar como convidado").click();
  await receipt(page);
  await shot(page, "flow-pedido");
  for (const width of [320, 393, 768, 1440]) {
    const check = await newPage(width, 844);
    await check.goto(origin + "/#home");
    await check.locator('[data-card-id="bt-1"]').click();
    await check.locator(".detail-card-media").waitFor();
    assert.equal(
      await check.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
    await check.locator(".step-content").waitFor();
    assert.ok(
      await check
        .locator(".purchase-option-list .ui-choice")
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 14),
    );
  }
  const simple = await newPage();
  await simple.goto(origin + "/#home");
  const simpleCard = simple
    .locator(".product-card")
    .filter({
      has: simple.locator('button[aria-label^="Adicionar ao carrinho"]'),
    })
    .first();
  await simpleCard.locator("[data-card-id]").click();
  await simple
    .getByRole("group", { name: "Quantidade do produto", exact: true })
    .waitFor();
  assert.equal(await simple.locator(".mvp-steps").count(), 0);
  assert.equal(await simple.locator("textarea").count(), 0);
  await role(simple, "Aumentar quantidade").click();
  await role(simple, "Adicionar").click();
  await simple
    .getByRole("button", { name: /^Ver carrinho, 2 itens/ })
    .waitFor();
  const installed = await newPage();
  await installed.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", {
      value: true,
      configurable: true,
    }),
  );
  await installed.goto(origin + "/#home");
  await installed.locator(".catalog-grid").first().waitFor();
  assert.equal(
    await installed.evaluate(() => document.documentElement.dataset.appDisplay),
    "standalone",
  );
  assert.equal(
    await installed
      .locator(".category-rail")
      .evaluate((el) => getComputedStyle(el).overscrollBehaviorX),
    "contain",
  );
  const manifest = await installed.evaluate(() =>
    fetch("/manifest.json").then((r) => r.json()),
  );
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.scope, "/");
  assert.deepEqual(pageErrors, []);
  console.log(
    JSON.stringify({
      photo,
      selection: dot,
      cart: "compact pill; unit price below title; no summary card",
      checkout:
        "top restored, items first, pickup address, delivery address, date/time, payment, guest order",
      notice: "tomorrow request accepted pending confirmation",
      widths: [320, 393, 768, 1440],
      pageErrors: pageErrors.length,
    }),
  );
} finally {
  await Promise.allSettled(contexts.map((c) => c.close()));
  await browser.close();
  await platform.close();
}
