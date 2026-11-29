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
  let categoryId;
  await platform.query(async () => {
    await platform.db.exec("reset role");
    for (const [id, name, price] of [
      ["bc-1", "Produto A", 10],
      ["bc-3", "Produto B", 15],
    ])
      await platform.db.query(
        "update public.catalog_products set details=details||$1::jsonb where id=$2",
        [
          JSON.stringify({
            name,
            price,
            optionGroups: [],
            optionGroupsMode: "product",
            referenceStep: false,
            orderMode: "simple",
            variants: [],
            simples: true,
            configuravel: false,
          }),
          id,
        ],
      );
    const base = (
      await platform.db.query(
        "select details from public.catalog_products where id='bt-1'",
      )
    ).rows[0].details;
    const g = {
      id: crypto.randomUUID(),
      title: "Tamanho",
      min: 1,
      max: 1,
      options: [
        ["Mini (800g)", 1990],
        ["Pequeno (1,5kg)", 4000],
        ["Médio (3kg)", 6000],
      ].map(([label, extraCents]) => ({
        id: crypto.randomUUID(),
        label,
        extraCents,
      })),
    };
    await platform.db.query(
      "insert into public.catalog_products(id,details,published) values('naked-qa',$1::jsonb,true)",
      [
        JSON.stringify({
          ...base,
          name: "Nakedcake",
          price: 19.9,
          optionGroups: [g],
          optionGroupsMode: "product",
          referenceStep: false,
        }),
      ],
    );
    assert.equal(
      (
        await platform.db.query(
          fs.readFileSync("scripts/sql/repair-nakedcake-pricing.sql", "utf8"),
        )
      ).rows.length,
      1,
    );
    categoryId = (
      await platform.db.query(
        "select id from public.catalog_categories where option_groups='[]'::jsonb limit 1",
      )
    ).rows[0].id;
  });
  const p = await newPage(393, 844);
  await p.goto(origin);
  assert.equal(await p.getByRole("searchbox").count(), 0);
  assert.equal(
    await p
      .locator(".category-rail")
      .evaluate((el) => getComputedStyle(el).scrollbarWidth),
    "none",
  );
  await shot(p, "day-home");
  await p.locator('[data-card-id="naked-qa"]').click();
  assert.equal(
    await role(p, /Mini \(800g\)/).getAttribute("aria-pressed"),
    "true",
  );
  await p.locator(".detail-price").getByText(/19,90/).waitFor();
  await role(p, /Pequeno \(1,5kg\)/).click();
  await p.locator(".detail-price").getByText(/40,00/).waitFor();
  const gaps = await p.evaluate(() => {
    const card = document.querySelector(".purchase-option-group"),
      title = card.querySelector("h2"),
      rows = [...card.querySelectorAll(".ui-choice")],
      advance = card.querySelector(".step-content>.ui-primary");
    const box = (el) => el.getBoundingClientRect(),
      border = parseFloat(getComputedStyle(card).borderTopWidth);
    return {
      paddingTop: box(title).top - box(card).top - border,
      paddingLeft: box(title).left - box(card).left - border,
      titleToOptions: box(rows[0]).top - box(title).bottom,
      between: box(rows[1]).top - box(rows[0]).bottom,
      toAdvance: box(advance).top - box(rows.at(-1)).bottom,
    };
  });
  assert.deepEqual(gaps, {
    paddingTop: 8,
    paddingLeft: 8,
    titleToOptions: 8,
    between: 4,
    toAdvance: 8,
  });
  for (const text of await p
    .locator(".ui-choice>span:last-child")
    .allTextContents())
    assert.ok(!text.trim().startsWith("+"));
  await shot(p, "day-topicos");
  await role(p, "Avançar").click();
  await role(p, "Confirmar").click();
  await openBag(p);
  await role(p, "Remover Nakedcake").click();
  await p
    .getByRole("heading", { name: "O carrinho está vazio.", exact: true })
    .waitFor();
  await p.goto(origin);
  for (const id of ["bc-1", "bc-3"]) {
    const card = p
      .locator(".product-card")
      .filter({ has: p.locator('[data-card-id="' + id + '"]') });
    await card.getByRole("button", { name: /^Adicionar ao carrinho/ }).click();
  }
  await openBag(p);
  const a = p.locator(".checkout-items>li").filter({
    has: p.getByRole("heading", { name: "Produto A", exact: true }),
  });
  const b = p.locator(".checkout-items>li").filter({
    has: p.getByRole("heading", { name: "Produto B", exact: true }),
  });
  await role(p, "Aumentar Produto A").click();
  await a.locator(".checkout-line-total").getByText(/20,00/).waitFor();
  await b.getByRole("checkbox").uncheck();
  await p.locator(".bag-total-bar").getByText(/20,00/).waitFor();
  assert.equal(
    await p
      .getByLabel("Selecionar todos", { exact: false })
      .evaluate((el) => el.indeterminate),
    true,
  );
  await p.reload();
  await a.locator(".checkout-line-total").waitFor();
  assert.equal(await b.getByRole("checkbox").isChecked(), false);
  // Editing an unchecked row retains that state even when its cart identity changes.
  await role(p, "Editar Produto B").click();
  await role(p, "Aumentar quantidade").click();
  await role(p, "Atualizar no carrinho").click();
  await p.getByText("Atualizado no seu carrinho", { exact: true }).waitFor();
  await b.locator(".checkout-line-total").getByText(/30,00/).waitFor();
  assert.equal(await b.getByRole("checkbox").isChecked(), false);
  await p.getByLabel("Selecionar todos", { exact: false }).check();
  await p.locator(".bag-total-bar").getByText(/50,00/).waitFor();
  await p.getByLabel("Selecionar todos", { exact: false }).uncheck();
  assert.equal(await role(p, "Finalizar compra").isDisabled(), true);
  await a.getByRole("checkbox").check();
  await p.locator(".bag-total-bar").getByText(/20,00/).waitFor();
  const frames = [];
  for (const width of [320, 393, 768, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    const metric = await a.evaluate((row) => {
      const box = (sel) => row.querySelector(sel).getBoundingClientRect(),
        photo = box(".checkout-thumb"),
        title = box("h3"),
        tools = box(".checkout-line-tools"),
        quantity = box(".quantity-control"),
        footer = document.querySelector(".bag-total-bar");
      return {
        photoTop: photo.top - row.getBoundingClientRect().top,
        controlsInside:
          tools.right <= row.getBoundingClientRect().right + 1 &&
          quantity.right <= row.getBoundingClientRect().right + 1,
        titleDelta: title.top - photo.top,
        toolsDelta: tools.top - photo.top,
        bottomDelta: quantity.bottom - photo.bottom,
        footerPosition: getComputedStyle(footer).position,
        footerBottom: footer.getBoundingClientRect().bottom,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    assert.equal(metric.controlsInside, true);
    assert.equal(metric.photoTop, 8);
    assert.equal(metric.titleDelta, 0);
    assert.equal(metric.toolsDelta, 0);
    assert.equal(metric.bottomDelta, 0);
    assert.equal(metric.footerPosition, "fixed");
    assert.equal(metric.footerBottom, 844);
    assert.equal(metric.overflow, false);
    frames.push({ width, ...metric });
  }
  await p.setViewportSize({ width: 393, height: 844 });
  await shot(p, "day-sacola-parcial");
  await role(p, "Finalizar compra").click();
  assert.equal(await p.locator(".checkout-items>li").count(), 1);
  await a.locator(".checkout-line-total").getByText(/20,00/).waitFor();
  for (const width of [320, 393, 768, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    const bounds = await p
      .locator(".checkout-schedule-fields")
      .evaluate((group) => {
        const boxes = [...group.querySelectorAll("input")].map((el) =>
            el.getBoundingClientRect(),
          ),
          container = group.getBoundingClientRect();
        return {
          inside: boxes.every(
            (b) => b.left >= container.left && b.right <= container.right + 1,
          ),
          overlap:
            boxes[0].left < boxes[1].right &&
            boxes[0].right > boxes[1].left &&
            boxes[0].top < boxes[1].bottom &&
            boxes[0].bottom > boxes[1].top,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
    assert.deepEqual(bounds, { inside: true, overlap: false, overflow: false });
  }
  await p.setViewportSize({ width: 393, height: 844 });
  await p.getByLabel("Nome", { exact: true }).fill("Seleção Fixture");
  await p.getByLabel("WhatsApp", { exact: true }).fill("+351000000555");
  await shot(p, "day-finalizar-parcial");
  loseNextCheckout = true;
  await role(p, "Finalizar pedido").click();
  await role(p, "Recuperar referência").waitFor();
  await p.reload();
  await role(p, "Recuperar referência").click();
  await receipt(p);
  await platform.query(async () => {
    await platform.db.exec("reset role");
    const items = (
      await platform.db.query(
        "select product_id,quantity,unit_cents from public.order_items",
      )
    ).rows;
    assert.equal(items.length, 1);
    assert.equal(items[0].product_id, "bc-1");
    assert.equal(items[0].quantity, 2);
    assert.equal(items[0].unit_cents, 1000);
    assert.equal(
      (await platform.db.query("select count(*)::int n from public.orders"))
        .rows[0].n,
      1,
    );
  });
  await p.goto(origin + "/#home");
  await p.getByRole("button", { name: /^Ver carrinho,/ }).waitFor();
  await openBag(p);
  await b.getByRole("checkbox").waitFor();
  assert.equal(await p.locator(".checkout-items>li").count(), 1);
  assert.equal(await b.getByRole("checkbox").isChecked(), false);
  await b.locator(".checkout-line-total").getByText(/30,00/).waitFor();
  const admin = await newPage();
  await admin.goto(origin + "/admin");
  await enter(admin, "equipa@example.test");
  await admin.locator('.product-card[data-variant="live"]').first().waitFor();
  await admin.goto(origin + "/#category-editor/" + categoryId);
  await role(admin, "Adicionar grupo").click();
  assert.equal(
    await admin.getByLabel("Preço do grupo 1", { exact: true }).inputValue(),
    "base",
  );
  await role(admin, "Adicionar grupo").click();
  assert.equal(
    await admin.getByLabel("Preço do grupo 2", { exact: true }).inputValue(),
    "extra",
  );
  assert.deepEqual(pageErrors, []);
  console.log(
    JSON.stringify({
      status: "PASS basket 29/11",
      gaps,
      frames,
      selection:
        "all/partial/none persists through reload and editing; only selected lines sent",
      lineTotal: "unit * quantity on bag and checkout",
      recovery:
        "lost response recovered one order; unselected product remains after purchase",
      naked: "19.90 to 40 without adding base",
      newGroups: "first base; next extra",
      pageErrors: 0,
      actualProductionWrites: 0,
    }),
  );
} finally {
  await Promise.allSettled(contexts.map((c) => c.close()));
  await browser.close();
  await platform.close();
}
