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
  const visitor = await newPage();
  await visitor.goto(origin + "/#welcome");
  await role(visitor, "Vitrine de produtos").waitFor();
  await shot(visitor, "pd-01-home");
  await role(visitor, "Acessar sua conta").click();
  await visitor.getByLabel("E-mail", { exact: true }).waitFor();
  await shot(visitor, "pd-02-login");
  await role(visitor, "Esqueceu sua senha?").click();
  await visitor
    .getByLabel("E-mail", { exact: true })
    .fill("comprador@example.test");
  await role(visitor, "Enviar código").click();
  await visitor.getByLabel("Código do e-mail").fill("111111");
  await role(visitor, "Validar código").click();
  await visitor
    .getByRole("alert")
    .filter({ hasText: /expirou|inválido/i })
    .waitFor();
  await visitor.getByLabel("Código do e-mail").fill("731420");
  await role(visitor, "Validar código").click();
  await visitor.getByLabel("Nova senha").waitFor();
  await shot(visitor, "pd-02-otp-recuperacao");
  await visitor.getByLabel("Nova senha").fill("PresenteDoceTeste2026");
  await visitor.getByLabel("Confirmar senha").fill("PresenteDoceTeste2026");
  await role(visitor, "Guardar senha").click();
  await visitor.getByText("Senha redefinida.", { exact: false }).waitFor();
  await role(visitor, "Fechar").click();
  await role(visitor, "Vitrine de produtos").click();
  await visitor.locator(".product-card").first().waitFor();
  await shot(visitor, "pd-03-vitrine");
  const first = visitor
    .locator('button[aria-label^="Adicionar ao carrinho"]')
    .first();
  await first.focus();
  await visitor.keyboard.press("Enter");
  await visitor
    .getByRole("status")
    .filter({ hasText: "Item adicionado à sacola" })
    .waitFor();
  await shot(visitor, "pd-03-sacola-feedback");
  await openBag(visitor);
  await shot(visitor, "pd-05-sacola");
  await fill(visitor, "Convidada Fixture", "+351000000111");
  await role(visitor, "Finalizar pedido").click();
  await shot(visitor, "pd-05-gaveta");
  loseNextCheckout = true;
  await role(visitor, "Continuar como convidado").click();
  await visitor
    .getByRole("alert")
    .filter({ hasText: /interrompida/ })
    .waitFor();
  assert.equal(
    await visitor.getByLabel("Nome", { exact: true }).inputValue(),
    "Convidada Fixture",
  );
  await visitor.reload();
  await role(visitor, "Recuperar referência").click();
  const guest = await receipt(visitor);
  const rows = await platform.query(async () => {
    await platform.db.exec("reset role");
    return (
      await platform.db.query("select reference::text from public.orders")
    ).rows;
  });
  assert.deepEqual(rows, [{ reference: guest }]);
  await shot(visitor, "pd-05-pedido-convidado");
  await visitor.reload();
  assert.equal(await receipt(visitor), guest);
  console.log(
    "PD-2811-04: recolha convidada registada uma vez após perda de resposta simulada, referência preservada após reload e WhatsApp interceptado.",
  );

  const buyer = await newPage(393, 620);
  await buyer.goto(origin + "/#home");
  const detail = buyer
    .locator(".product-card")
    .filter({ hasText: /Bolo temático/i })
    .first()
    .locator("[data-card-id]");
  await detail.waitFor();
  await detail.focus();
  await buyer.keyboard.press("Enter");
  await buyer.locator(".detail-sticky").waitFor();
  const before = await buyer.locator(".detail-sticky").boundingBox();
  await buyer.mouse.move(195, 390);
  await buyer.mouse.wheel(0, 340);
  await buyer.waitForTimeout(180);
  const after = await buyer.locator(".detail-sticky").boundingBox();
  assert.ok(
    await buyer
      .locator(".detail-content")
      .evaluate((pane) => pane.scrollTop > 0),
  );
  assert.ok(after.y <= before.y + 2 && after.y >= -2);
  await buyer
    .locator(".detail-content")
    .evaluate((pane) => (pane.scrollTop = 0));
  await shot(buyer, "pd-04-detalhe");
  await role(buyer, "Voltar").click();
  await detail.waitFor();
  await buyer.waitForTimeout(100);
  assert.equal(
    await detail.evaluate((element) => element === document.activeElement),
    true,
  );
  const card = (page, id) => page.locator('[data-card-id="' + id + '"]');
  await card(buyer, "sl-1").click();
  await buyer.getByText("1 de 2", { exact: true }).waitFor();
  await role(buyer, /20 unidades/).click();
  await role(buyer, "Avançar").click();
  await buyer.getByText("2 de 2", { exact: true }).waitFor();
  await role(buyer, "Avançar").click();
  await buyer.getByText("Basta conferir e confirmar!").waitFor();
  await role(buyer, "Voltar").click();
  await card(buyer, "bc-4").click();
  await buyer.getByText("1 de 1", { exact: true }).waitFor();
  await role(buyer, /Mini \(800g\)/).click();
  await role(buyer, "Avançar").click();
  await role(buyer, "Confirmar").click();
  await buyer
    .getByRole("button", { name: "Personalizar Cenoura com brigadeiro" })
    .click();
  await role(buyer, /Pequeno \(1,5kg\)/).click();
  await role(buyer, "Avançar").click();
  await role(buyer, "Confirmar").click();
  await openBag(buyer);
  await buyer
    .locator(".checkout-summary .checkout-total")
    .getByText(/64,80/)
    .waitFor();
  await buyer.getByText("A combinar", { exact: true }).waitFor();
  await shot(buyer, "pd-05-sacola-6480");
  await role(buyer, "Voltar ao catálogo").click();

  await card(buyer, "bt-1").click();
  await buyer.getByText("1 de 4", { exact: true }).waitFor();
  assert.equal(await role(buyer, "Avançar").isDisabled(), true);
  await role(buyer, /Mini \(800g\)/).click();
  await role(buyer, "Avançar para a próxima etapa").click();
  await role(buyer, /Chocolate/).click();
  await role(buyer, "Avançar").click();
  await buyer.getByText("3 de 4", { exact: true }).waitFor();
  await role(buyer, /Brigadeiro/).click();
  await role(buyer, /Morango/).click();
  await role(buyer, /Brigadeiro/).click();
  assert.equal(
    await role(buyer, /Morango/).getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await role(buyer, "Avançar").isEnabled(), true);
  await role(buyer, "Etapa anterior").click();
  await buyer.getByText("2 de 4", { exact: true }).waitFor();
  await role(buyer, "Avançar").click();
  await shot(buyer, "pd-04-topicos");
  await role(buyer, "Avançar").click();
  await buyer.getByText("4 de 4", { exact: true }).waitFor();
  assert.equal(await buyer.locator("input[type=file]").count(), 2);
  await buyer
    .getByLabel("Adicionar foto 1")
    .setInputFiles({
      name: "invalido.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("fixture"),
    });
  await buyer
    .getByRole("alert")
    .filter({ hasText: /JPEG, PNG/ })
    .waitFor();
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jHHcAAAAASUVORK5CYII=",
    "base64",
  );
  await buyer
    .getByLabel("Adicionar foto 1")
    .setInputFiles({ name: "teste.png", mimeType: "image/png", buffer: png });
  await role(buyer, "Remover foto 1").waitFor();
  await buyer
    .getByLabel("Adicionar foto 2")
    .setInputFiles({ name: "teste2.png", mimeType: "image/png", buffer: png });
  await role(buyer, "Remover foto 2").waitFor();
  await shot(buyer, "pd-04-referencias");
  await role(buyer, "Remover foto 2").click();
  await buyer
    .getByLabel("Texto de referência (opcional)")
    .fill("Decoração fictícia cor lavanda");
  await role(buyer, "Avançar").click();
  await role(buyer, "Editar").click();
  await buyer.getByText("1 de 4", { exact: true }).waitFor();
  for (let i = 0; i < 4; i++) await role(buyer, "Avançar").click();
  await role(buyer, "Confirmar").click();
  console.log(
    "PD-2811-02/03: 64,80 €, fluxos 0/1/2/4, mínimo 1 e máximo 2, referência inválida, dois slots e remoção.",
  );
  await openBag(buyer);
  await fill(buyer, "Compradora Fixture", "+351000000222");
  await buyer.getByRole("combobox", { name: "Como quer receber?" }).click();
  await buyer.getByRole("option", { name: "Entrega a combinar" }).click();
  await buyer.getByLabel("Rua ou avenida").fill("Rua dos Testes");
  await buyer.getByLabel("Número, andar ou porta").fill("42");
  await buyer.getByLabel("Código postal").fill("0000-000");
  await buyer.getByLabel("Localidade").fill("Lisboa fictícia");
  await role(buyer, "Finalizar pedido").click();
  await role(buyer, "Criar conta").click();
  await buyer
    .getByLabel("E-mail", { exact: true })
    .fill("rodada." + Date.now() + "@example.test");
  await buyer.getByLabel("Palavra-passe").fill("PresenteDoceTeste2026");
  await role(buyer, "Confirmar e finalizar").click();
  await buyer.getByLabel("Código do e-mail").fill("412638");
  await shot(buyer, "pd-05-codigo-conta");
  await role(buyer, "Validar código e finalizar").click();
  const member = await receipt(buyer);
  await shot(buyer, "pd-05-pedido-conta");
  assert.notEqual(member, guest);
  console.log(
    "PD-2811-05: conta fictícia confirmada por código; recuperação rejeita código inválido e redefine senha.",
  );

  const team = await newPage();
  await team.goto(origin + "/admin");
  await enter(team, "equipa@example.test");
  await team.locator('.product-card[data-variant="live"]').first().waitFor();
  await shot(team, "pd-03-vitrine-live");
  const teamDetail = team
    .locator('.product-card[data-variant="live"] [data-card-id]')
    .first();
  await teamDetail.click();
  await team.locator(".detail-sticky").waitFor();
  await shot(team, "pd-04-detalhe-live");
  await team.goto(origin + "/#orders");
  await team.getByLabel("Referência", { exact: true }).waitFor();
  for (const ref of [guest, member]) {
    await team.getByLabel("Referência", { exact: true }).fill(ref);
    await role(team, new RegExp("#" + ref + " ·")).click();
    await team.getByRole("heading", { name: "Pedido #" + ref }).waitFor();
  }
  await team
    .getByText("Referência · Decoração fictícia cor lavanda", { exact: true })
    .waitFor();
  await role(team, "Abrir foto 1").click();
  await team.getByAltText("Foto de referência 1").waitFor();
  assert.ok(
    await team
      .getByAltText("Foto de referência 1")
      .evaluate((im) => im.decode().then(() => im.naturalWidth > 0)),
  );
  const urls = await team
    .getByAltText("Foto de referência 1")
    .getAttribute("src");
  assert.ok(urls.includes("/object/sign/order-references/"));
  await shot(team, "pd-06-fila");
  await team.goto(origin + "/#finance");
  await team.locator(".store-masthead").waitFor();
  const desktop = await newPage(1366, 900, "no-preference");
  await desktop.goto(origin + "/#home");
  await desktop.locator(".product-card").first().waitFor();
  await shot(desktop, "pd-desktop-vitrine");
  await desktop.evaluate(() => {
    const transition = document.startViewTransition.bind(document);
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: function (update) {
        window.__pdTransitions = (window.__pdTransitions || 0) + 1;
        return transition(update);
      },
    });
  });
  await desktop.locator(".product-card [data-card-id]").first().click();
  await desktop.locator(".detail-sticky").waitFor();
  assert.equal(await desktop.evaluate(() => window.__pdTransitions), 1);
  await buyer.goto(origin + "/#home");
  await role(buyer, "Abrir menu").click();
  await role(buyer, "Sair da conta").click();
  await buyer
    .getByRole("status")
    .filter({ hasText: "Sessão encerrada." })
    .waitFor();
  assert.equal(
    await buyer.evaluate(() =>
      localStorage.getItem("presente-doce:catalog-session:v1"),
    ),
    null,
  );
  console.log(
    "PD-2811-01/02/03/06: rota financeira direta filtrada; menu, card, scroll, foco, fila e capturas exercitados.",
  );
} finally {
  await Promise.allSettled(contexts.map((context) => context.close()));
  await browser.close();
  await platform.close();
}
