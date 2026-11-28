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
  page.on("pageerror", (error) => console.error("PAGE ERROR", error.message));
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
  const metrics = [];
  for (const width of [320, 393, 768, 1440]) {
    const page = await newPage(width, 844);
    await page.goto(origin + "/#home");
    await page.locator(".catalog-category").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const result = await page.evaluate(() => {
      const section = document.querySelector(".catalog-category"),
        heading = section.querySelector("h2"),
        grid = section.querySelector(".catalog-grid"),
        next = section.nextElementSibling;
      return {
        headingGap:
          grid.getBoundingClientRect().top -
          heading.getBoundingClientRect().bottom,
        nextGap: next
          ? next.querySelector("h2").getBoundingClientRect().top -
            grid.getBoundingClientRect().bottom
          : 16,
        columnGap: getComputedStyle(grid).columnGap,
        rowGap: getComputedStyle(grid).rowGap,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    assert.equal(result.headingGap, 16);
    assert.equal(result.nextGap, 16);
    assert.equal(result.columnGap, "8px");
    assert.equal(result.rowGap, "8px");
    assert.equal(result.overflow, false);
    metrics.push({ width, ...result });
    assert.equal(await page.locator(".masthead-bag").count(), 0);
    await page.locator('[aria-label^="Adicionar ao carrinho"]').first().click();
    const bag = page.getByRole("button", { name: /^Ver carrinho,/ });
    await bag.waitFor();
    const box = await bag.boundingBox();
    assert.equal(box.width, 196);
    assert.equal(box.height, 56);
    assert.ok(width - box.x - box.width <= 18);
    await bag.click();
    await page
      .getByRole("heading", { name: "Carrinho", exact: true })
      .waitFor();
    await role(page, "Abrir menu").click();
    await role(page, "Fechar menu").click();
    await role(page, "Voltar ao catálogo").click();
    await role(page, "Entrar na conta").click();
    await page.getByRole("dialog", { name: "Login", exact: true }).waitFor();
    assert.equal(await role(page, "Continuar com Google").isDisabled(), true);
    assert.equal(await role(page, "Continuar com Apple").isDisabled(), true);
    if (width === 393) await shot(page, "round2-login");
    await role(page, "Fechar").click();
  }
  const customer = await newPage();
  await customer.goto(origin + "/#home");
  await role(customer, "Entrar na conta").click();
  await role(customer, "Criar conta").click();
  await customer
    .getByRole("dialog", { name: "Criar conta", exact: true })
    .waitFor();
  await customer.getByLabel("Nome", { exact: true }).fill("Cliente Fictícia");
  await customer.getByLabel("WhatsApp", { exact: true }).fill("+351000000333");
  await customer
    .getByLabel("E-mail", { exact: true })
    .fill("nova-ui@example.test");
  await customer.getByLabel("Data de nascimento (opcional)").fill("1990-04-10");
  await customer
    .getByLabel("Palavra-passe", { exact: true })
    .fill("PresenteDoceTeste2026");
  await customer.getByLabel("Rua", { exact: true }).fill("Rua Fictícia");
  await customer.getByLabel("Número", { exact: true }).fill("42");
  await customer.getByLabel("Código postal", { exact: true }).fill("0000-000");
  await customer.getByLabel("Localidade", { exact: true }).fill("Lisboa teste");
  await shot(customer, "round2-cadastro");
  await role(customer, "Criar conta").click();
  await customer.getByLabel("Código do e-mail").fill("000000");
  await role(customer, "Validar código").click();
  await customer.getByRole("alert").waitFor();
  await customer.getByLabel("Código do e-mail").fill("412638");
  await role(customer, "Validar código").click();
  await customer.getByLabel("Conta autenticada", { exact: true }).waitFor();
  assert.equal(await customer.locator(".management-bottom").count(), 0);
  assert.equal(await role(customer, "Conta autenticada").isDisabled(), true);
  assert.equal(await customer.getByRole("dialog").count(), 0);
  const profile = await customer.evaluate(async () => {
    const saved = JSON.parse(
      localStorage.getItem("presente-doce:catalog-session:v1"),
    );
    return await fetch("/auth/v1/user", {
      headers: { Authorization: "Bearer " + saved.token },
    }).then((r) => r.json());
  });
  assert.equal(profile.user_metadata.display_name, "Cliente Fictícia");
  assert.equal(profile.user_metadata.phone, "+351000000333");
  assert.equal(profile.user_metadata.delivery_address.street, "Rua Fictícia");
  assert.equal(profile.user_metadata.birth_date, undefined);
  assert.equal(
    await customer.evaluate(
      () =>
        JSON.parse(
          sessionStorage.getItem(
            "presente-doce:checkout:11111111-1111-4111-a111-111111111111",
          ),
        ).birthDate,
    ),
    "1990-04-10",
  );
  await customer.reload();
  await customer.getByLabel("Conta autenticada", { exact: true }).waitFor();
  const team = await newPage();
  await team.goto(origin + "/admin");
  await enter(team, "equipa@example.test");
  await team.locator('.product-card[data-variant="live"]').first().waitFor();
  await team.evaluate(() => document.fonts.ready);
  const live = await team.evaluate(() => {
    const h = document.querySelector(".catalog-category h2"),
      g = document.querySelector(".catalog-category .catalog-grid");
    const edit = document.querySelector(".catalog-edit-overlay");
    return {
      gap: g.getBoundingClientRect().top - h.getBoundingClientRect().bottom,
      font: getComputedStyle(document.querySelector("#home-greeting"))
        .fontFamily,
      size: getComputedStyle(document.querySelector("#home-greeting")).fontSize,
      editBackground: getComputedStyle(edit).backgroundColor,
      editBackdrop: getComputedStyle(edit).backdropFilter,
      editWidth: edit.querySelector("svg").getBoundingClientRect().width,
    };
  });
  assert.equal(live.gap, 16);
  assert.ok(live.font.includes("Great Vibes"));
  assert.equal(live.size, "48px");
  assert.equal(live.editBackground, "rgba(0, 0, 0, 0)");
  assert.equal(live.editWidth, 28);
  assert.equal(live.editBackdrop, "none");
  const links = team.getByRole("navigation", { name: "Atalhos de gestão" });
  assert.deepEqual(await links.locator("button").allTextContents(), [
    "Vitrine",
    "Agenda",
    "Financeiro",
    "Clientes",
  ]);
  assert.equal(
    await links
      .getByRole("button", { name: "Agenda e produção · próxima etapa" })
      .isDisabled(),
    true,
  );
  assert.equal(
    await links
      .getByRole("button", { name: "Vitrine" })
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(128, 0, 0)",
  );
  await shot(team, "round2-live");
  await role(team, /Editar produto/)
    .first()
    .click();
  await team.locator(".page-toolbar").waitFor();
  await team.getByLabel("Nome", { exact: true }).waitFor();
  await shot(team, "round2-editor");
  const detail = await newPage();
  await detail.goto(origin + "/#home");
  await detail.locator('[data-card-id="bt-1"]').click();
  await detail.locator(".detail-sticky").waitFor();
  const detailMetrics = await detail.evaluate(() => ({
    height: document.querySelector(".detail-sticky").getBoundingClientRect()
      .height,
    viewport: innerHeight,
    topics: document
      .querySelector(".purchase-option-group")
      .getBoundingClientRect().width,
    description: document
      .querySelector(".detail-description")
      .getBoundingClientRect().width,
  }));
  assert.equal(
    await detail
      .locator(".detail-card-media")
      .evaluate((el) => el.getBoundingClientRect().width),
    280,
  );
  assert.ok(detailMetrics.topics >= 328);
  assert.equal(detailMetrics.topics, detailMetrics.description);
  assert.equal(
    await detail
      .getByText(/Obrigatório.*escolha/)
      .evaluate((el) => el.classList.contains("sr-only")),
    true,
  );
  await shot(detail, "round2-detalhe");
  await platform.query(async () => {
    await platform.db.exec("reset role");
    await platform.db.exec(
      "update public.catalog_products set details=details-'optionGroups' where id='bt-1'",
    );
  });
  const legacy = await newPage();
  await legacy.goto(origin + "/#home");
  await legacy.locator('[data-card-id="bt-1"]').click();
  await legacy.locator(".mvp-steps").waitFor();
  await legacy.getByRole("button", { name: /Mini/ }).click();
  await role(legacy, "Avançar").click();
  await legacy.locator(".purchase-option-list button").first().click();
  await role(legacy, "Avançar").click();
  await legacy.locator(".purchase-option-list button").first().click();
  await role(legacy, "Avançar").click();
  await role(legacy, "Avançar").click();
  await role(legacy, "Confirmar").click();
  await legacy.getByRole("button", { name: /^Ver carrinho,/ }).waitFor();
  console.log(
    JSON.stringify({
      metrics,
      live,
      detailMetrics,
      registration:
        "confirmed identity; contact saved; birth date in checkout draft only, absent from Auth; ordinary buyer has no management",
      legacy: "uniform steps and add-to-bag passed",
    }),
  );
} finally {
  await Promise.allSettled(contexts.map((c) => c.close()));
  await browser.close();
  await platform.close();
}
