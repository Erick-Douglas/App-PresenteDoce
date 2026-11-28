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
  const url = new URL(page.url()),
    message = url.searchParams.get("text") || "";
  assert.match(url.pathname, /^\/[0-9]+$/);
  const reference = message.match(/#(\d+)/)?.[1];
  assert.ok(reference, "Mensagem deve conter a referência canónica");
  return reference;
}
try {
  const visitor = await newPage();
  await visitor.goto(origin);
  await visitor.locator(".catalog-grid").first().waitFor();
  assert.equal(await role(visitor, "Vitrine de produtos").count(), 0);
  await role(visitor, "Entrar na conta").click();
  await role(visitor, "Esqueceu sua senha?").click();
  await visitor
    .getByLabel("E-mail", { exact: true })
    .fill("comprador@example.test");
  await role(visitor, "Enviar código").click();
  await visitor.getByLabel("Código do e-mail").fill("000000");
  await role(visitor, "Validar código").click();
  await visitor.getByRole("alert").waitFor();
  await visitor.getByLabel("Código do e-mail").fill("731420");
  await role(visitor, "Validar código").click();
  await visitor.getByLabel("Nova senha").fill("PresenteDoceTeste2026");
  await visitor.getByLabel("Confirmar senha").fill("PresenteDoceTeste2026");
  await role(visitor, "Guardar senha").click();
  await role(visitor, "Fechar").click();
  await visitor
    .locator('button[aria-label^="Adicionar ao carrinho"]')
    .first()
    .click();
  await openBag(visitor);
  await fill(visitor, "Convidada Fixture", "+351000000111");
  loseNextCheckout = true;
  await role(visitor, "Finalizar pedido").click();
  await visitor
    .getByRole("alert")
    .filter({ hasText: /interrompida/ })
    .waitFor();
  assert.equal(await visitor.getByRole("dialog").count(), 0);
  await visitor.reload();
  await role(visitor, "Recuperar referência").click();
  const guest = await receipt(visitor);
  await visitor.goto(origin + "/#cart");
  await role(visitor, "Finalizar pedido").waitFor();
  assert.equal(await role(visitor, "Copiar mensagem").count(), 0);
  assert.equal(await role(visitor, "Fazer outra encomenda").count(), 0);
  assert.equal(
    await visitor
      .getByRole("link", { name: "Abrir mensagem no WhatsApp" })
      .count(),
    0,
  );
  await role(visitor, "Finalizar pedido").click();
  assert.equal(await receipt(visitor), guest);
  const count = async () =>
    platform.query(async () => {
      await platform.db.exec("reset role");
      return (
        await platform.db.query("select count(*)::int n from public.orders")
      ).rows[0].n;
    });
  assert.equal(await count(), 1);
  console.log(
    "PASS: convidado direto, falha/retomada, recibo persistido antes do redirecionamento e retorno sem duplicação.",
  );

  const buyer = await newPage();
  await buyer.goto(origin);
  await role(buyer, "Entrar na conta").click();
  await enter(buyer, "comprador@example.test");
  await buyer.getByLabel("Conta autenticada", { exact: true }).waitFor();
  assert.equal(await buyer.locator(".management-bottom").count(), 0);
  for (const label of [/Mini \(800g\)/, /Pequeno \(1,5kg\)/]) {
    const card = buyer
      .locator(".product-card")
      .filter({ has: buyer.locator('[data-card-id="bc-4"]') });
    await card.getByRole("button", { name: /^Personalizar / }).click();
    await role(buyer, label).click();
    await role(buyer, "Avançar").click();
    await role(buyer, "Confirmar").click();
    await buyer.locator(".catalog-grid").first().waitFor();
  }
  await openBag(buyer);
  assert.equal(await buyer.locator(".checkout-items>li").count(), 2);
  await buyer.locator(".bag-total-bar").getByText(/64,80/).waitFor();
  await shot(buyer, "direct-sacola-6480");
  await fill(buyer, "Compradora Fixture", "+351000000222");
  await buyer.getByRole("radio", { name: "Entrega", exact: true }).check();
  await buyer.getByLabel("Rua ou avenida").fill("Rua dos Testes");
  await buyer.getByLabel("Número, andar ou porta").fill("42");
  await buyer.getByLabel("Código postal").fill("0000-000");
  await buyer.getByLabel("Localidade").fill("Lisboa fictícia");
  await role(buyer, "Finalizar pedido").click();
  const member = await receipt(buyer);
  assert.notEqual(member, guest);
  console.log(
    "PASS: duas configurações do mesmo produto, 64,80 €, entrega e identidade verificada sem etapa de conta.",
  );

  const custom = await newPage(393, 620);
  await custom.goto(origin);
  await custom.locator('[data-card-id="bt-1"]').click();
  await custom.locator(".purchase-option-group").waitFor();
  await custom.evaluate(() => window.scrollTo(0, 200));
  assert.ok(
    await custom
      .locator(".page-toolbar")
      .evaluate((el) => el.getBoundingClientRect().top < 0),
  );
  assert.equal(await custom.locator("textarea").count(), 0);
  assert.equal(await role(custom, "Avançar").isDisabled(), true);
  await role(custom, /Mini \(800g\)/).click();
  await role(custom, "Avançar").click();
  await role(custom, /Chocolate/).click();
  await role(custom, "Avançar").click();
  await role(custom, /Brigadeiro/).click();
  await role(custom, /Morango/).click();
  assert.equal(await role(custom, /Doce de leite/).isDisabled(), true);
  await role(custom, /Brigadeiro/).click();
  assert.equal(await role(custom, /Doce de leite/).isEnabled(), true);
  await role(custom, "Avançar").click();
  await custom.getByLabel("Adicionar foto 1").setInputFiles({
    name: "invalido.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("fixture"),
  });
  await custom
    .getByRole("alert")
    .filter({ hasText: /JPEG, PNG/ })
    .waitFor();
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jHHcAAAAASUVORK5CYII=",
    "base64",
  );
  await custom
    .getByLabel("Adicionar foto 1")
    .setInputFiles({ name: "teste.png", mimeType: "image/png", buffer: png });
  await role(custom, "Remover foto 1").waitFor();
  assert.ok(
    await custom
      .getByAltText("Foto de referência 1")
      .evaluate((im) => im.decode().then(() => im.naturalWidth > 0)),
  );
  const oldPreview = await custom
    .getByAltText("Foto de referência 1")
    .getAttribute("src");
  const replacement = await custom.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 80;
    canvas.height = 60;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#9b6fa8";
    ctx.fillRect(0, 0, 80, 60);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await custom
    .getByLabel("Substituir foto 1")
    .setInputFiles({
      name: "nova-referencia.png",
      mimeType: "image/png",
      buffer: Buffer.from(replacement, "base64"),
    });
  await custom.waitForFunction(
    (before) =>
      document
        .querySelector(".reference-photo-picker img")
        ?.getAttribute("src") !== before,
    oldPreview,
  );
  await shot(custom, "ref-miniatura");
  await custom
    .getByLabel("Adicionar foto 2")
    .setInputFiles({ name: "teste2.png", mimeType: "image/png", buffer: png });
  await role(custom, "Remover foto 2").waitFor();
  await role(custom, "Remover foto 2").click();
  await custom
    .getByLabel(/Detalhes da referência/)
    .fill("Tema jardim, cor lilás. Nome: Maria.");
  await role(custom, "Avançar").click();
  await custom
    .getByRole("heading", { name: "Basta conferir e confirmar!" })
    .waitFor();
  await role(custom, "Etapa anterior").click();
  await role(custom, "Remover foto 1").waitFor();
  await role(custom, "Avançar").click();
  const summary = custom.locator(".choices-summary");
  await summary
    .getByText("Tema jardim, cor lilás. Nome: Maria.", { exact: true })
    .waitFor();
  await summary.getByText("1 foto anexada", { exact: true }).waitFor();
  assert.ok(
    await summary
      .getByAltText("Foto de referência 1")
      .evaluate((im) => im.decode().then(() => im.naturalWidth > 0)),
  );
  await shot(custom, "ref-confirmacao");
  await role(custom, "Confirmar").evaluate((button) => {
    button.click();
    button.click();
  });
  await custom
    .getByText("Adicionado ao seu carrinho", { exact: true })
    .waitFor();
  assert.equal(
    await custom.locator(".detail-cart-confirmation svg").count(),
    1,
  );
  assert.ok(custom.url().includes("product-details"));
  await shot(custom, "ref-adicionado");
  await custom.locator(".catalog-grid").first().waitFor();
  await openBag(custom);
  await custom
    .locator(".checkout-items")
    .getByText("Tema jardim, cor lilás. Nome: Maria.", { exact: true })
    .waitFor();
  assert.ok(
    await custom
      .locator(".checkout-items")
      .getByAltText("Foto de referência 1")
      .evaluate((im) => im.decode().then(() => im.naturalWidth > 0)),
  );
  // Reload retains private local thumbnails and text without public Storage access.
  await custom.reload();
  await custom
    .locator(".checkout-items")
    .getByText("Tema jardim, cor lilás. Nome: Maria.", { exact: true })
    .waitFor();
  assert.ok(
    await custom
      .locator(".checkout-items")
      .getByAltText("Foto de referência 1")
      .evaluate((im) => im.decode().then(() => im.naturalWidth > 0)),
  );
  assert.equal(await custom.locator(".checkout-items>li").count(), 1);
  await role(custom, "Editar Bolo Temático Personalizado").click();
  for (let step = 0; step < 3; step++) await role(custom, "Avançar").click();
  assert.equal(
    await custom.getByLabel(/Detalhes da referência/).inputValue(),
    "Tema jardim, cor lilás. Nome: Maria.",
  );
  assert.ok(
    await custom
      .getByAltText("Foto de referência 1")
      .evaluate((im) => im.decode().then(() => im.naturalWidth > 0)),
  );
  await role(custom, "Avançar").click();
  await role(custom, "Confirmar").click();
  await custom
    .getByText("Atualizado no seu carrinho", { exact: true })
    .waitFor();
  await custom
    .getByRole("heading", { name: "Carrinho", exact: true })
    .waitFor();
  assert.equal(await custom.locator(".checkout-items>li").count(), 1);
  await fill(custom, "Personalização Fixture", "+351000000333");
  await role(custom, "Finalizar pedido").click();
  const personalized = await receipt(custom);
  const whatsAppText = new URL(custom.url()).searchParams.get("text");
  assert.ok(
    whatsAppText.includes(
      "Detalhes da referência: Tema jardim, cor lilás. Nome: Maria.",
    ),
  );
  assert.ok(whatsAppText.includes("Referências: 1 foto anexada ao pedido"));
  for (const section of [
    "Produtos",
    "Entrega ou recolha",
    "Cliente",
    "Valores",
  ])
    assert.ok(whatsAppText.includes("\n\n*" + section + "*\n"));
  assert.ok(!whatsAppText.includes("order-references/"));
  assert.ok(!whatsAppText.includes("data:image"));
  const team = await newPage();
  await team.goto(origin + "/admin");
  await enter(team, "equipa@example.test");
  await team.locator('.product-card[data-variant="live"]').first().waitFor();
  await team.goto(origin + "/#orders");
  for (const reference of [guest, member, personalized]) {
    await team.getByLabel("Referência", { exact: true }).fill(reference);
    await role(team, new RegExp("#" + reference + " ·")).click();
    await team.getByRole("heading", { name: "Pedido #" + reference }).waitFor();
  }
  await team
    .getByText("Referência · Tema jardim, cor lilás. Nome: Maria.", {
      exact: true,
    })
    .waitFor();
  await role(team, "Abrir foto 1").click();
  assert.ok(
    await team
      .getByAltText("Foto de referência 1")
      .evaluate((im) => im.decode().then(() => im.naturalWidth > 0)),
  );
  await shot(team, "direct-fila");
  assert.equal(await count(), 3);
  assert.deepEqual(pageErrors, []);
  console.log(
    "PASS: mínimo/máximo, multisseleção, fotos privadas, confirmação, pedido direto e fila autorizada. Auth/Storage simulados; WhatsApp interceptado.",
  );
} finally {
  await Promise.allSettled(contexts.map((c) => c.close()));
  await browser.close();
  await platform.close();
}
