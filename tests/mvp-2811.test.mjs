import test from "node:test";
import assert from "node:assert/strict";
import { createDatabase, scope } from "./helpers/database.mjs";
import { handleRequest } from "../supabase/functions/store-api/handler.ts";

const pilot = "11111111-1111-4111-a111-111111111111";
const buyer = "bbbbbbbb-bbbb-4bbb-abbb-bbbbbbbbbbbb";
const otherShop = "22222222-2222-4222-a222-222222222222";
const otherTeam = "cccccccc-cccc-4ccc-accc-cccccccccccc";
const sampleKey = () => crypto.randomUUID();

test("MVP: isolated queue, 64.80 delivery, retries and verified identity", async () => {
  const db = await createDatabase();
  try {
    await db.exec(
      "update presente_doce_private.platform_config set sandbox_mode=false",
    );
    await db.query("insert into auth.users(id,email) values($1,$2),($3,$4)", [
      buyer,
      "buyer@example.test",
      otherTeam,
      "other@example.test",
    ]);
    await db.query(
      "insert into public.stores(id,slug,name) values($1,'second-fixture','Outra loja')",
      [otherShop],
    );
    await db.query(
      "insert into public.store_members(store_id,user_id,role) values($1,$2,'owner')",
      [otherShop, otherTeam],
    );
    await db.query(
      "update public.store_settings set settings=settings || $1::jsonb where store_id=$2",
      [
        JSON.stringify({
          delivery_fee_cents: null,
          delivery_enabled: true,
          daily_capacity: 100,
          whatsapp: "+351000000000",
        }),
        pilot,
      ],
    );
    const product = (
      await db.query(
        "select id,details from public.catalog_products where published and details->>'orderMode'='simple' limit 1",
      )
    ).rows[0];
    assert.ok(product, "A fixture needs a simple product");
    await db.query(
      "update public.catalog_products set details=jsonb_set(details,'{price}','32.40') where store_id=$1 and id=$2",
      [pilot, product.id],
    );
    const day = (await db.query("select (current_date + 4)::text as day"))
      .rows[0].day;
    const payload = {
      checkout_version: "mvp-2811",
      verified_buyer: null,
      idempotency_key: sampleKey(),
      delivery_date: day,
      delivery_time: "12:00",
      fulfillment: "delivery",
      customer: {
        name: "Cliente Fictício",
        phone: "+351000000111",
        email: "",
        address: "Rua Fictícia 10",
        delivery_address: {
          street: "Rua Fictícia",
          number: "10",
          postal_code: "0000-000",
          city: "Lisboa",
        },
      },
      items: [
        {
          product_id: product.id,
          quantity: 2,
          variant: "",
          mode: "preorder",
          configuration: {},
          expected_unit_cents: 3240,
        },
      ],
    };
    async function checkout(value) {
      await scope(db, "", pilot, "service_role");
      return (
        await db.query(
          "select public.checkout_order($1,$2::jsonb,'fixture') as result",
          [pilot, JSON.stringify(value)],
        )
      ).rows[0].result;
    }
    const guest = await checkout(payload);
    assert.equal(guest.total_cents, 6480);
    assert.equal(guest.delivery_pending, true);
    assert.equal(guest.status, "pending");
    assert.equal((await checkout(payload)).reference, guest.reference);
    await assert.rejects(
      checkout({
        ...payload,
        idempotency_key: sampleKey(),
        customer: { ...payload.customer, delivery_address: undefined },
      }),
      /Complete a morada/,
    );
    const tomorrow = (await db.query("select (current_date+1)::text as day"))
      .rows[0].day;
    await db.exec("begin");
    const near = await checkout({
      ...payload,
      idempotency_key: sampleKey(),
      delivery_date: tomorrow,
    });
    assert.equal(near.status, "pending");
    await db.exec("rollback");
    await db.exec(
      "begin; reset role; update public.store_settings set settings=jsonb_set(settings,'{preorder_only}','true')",
    );
    await assert.rejects(
      checkout({
        ...payload,
        checkout_version: undefined,
        idempotency_key: sampleKey(),
        delivery_date: tomorrow,
      }),
      /pelo menos 48/,
    );
    await db.exec("rollback");
    await assert.rejects(
      checkout({
        ...payload,
        idempotency_key: sampleKey(),
        delivery_date: (await db.query("select (current_date-1)::text as day"))
          .rows[0].day,
      }),
      /data válida|futuros/,
    );
    await assert.rejects(
      checkout({
        ...payload,
        idempotency_key: sampleKey(),
        items: [{ ...payload.items[0], expected_unit_cents: 3241 }],
      }),
      /preço.*mudou/,
    );
    await db.exec("reset role");
    await db.query(
      "update public.store_settings set settings=jsonb_set(settings,'{delivery_fee_cents}','550') where store_id=$1",
      [pilot],
    );
    const accountPayload = {
      ...payload,
      idempotency_key: sampleKey(),
      verified_buyer: buyer,
      customer: { ...payload.customer, email: "buyer@example.test" },
    };
    const account = await checkout(accountPayload);
    assert.equal(account.total_cents, 7030);
    assert.equal(account.delivery_cents, 550);
    assert.equal((await checkout(accountPayload)).reference, account.reference);
    await db.exec("reset role");
    const rows = (
      await db.query(
        "select o.reference::int,o.buyer_user_id,c.auth_user_id,o.customer_id from public.orders o join public.customers c on (o.store_id,o.customer_id)=(c.store_id,c.id) order by o.reference",
      )
    ).rows;
    assert.equal(rows.length, 2);
    assert.equal(rows[0].buyer_user_id, null);
    assert.equal(rows[0].auth_user_id, null);
    assert.equal(rows[1].buyer_user_id, buyer);
    assert.equal(rows[1].auth_user_id, buyer);
    assert.notEqual(rows[0].customer_id, rows[1].customer_id);
    const pickup = await checkout({
      ...accountPayload,
      idempotency_key: sampleKey(),
      fulfillment: "pickup",
      customer: {
        ...accountPayload.customer,
        address: "",
        delivery_address: undefined,
      },
    });
    assert.equal(pickup.total_cents, 6480);
    assert.equal(pickup.delivery_cents, 0);
    await checkout({ ...payload, idempotency_key: sampleKey() });
    await db.exec("reset role");
    assert.equal(
      (await db.query("select count(*)::int n from public.customers")).rows[0]
        .n,
      2,
    );

    const snapshot = async () =>
      (await db.query("select public.operations_snapshot() as value")).rows[0]
        .value;
    await scope(db, buyer, pilot);
    await assert.rejects(snapshot(), /Acesso não autorizado/);
    assert.equal(
      (await db.query("select count(*)::int n from public.orders")).rows[0].n,
      0,
    );
    await scope(db, otherTeam, pilot);
    await assert.rejects(snapshot(), /Acesso não autorizado/);
    await scope(db);
    const queue = await snapshot();
    assert.equal(queue.orders.length, 4);
    assert.equal(queue.orders[0].idempotency_key, undefined);
    assert.equal(queue.items[0].unit_cost_cents, undefined);
    assert.deepEqual(queue.finance, []);
    assert.equal(
      (await db.query("select count(*)::int n from public.customers")).rows[0]
        .n,
      0,
    );
    await assert.rejects(
      db.query("select public.record_finance('{}'::jsonb)"),
      /disponível no sandbox/,
    );
    const bucket = (
      await db
        .query("reset role")
        .then(() =>
          db.query(
            "select public,file_size_limit from storage.buckets where id='order-references'",
          ),
        )
    ).rows[0];
    assert.equal(bucket.public, false);
    assert.equal(Number(bucket.file_size_limit), 2097152);
  } finally {
    await db.close();
  }
});

test("MVP: backend environment ignores browser flags and rejects upload slot 3", async () => {
  const env = {
    url: "https://fixture.supabase.co",
    serviceKey: "sandbox-only",
  };
  const req = (action, payload, token = "") =>
    new Request("https://fixture.supabase.co/function", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://presente-doce.vercel.app",
        "X-Sandbox-Mode": "true",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify({ store_id: pilot, action, payload }),
    });
  const calls = [];
  const fetcher = async (url) => {
    calls.push(new URL(url).pathname);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: buyer });
    if (url.endsWith("/rpc/is_catalog_admin")) return Response.json(true);
    throw new Error("Unexpected upstream operation");
  };
  assert.equal(
    (await handleRequest(req("finance.record", {}, "fixture"), env, fetcher))
      .status,
    403,
  );
  assert.equal(
    (
      await handleRequest(
        req("reference.permit", {
          draft: sampleKey(),
          slot: 3,
          mime: "image/png",
          size: 10,
        }),
        env,
        fetcher,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await handleRequest(
        req("reference.permit", {
          draft: sampleKey(),
          slot: 1,
          mime: "image/png",
          size: 2097153,
        }),
        env,
        fetcher,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await handleRequest(
        req("reference.read", {
          orderId: sampleKey(),
          itemId: sampleKey(),
          slot: 1,
        }),
        env,
        fetcher,
      )
    ).status,
    401,
  );
  for (const account of ["comprador", "equipa-outra-loja"]) {
    const deniedCalls = [];
    const foreign = async (url) => {
      deniedCalls.push(new URL(url).pathname);
      return url.endsWith("/auth/v1/user")
        ? Response.json({ id: buyer })
        : Response.json(false);
    };
    assert.equal(
      (
        await handleRequest(
          req(
            "reference.read",
            { orderId: sampleKey(), itemId: sampleKey(), slot: 1 },
            account,
          ),
          env,
          foreign,
        )
      ).status,
      403,
    );
    assert.deepEqual(deniedCalls, [
      "/auth/v1/user",
      "/rest/v1/rpc/is_catalog_admin",
    ]);
  }
  assert.deepEqual(calls, ["/auth/v1/user", "/rest/v1/rpc/is_catalog_admin"]);
});
