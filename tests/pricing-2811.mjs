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
  await platform.query(async () => {
    await platform.db.exec("reset role");
    const row = (
      await platform.db.query(
        "select details from public.catalog_products where id='bt-1'",
      )
    ).rows[0];
    const groups = row.details.optionGroups;
    groups[0].pricing = "base";
    groups[0].options[0].extraCents = 1990;
    groups[0].options[1].extraCents = 4500;
    groups[1].options[1].extraCents = 200;
    groups[2].options[1].extraCents = 300;
    await platform.db.query(
      "update public.catalog_products set details=details||$1::jsonb where id='bt-1'",
      [JSON.stringify({ optionGroups: groups })],
    );
  });
  const page = await newPage(393, 844);
  await page.goto(origin);
  const card = page
    .locator(".product-card")
    .filter({ has: page.locator('[data-card-id="bt-1"]') });
  await card.getByText(/19,90/).waitFor();
  await card.locator('[data-card-id="bt-1"]').click();
  const mini = role(page, /Mini \(800g\)/),
    small = role(page, /Pequeno \(1,5kg\)/);
  assert.equal(await mini.getAttribute("aria-pressed"), "true");
  assert.ok((await mini.textContent()).includes("19,90"));
  assert.ok(!(await mini.textContent()).includes("+"));
  await mini.click();
  assert.equal(await mini.getAttribute("aria-pressed"), "true");
  await page.locator(".detail-price").getByText(/19,90/).waitFor();
  await small.click();
  await page.locator(".detail-price").getByText(/45,00/).waitFor();
  await role(page, "Avançar").click();
  await role(page, /Baunilha/).click();
  await page.locator(".detail-price").getByText(/47,00/).waitFor();
  await role(page, "Avançar").click();
  await role(page, /Morango/).click();
  await page.locator(".detail-price").getByText(/50,00/).waitFor();
  await role(page, "Aumentar quantidade").click();
  await page
    .locator(".detail-price")
    .getByText(/100,00/)
    .waitFor();
  await role(page, "Avançar").click();
  await role(page, "Avançar").click();
  await page
    .locator(".choices-summary-total")
    .getByText(/100,00/)
    .waitFor();
  await shot(page, "price-confirmacao");
  await role(page, "Confirmar").click();
  await page.getByText("Adicionado ao seu carrinho", { exact: true }).waitFor();
  await openBag(page);
  await page
    .locator(".checkout-line-total")
    .getByText(/100,00/)
    .waitFor();
  await role(page, "Finalizar compra").click();
  await page.getByLabel("Nome", { exact: true }).fill("Preço Fixture");
  await page.getByLabel("WhatsApp", { exact: true }).fill("+351000000444");
  await role(page, "Finalizar pedido").click();
  await receipt(page);
  const message = new URL(page.url()).searchParams.get("text");
  assert.ok(message.includes("45,00"));
  assert.ok(!message.includes("(+45,00"));
  await platform.query(async () => {
    await platform.db.exec("reset role");
    const row = (
      await platform.db.query(
        "select unit_cents,quantity from public.order_items",
      )
    ).rows[0];
    assert.equal(row.unit_cents, 5000);
    assert.equal(row.quantity, 2);
  });
  const admin = await newPage(393, 844);
  await admin.goto(origin + "/admin");
  await enter(admin, "equipa@example.test");
  await admin.locator('.product-card[data-variant="live"]').first().waitFor();
  await admin.goto(origin + "/#product-editor/bt-1");
  const mode = admin.getByLabel("Preço do grupo 1", { exact: true });
  await mode.waitFor();
  assert.equal(await mode.inputValue(), "base");
  assert.equal(
    await admin.getByLabel("Preço 1.1", { exact: true }).inputValue(),
    "19,90",
  );
  await admin.getByLabel("Preço 1.2", { exact: true }).fill("48,00");
  await shot(admin, "price-editor");
  await role(admin, "Guardar produto").click();
  await admin
    .getByLabel("Preço do grupo 1", { exact: true })
    .waitFor({ state: "hidden" });
  await platform.query(async () => {
    await platform.db.exec("reset role");
    const d = (
      await platform.db.query(
        "select details from public.catalog_products where id='bt-1'",
      )
    ).rows[0].details;
    assert.equal(Number(d.price), 19.9);
    assert.equal(d.optionGroups[0].pricing, "base");
    assert.equal(d.variants[1].price, 48);
    const row = (
      await platform.db.query("select unit_cents from public.order_items")
    ).rows[0];
    assert.equal(row.unit_cents, 5000);
  });
  assert.deepEqual(pageErrors, []);
  console.log(
    JSON.stringify({
      status: "PASS pricing browser",
      mini: 19.9,
      small: 45,
      withExtras: 50,
      twoUnits: 100,
      defaultSize: "Mini selected and remains selected",
      editor:
        "saved absolute size 48 while storefront stays 19.90; historical order unchanged",
      pageErrors: 0,
      productionWrites: 0,
    }),
  );
} finally {
  await Promise.allSettled(contexts.map((c) => c.close()));
  await browser.close();
  await platform.close();
}
