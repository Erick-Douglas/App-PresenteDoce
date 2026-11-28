import { build, preview } from "vite";
import { browserPlatform } from "../tests/helpers/browser-platform.mjs";

const origin = "http://127.0.0.1:4181";
const outDir = "node_modules/.cache/pd-2811-rc1";
const fixturePath = /^\/(auth|rest|functions|storage)\/v1\/|^\/api\/store$/;
let respond;

const platform = await browserPlatform({
  route: async (_pattern, handler) => { respond = handler; },
}, origin, { mvp: true });

const env = {
  VITE_LOCAL_MVP_FIXTURE: "true",
  VITE_CATALOG_SOURCE: "supabase",
  VITE_CATALOG_SUPABASE_URL: "https://fixture.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
  VITE_SANDBOX_MODE: "false",
  VITE_TURNSTILE_SITE_KEY: "",
};
Object.assign(process.env, env);

const config = {
  mode: "pd-mvp-fixture",
  build: { outDir, emptyOutDir: true },
  preview: { host: "127.0.0.1", port: 4181, strictPort: true },
  plugins: [{
    name: "presente-doce-local-fixture",
    configurePreviewServer(server) {
      server.middlewares.use(async (incoming, outgoing, next) => {
        const url = new URL(incoming.url, origin);
        if (incoming.headers.host !== "127.0.0.1:4181") {
          outgoing.writeHead(403).end();
          return;
        }
        if (!fixturePath.test(url.pathname)) return next();
        if (incoming.headers.origin && incoming.headers.origin !== origin) {
          outgoing.writeHead(403).end();
          return;
        }
        try {
          const chunks = [];
          let size = 0;
          for await (const chunk of incoming) {
            size += chunk.length;
            if (size > 2097152) { outgoing.writeHead(413).end(); return; }
            chunks.push(chunk);
          }
          const bytes = Buffer.concat(chunks);
          await respond({
            request: () => ({
              url: () => url.href,
              method: () => incoming.method,
              headers: () => incoming.headers,
              resourceType: () => "fetch",
              postData: () => bytes.length ? bytes.toString("utf8") : null,
              postDataBuffer: () => bytes,
            }),
            fulfill: ({ status, headers, body, json }) => {
              outgoing.writeHead(status, headers ?? { "Content-Type": "application/json" });
              outgoing.end(json ? JSON.stringify(json) : body);
            },
            continue: () => next(),
            abort: () => outgoing.writeHead(403).end(),
          });
        } catch {
          if (!outgoing.headersSent) outgoing.writeHead(500, { "Content-Type": "application/json" });
          outgoing.end('{"error":"Falha no sandbox local."}');
        }
      });
    },
  }],
};

await build(config);
const server = await preview(config);
server.printUrls();
console.log("PD-2811-rc.1 | Dados fictícios | Auth e Storage simulados | Sandbox de loopback");
