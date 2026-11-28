// Browser fixture with real Edge handler and isolated PostgreSQL. Auth and Storage are simulated.
import assert from "node:assert/strict";
import { createDatabase, scope } from "./database.mjs";
import { handleGateway } from "../../server/storeGateway.ts";
import { handleRequest } from "../../supabase/functions/store-api/handler.ts";
export async function browserPlatform(context, origin, { mvp = false } = {}) {
  const db = await createDatabase(),
    sid = "11111111-1111-4111-a111-111111111111",
    uid = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
  const token = "isolated-admin-identity",
    service = "isolated-service-identity";
  await db.exec(
    "update public.store_settings set settings=jsonb_set(settings,'{whatsapp}',to_jsonb('+351000000000'::text))",
  );
  const authUsers = new Map();
  const sessions = new Map();
  const recoveryCodes = new Map();
  const buyerEmail = "comprador@example.test";
  const teamEmail = "equipa@example.test";
  const fixturePassword = "PresenteDoceTeste2026";
  if (mvp) {
    await db.exec(
      "update public.store_settings set settings=jsonb_set(settings,'{address}',to_jsonb('Rua da Fixture, 10, Lisboa'::text))",
    );
    await db.exec(
      "update presente_doce_private.platform_config set sandbox_mode=false",
    );
    await db.query(
      "update public.store_settings set settings=settings || $1::jsonb",
      [
        JSON.stringify({
          delivery_fee_cents: null,
          delivery_enabled: true,
          daily_capacity: 100,
        }),
      ],
    );
    await db.exec(
      "update public.catalog_products set details=jsonb_set(details,'{referenceStep}','true') where details->>'orderMode'='cake'",
    );
    await db.exec(
      "update public.catalog_products set details=jsonb_set(details,'{image}',to_jsonb('/products/'||id||'.jpg'))",
    );
    await db.exec(
      "insert into public.catalog_products(store_id,id,details,published) select store_id,'pd-draft',details || jsonb_build_object('name','Bolo de teste · rascunho'),false from public.catalog_products where id='bc-1'",
    );

    const group = (title, min, max, options) => ({
      id: crypto.randomUUID(),
      title,
      min,
      max,
      options: options.map(([label, extraCents]) => ({
        id: crypto.randomUUID(),
        label,
        extraCents,
      })),
    });
    const examples = {
      "bc-4": {
        name: "Cenoura com brigadeiro",
        price: 24.9,
        optionGroups: [
          group("Qual o tamanho do bolo?", 1, 1, [
            ["Mini (800g)", 0],
            ["Pequeno (1,5kg)", 1500],
          ]),
        ],
      },
      "sl-1": {
        optionGroups: [
          group("Tamanho da caixa", 1, 1, [["20 unidades", 0]]),
          group("Sabores", 0, 2, [
            ["Coxinha", 0],
            ["Rissole", 100],
          ]),
        ],
      },
      "bt-1": {
        price: 24.9,
        referenceStep: true,
        optionGroups: [
          group("Qual o tamanho do seu bolo?", 1, 1, [
            ["Mini (800g)", 0],
            ["Pequeno (1,5kg)", 1500],
          ]),
          group("Qual a massa?", 1, 1, [
            ["Chocolate", 0],
            ["Baunilha", 100],
          ]),
          group("Escolha os recheios", 1, 2, [
            ["Brigadeiro", 0],
            ["Morango", 200],
            ["Doce de leite", 100],
          ]),
        ],
      },
    };
    for (const [id, details] of Object.entries(examples))
      await db.query(
        "update public.catalog_products set details=details || $1::jsonb where id=$2",
        [JSON.stringify({ ...details, optionGroupsMode: "product" }), id],
      );
    authUsers.set(teamEmail, {
      id: uid,
      email: teamEmail,
      user_metadata: {},
      password: fixturePassword,
      confirmed: true,
    });
    const buyer = {
      id: crypto.randomUUID(),
      email: buyerEmail,
      user_metadata: {},
      password: fixturePassword,
      confirmed: true,
    };
    await db.query("insert into auth.users(id,email) values($1,$2)", [
      buyer.id,
      buyer.email,
    ]);
    authUsers.set(buyerEmail, buyer);
  }
  function issue(user) {
    const access = crypto.randomUUID();
    const refresh = crypto.randomUUID();
    sessions.set(access, user);
    sessions.set(refresh, user);
    return Response.json({
      access_token: access,
      refresh_token: refresh,
      expires_in: 3600,
    });
  }
  const productRows = (
    await db.query(
      "select to_jsonb(p) d from public.catalog_products p order by display_order nulls last,created_at,id",
    )
  ).rows.map((r) => r.d);
  const config = (await db.query("select public.storefront_config() d")).rows[0]
    .d;
  const errors = [];
  let account = { id: uid, email: "fixture@example.test", user_metadata: {} };
  const images = new Map();
  const uploadPermits = new Map();
  const readPermits = new Map();
  let queue = Promise.resolve();
  function serial(fn) {
    const next = queue.then(fn);
    queue = next.catch(() => {});
    return next;
  }
  async function provider(url, init = {}) {
    const u = new URL(url),
      p = u.pathname,
      h = new Headers(init.headers),
      auth = (h.get("Authorization") || "").replace("Bearer ", "");
    const identity = mvp
      ? sessions.get(auth)
      : auth === token
        ? account
        : undefined;
    if (
      p.startsWith("/storage/v1/object/") &&
      p.includes("/order-references/")
    ) {
      const path = p.split("/order-references/")[1];
      const secret = u.searchParams.get("token");
      if (p.includes("/upload/sign/") && init.method === "PUT") {
        const bytes = init.body;
        if (
          uploadPermits.get(path) !== secret ||
          images.has(path) ||
          !["image/jpeg", "image/png", "image/webp"].includes(
            h.get("content-type"),
          ) ||
          !bytes?.length ||
          bytes.length > 2097152
        )
          return Response.json({}, { status: 403 });
        images.set(path, { bytes, type: h.get("content-type") });
        return Response.json({ Key: path });
      }
      if (
        p.includes("/object/sign/") &&
        init.method === "GET" &&
        readPermits.get(path) === secret &&
        images.has(path)
      ) {
        const image = images.get(path);
        return new Response(image.bytes, {
          headers: { "Content-Type": image.type },
        });
      }
      if (auth !== service) return Response.json({}, { status: 403 });
      if (p.includes("/upload/sign/")) {
        const permit = crypto.randomUUID();
        uploadPermits.set(path, permit);
        return Response.json({ token: permit });
      }
      if (p.includes("/object/sign/") && images.has(path)) {
        const permit = crypto.randomUUID();
        readPermits.set(path, permit);
        return Response.json({
          signedURL:
            "/object/sign/order-references/" + path + "?token=" + permit,
        });
      }
      if (p.includes("/authenticated/") && images.has(path)) {
        const image = images.get(path);
        return new Response(image.bytes, {
          headers: { "Content-Type": image.type },
        });
      }
      return Response.json({}, { status: 404 });
    }
    if (mvp && p.startsWith("/auth/v1/")) {
      const data = init.body ? JSON.parse(init.body) : {};
      const email =
        typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
      const user = authUsers.get(email);
      const fail = (message, status = 400) =>
        Response.json({ msg: message }, { status });
      if (p === "/auth/v1/signup") {
        if (!email.endsWith("@example.test"))
          return fail("Use um e-mail fictício @example.test.");
        if (!user) {
          const created = {
            id: crypto.randomUUID(),
            email,
            user_metadata: data.data || {},
            password: data.password,
            confirmed: false,
          };
          await serial(async () => {
            await db.exec("reset role");
            await db.query(
              "insert into auth.users(id,email,email_confirmed_at) values($1,$2,null)",
              [created.id, email],
            );
          });
          authUsers.set(email, created);
        }
        return Response.json({ user: { email } });
      }
      if (p === "/auth/v1/resend") return Response.json({});
      if (p === "/auth/v1/recover") {
        if (user) recoveryCodes.set(email, { expires: Date.now() + 600000 });
        return Response.json({});
      }
      if (p === "/auth/v1/verify") {
        if (!user) return fail("Código inválido ou expirado.");
        if (data.type === "recovery") {
          if (
            data.token !== "731420" ||
            (recoveryCodes.get(email)?.expires ?? 0) < Date.now()
          )
            return fail("Código inválido ou expirado.");
          recoveryCodes.delete(email);
        } else {
          if (data.token !== "412638" || user.confirmed)
            return fail("Código inválido ou expirado.");
          user.confirmed = true;
        }
        return issue(user);
      }
      if (p === "/auth/v1/token") {
        let valid = user;
        if (u.searchParams.get("grant_type") === "refresh_token")
          valid = sessions.get(data.refresh_token);
        else if (valid?.password !== data.password || !valid.confirmed)
          valid = undefined;
        return valid ? issue(valid) : fail("Credenciais inválidas.");
      }
      if (p === "/auth/v1/logout") {
        sessions.delete(auth);
        return Response.json({});
      }
      if (p === "/auth/v1/user") {
        if (!identity) return fail("Sessão inválida.", 401);
        if (init.method === "PUT") {
          if (typeof data.password === "string")
            identity.password = data.password;
          if (data.data)
            identity.user_metadata = {
              ...identity.user_metadata,
              ...data.data,
            };
        }
        return Response.json({
          id: identity.id,
          email: identity.email,
          user_metadata: identity.user_metadata,
        });
      }
    }
    if (p === "/auth/v1/user")
      return Response.json(identity || { message: "Unauthorized" }, {
        status: identity ? 200 : 401,
      });
    return serial(async () => {
      try {
        const role =
          auth === service
            ? "service_role"
            : identity
              ? "authenticated"
              : "anon";
        await scope(db, identity?.id || "", h.get("x-store-id") || sid, role);
        const body = init.body ? JSON.parse(init.body) : {};
        if (p.startsWith("/rest/v1/rpc/")) {
          const fn = p.split("/").at(-1);
          const allowed = [
            "is_catalog_admin",
            "catalog_category_details",
            "storefront_config",
            "storefront_availability",
            "operations_snapshot",
            "consume_checkout_limit",
            "checkout_order",
            "create_order_admin",
            "record_finance",
            "correct_finance",
            "save_store_settings",
            "change_order_status",
            "set_delivery_fee",
            "adjust_stock",
            "save_catalog_category",
            "save_catalog_configuration",
            "delete_catalog_category",
          ];
          assert.ok(allowed.includes(fn), "Unexpected RPC " + fn);
          assert.ok(
            Object.keys(body).every((key) => /^p_[a-z_]+$/.test(key)),
            "Invalid RPC field",
          );
          const args = Object.keys(body),
            values = args.map((k) =>
              /p_(expected_)?(product|category)_ids/.test(k)
                ? body[k]
                : typeof body[k] === "object" && body[k] !== null
                  ? JSON.stringify(body[k])
                  : body[k],
            );
          const params = args
            .map(
              (k, i) =>
                k +
                " => $" +
                (i + 1) +
                (/p_(expected_)?product_ids/.test(k)
                  ? "::text[]"
                  : /p_(expected_)?category_ids/.test(k)
                    ? "::uuid[]"
                    : typeof body[k] === "object" && body[k] !== null
                      ? "::jsonb"
                      : ""),
            )
            .join(",");
          const value = (
            await db.query("select public." + fn + "(" + params + ") d", values)
          ).rows[0].d;
          return Response.json(value);
        }
        const table = p.split("/").at(-1);
        assert.ok(
          [
            "catalog_products",
            "catalog_categories",
            "store_presentation",
            "pricing_recipes",
            "stores",
            "customers",
            "ingredients",
            "order_items",
            "orders",
            "finance_entries",
            "calendar_blocks",
          ].includes(table),
          "Unexpected table " + table,
        );
        const conditions = [],
          values = [];
        for (const name of [
          "id",
          "version",
          "slug",
          "store_id",
          "order_id",
          "idempotency_key",
          "revision",
        ])
          if (u.searchParams.has(name)) {
            values.push(u.searchParams.get(name).slice(3));
            conditions.push(name + "=$" + values.length);
          }
        const where = conditions.length
          ? " where " + conditions.join(" and ")
          : "";
        const order = u.searchParams
          .get("order")
          ?.split(",")
          .map((part) => {
            const [key, dir, nulls] = part.split(".");
            assert.match(key, /^[a-z_]+$/);
            assert.ok(!dir || ["asc", "desc"].includes(dir));
            return (
              key +
              " " +
              (dir || "asc") +
              (nulls === "nullslast" ? " nulls last" : "")
            );
          })
          .join(",");
        let rows;
        if (!init.method || init.method === "GET") {
          const columns = u.searchParams.get("select") || "*";
          assert.match(columns, /^[a-z_,*]+$/);
          rows = (
            await db.query(
              "select to_jsonb(t) d from (select " +
                columns +
                " from public." +
                table +
                where +
                (order ? " order by " + order : "") +
                ") t",
              values,
            )
          ).rows.map((r) => r.d);
        } else {
          const allowedFields = [
            "id",
            "details",
            "published",
            "name",
            "phone",
            "email",
            "birth_date",
            "address",
            "notes",
            "archived",
            "brand",
            "unit",
            "pack_quantity",
            "pack_price_cents",
            "stock_quantity",
            "product_id",
            "recipe",
            "home_title",
            "home_description",
            "admin_name",
            "about_text",
            "topics",
            "option_groups",
            "order_mode",
          ];
          const cols = Object.keys(body);
          assert.ok(cols.every((c) => allowedFields.includes(c)));
          const params = cols.map((c) => {
            values.push(
              body[c] !== null && typeof body[c] === "object"
                ? JSON.stringify(body[c])
                : body[c],
            );
            return (
              "$" +
              values.length +
              (body[c] !== null && typeof body[c] === "object" ? "::jsonb" : "")
            );
          });
          const sql =
            init.method === "DELETE"
              ? "delete from public." +
                table +
                where +
                " returning to_jsonb(" +
                table +
                ".*) d"
              : init.method === "POST"
                ? "insert into public." +
                  table +
                  "(" +
                  cols.join(",") +
                  ") values(" +
                  params.join(",") +
                  ") returning to_jsonb(" +
                  table +
                  ".*) d"
                : "update public." +
                  table +
                  " set " +
                  cols.map((c, i) => c + "=" + params[i]).join(",") +
                  where +
                  " returning to_jsonb(" +
                  table +
                  ".*) d";
          rows = (await db.query(sql, values)).rows.map((r) => r.d);
        }
        return Response.json(rows);
      } catch (e) {
        errors.push(p + ": " + e.message);
        return Response.json(
          { code: e.code || "P0001", message: e.message },
          { status: e.code === "42501" ? 403 : e.code === "PT409" ? 409 : 400 },
        );
      }
    });
  }
  await context.route("**/*", async (route) => {
    const req = route.request(),
      u = new URL(req.url()),
      p = u.pathname;
    if (
      !u.hostname.endsWith(".supabase.co") &&
      !(
        mvp &&
        u.origin === origin &&
        /^\/(auth|rest|functions|storage)\/v1\//.test(p)
      ) &&
      !(u.origin === origin && p === "/api/store")
    ) {
      if (u.origin === origin || ["data:", "blob:"].includes(u.protocol))
        return route.continue();
      if (req.resourceType() === "image" && req.method() === "GET")
        return route.continue();
      return route.abort();
    }
    if (
      !mvp &&
      /^\/storage\/v1\/object\/(catalog-images|account-avatars)\//.test(p) &&
      req.method() === "POST"
    ) {
      const bucket = p.split("/")[4],
        name = p.split("/" + bucket + "/")[1],
        bytes = req.postDataBuffer();
      try {
        await serial(async () => {
          await scope(
            db,
            uid,
            req.headers()["x-store-id"] || sid,
            "authenticated",
          );
          await db.query(
            "insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3::jsonb)",
            [
              bucket,
              name,
              JSON.stringify({
                mimetype: req.headers()["content-type"],
                size: bytes.length,
              }),
            ],
          );
        });
        images.set(bucket + "/" + name, {
          bytes,
          type: req.headers()["content-type"],
        });
        return route.fulfill({ status: 200, json: { Key: name } });
      } catch (e) {
        errors.push(e.message);
        return route.fulfill({ status: 403, json: { message: e.message } });
      }
    }
    if (
      !p.includes("/order-references/") &&
      req.resourceType() === "image" &&
      req.method() === "GET"
    ) {
      const stored = images.get(p.split("/object/public/")[1]);
      if (stored)
        return route.fulfill({
          status: 200,
          body: stored.bytes,
          contentType: stored.type,
        });
      return route.continue();
    }
    if (
      p.startsWith("/storage/v1/object/account-avatars/") &&
      req.method() === "DELETE"
    ) {
      const name = p.split("/account-avatars/")[1];
      await serial(async () => {
        await scope(db, uid, sid, "authenticated");
        await db.query(
          "delete from storage.objects where bucket_id='account-avatars' and name=$1",
          [name],
        );
      });
      images.delete("account-avatars/" + name);
      return route.fulfill({ status: 200, json: {} });
    }
    if (!mvp && p === "/auth/v1/user" && req.method() === "PUT") {
      const body = JSON.parse(req.postData());
      assert.deepEqual(Object.keys(body), ["data"]);
      assert.ok(
        Object.keys(body.data).every((k) =>
          ["avatar_path", "display_name"].includes(k),
        ),
      );
      assert.equal(req.headers().authorization, "Bearer " + token);
      account = {
        ...account,
        user_metadata: { ...account.user_metadata, ...body.data },
      };
      return route.fulfill({ status: 200, json: account });
    }
    let response;
    if (!mvp && p === "/auth/v1/token")
      response = Response.json({
        access_token: token,
        refresh_token: "isolated-refresh",
        expires_in: 3600,
      });
    else if (!mvp && p === "/auth/v1/logout") response = Response.json({});
    else if (p === "/functions/v1/store-api" || p === "/api/store") {
      const request = new Request(origin + "/api/store", {
        method: req.method(),
        headers: { ...req.headers(), origin },
        body: req.postData(),
      });
      response = await handleGateway(
        request,
        {
          url: "https://fixture.supabase.co",
          publicKey: "sb_publishable_fixture",
        },
        async (url, init) =>
          handleRequest(
            new Request(url, init),
            {
              url: "https://fixture.supabase.co",
              serviceKey: service,
              sandboxMode: !mvp,
            },
            provider,
          ),
      );
    } else
      response = await provider(req.url(), {
        method: req.method(),
        headers: req.headers(),
        body:
          req.method() === "PUT" && p.includes("order-references")
            ? req.postDataBuffer()
            : req.postData(),
      });
    if (
      p.includes("/order-references/") &&
      response.headers.get("Content-Type")?.startsWith("image/")
    )
      return route.fulfill({
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: Buffer.from(await response.arrayBuffer()),
      });
    let body = await response.text();
    if (
      mvp &&
      p === "/functions/v1/store-api" &&
      body.includes("/object/sign/order-references/")
    )
      body = body.replace(
        "https://fixture.supabase.co/storage",
        origin + "/storage",
      );
    if (response.status >= 400) errors.push(body);
    return route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body,
    });
  });
  return {
    db,
    productRows,
    config,
    errors,
    close: () => db.close(),
    query: (fn) => serial(fn),
  };
}
