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
    if (url.origin === 'https://gpwcuuqsvnsqudghkylb.supabase.co' && url.pathname.startsWith('/storage/v1/object/public/catalog-images/') && route.request().resourceType() === 'image') return route.continue();
    if (process.env.PD_PUBLIC_PRODUCT_FIXTURE && url.origin === origin && url.pathname.startsWith('/storage/v1/object/public/catalog-images/') && route.request().resourceType() === 'image') return route.fulfill({response:await route.fetch({url:'https://gpwcuuqsvnsqudghkylb.supabase.co'+url.pathname})});
    if (url.origin !== origin) return route.abort();
    if (/^\/(auth|rest|functions|storage)\/v1\//.test(url.pathname)) {
      return handleProvider(route);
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

const results = [];
const baseline = process.env.PD_LAYOUT_BASELINE === '1';
try {
  const row = platform.productRows.find(p => p.id === 'bc-1');
  row.details.name = 'Empadão de Frango';
  row.details.description = ('Frango desfiado e massa artesanal. Uma descrição longa para verificar que todos os detalhes permanecem visíveis.\nSegunda linha preservada.\n').repeat(5) + 'FIM DA DESCRIÇÃO';
  const short = platform.productRows.find(p => p.id === 'bc-4');
  short.details.description = 'Doce artesanal.\nFeito com carinho.';
  if (process.env.PD_PUBLIC_PRODUCT_FIXTURE) {
    const live = JSON.parse(fs.readFileSync(process.env.PD_PUBLIC_PRODUCT_FIXTURE));
    for (const [item,actual] of [[row,live.empadao],[short,live.short]]) item.details = {...item.details,...actual.details,category:item.details.category};
  }
  for (const item of [row,short]) await platform.db.query('update public.catalog_products set details=$1::jsonb where id=$2',[JSON.stringify(item.details),item.id]);
  for (const [width,height] of [[320,844],[393,844],[430,932],[768,1024],[1440,900],[393,600]]) {
    const p = await newPage(width,height);
    for (const id of ['bc-1','bc-4']) {
      await p.goto(origin+'/#home');
      await p.locator('[data-card-id="'+id+'"]').click();
      await p.locator('.detail-description p').waitFor();
      assert.equal(await p.locator('.detail-description p').textContent(), id === 'bc-1' ? row.details.description : short.details.description);
      await p.evaluate(async () => { await document.fonts.ready; await Promise.allSettled(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished)); });
      await p.locator('.detail-card-media img').evaluate(async el => { await el.decode(); });
      const metric = await p.evaluate(() => {
        const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right};};
        const el=document.querySelector('.detail-description p'), cs=getComputedStyle(el);
        return {image:box('.detail-card-media'),copy:box('.detail-card-copy'),description:box('.detail-description p'),scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,overflow:document.documentElement.scrollWidth>innerWidth,whiteSpace:cs.whiteSpace,paragraphOverflow:cs.overflowY};
      });
      results.push({width,height,id,...metric});
      if (!baseline) {
        const photo = await p.locator('.detail-card-media img').boundingBox();
        assert.equal(photo.width,width);
        assert.equal(photo.y,0);
        assert.ok(Math.abs(metric.copy.y-photo.height)<1);
        assert.equal(metric.image.x,0); assert.equal(metric.image.y,0); assert.equal(metric.image.width,width);
        assert.equal(metric.overflow,false); assert.ok(metric.scrollHeight<=metric.clientHeight+1,'Description clipped');
        assert.equal(metric.whiteSpace,'pre-wrap');
        assert.equal(await p.locator('.detail-card-media img').evaluate(el=>getComputedStyle(el).objectFit),'contain');
        assert.equal(await p.locator('.detail-card-media').evaluate(el=>getComputedStyle(el).borderBottomLeftRadius),'18px');
        assert.ok(await p.locator('.detail-card-media img').evaluate(el=>getComputedStyle(el).borderBottomLeftRadius==='18px' && el.clientHeight===320 && getComputedStyle(el.previousElementSibling).filter.includes('blur(') && getComputedStyle(el.previousElementSibling).backgroundImage.includes(el.src)),'Photo corners or aspect ratio incorrect');
        assert.equal(await p.locator('.detail-hero .top-header-center').textContent(),'');
        for (const label of ['Voltar','Abrir menu']) {
          const button=p.getByRole('button',{name:label,exact:true});
          assert.ok(await button.evaluate(el => {
            const css = getComputedStyle(el);
            return css.backgroundColor === 'rgba(0, 0, 0, 0)' && css.borderWidth === '0px';
          }));
          assert.ok(await button.evaluate(el=>{const r=el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'Header button covered');
        }
        if(width===393 && height===844) {
          await p.screenshot({path:out+'/'+id+'-after.png',fullPage:true});
          await p.getByRole('button',{name:'Abrir menu',exact:true}).click();
          await p.getByRole('dialog').waitFor();
          await p.keyboard.press('Escape');
          await p.getByRole('button',{name:'Voltar',exact:true}).click();
          await p.locator('.catalog-grid').first().waitFor();
        }
      } else if(width===393 && height===844) await p.screenshot({path:out+'/'+id+'-before.png',fullPage:true});
    }
  }
  const team=await newPage();
  await team.goto(origin+'/admin');
  await team.getByLabel('E-mail',{exact:true}).fill('equipa@example.test');
  await team.getByLabel('Senha',{exact:true}).fill('PresenteDoceTeste2026');
  await team.getByRole('button',{name:'Entrar com e-mail',exact:true}).click();
  await team.locator('[data-card-id="bc-1"]').click();
  const edit=team.getByRole('button',{name:/Editar produto Empadão/});
  await edit.waitFor();
  for(const button of [edit,team.getByRole('button',{name:'Abrir menu',exact:true}),team.getByRole('button',{name:'Voltar',exact:true})]) assert.ok(await button.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'Live Mode action covered');
  await edit.click(); await team.locator('.admin-page').waitFor();
  assert.deepEqual(pageErrors,[]);
  fs.writeFileSync(out+'/'+(baseline?'baseline':'after')+'.json',JSON.stringify(results,null,2));
  console.log(JSON.stringify({phase:baseline?'baseline':'validation',publicCatalogExamples:!!process.env.PD_PUBLIC_PRODUCT_FIXTURE,cases:results.length,pageErrors,productionWrites:0,status:'PASS'}));
} finally { await Promise.allSettled(contexts.map(c=>c.close())); await browser.close(); await platform.close(); }
