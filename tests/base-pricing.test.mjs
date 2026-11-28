import test from "node:test";
import assert from "node:assert/strict";
import { createDatabase, scope } from "./helpers/database.mjs";
import {
  configuredPrice,
  defaultPriceSelections,
  validateGroups,
} from "../src/features/products/options.ts";
const pilot = "11111111-1111-4111-a111-111111111111";
const size = crypto.randomUUID(),
  mini = crypto.randomUUID(),
  small = crypto.randomUUID(),
  mass = crypto.randomUUID(),
  extra = crypto.randomUUID(),
  fill = crypto.randomUUID(),
  fruit = crypto.randomUUID();
const groups = [
  {
    id: size,
    title: "Tamanho",
    pricing: "base",
    min: 1,
    max: 1,
    legacyKey: "variant",
    options: [
      { id: mini, label: "Mini (800g)", extraCents: 1990 },
      { id: small, label: "Pequeno", extraCents: 4500 },
    ],
  },
  {
    id: mass,
    title: "Massa",
    min: 1,
    max: 1,
    options: [{ id: extra, label: "Cenoura", extraCents: 200 }],
  },
  {
    id: fill,
    title: "Recheio",
    min: 1,
    max: 1,
    options: [{ id: fruit, label: "Morango", extraCents: 300 }],
  },
];
test("base pricing: initial size replaces the base and extras remain additive", () => {
  assert.equal(configuredPrice(1999, groups, {}), 1990);
  assert.equal(configuredPrice(1999, groups, { [size]: [mini] }), 1990);
  assert.equal(configuredPrice(1999, groups, { [size]: [small] }), 4500);
  assert.equal(
    configuredPrice(1999, groups, {
      [size]: [small],
      [mass]: [extra],
      [fill]: [fruit],
    }),
    5000,
  );
  assert.deepEqual(defaultPriceSelections(groups), { [size]: [mini] });
  validateGroups(groups);
  assert.throws(
    () =>
      validateGroups([...groups, { ...groups[0], id: crypto.randomUUID() }]),
    /apenas um/,
  );
  assert.throws(() => validateGroups([{ ...groups[0], min: 0 }]), /única/);
  assert.equal(
    configuredPrice(1000, groups.slice(1), {
      [mass]: [extra],
      [fill]: [fruit],
    }),
    1500,
  );
});
test("base pricing: SQL checkout, quantity, tampering, inheritance and immutable historical values", async () => {
  const db = await createDatabase();
  try {
    await db.exec(
      "update public.store_settings set settings=settings||'{\"daily_capacity\":100}';update presente_doce_private.platform_config set sandbox_mode=false",
    );
    await db.query(
      "update public.store_settings set settings=settings||$1::jsonb",
      [JSON.stringify({ whatsapp: "+351000000000" })],
    );
    const category = (
      await db.query(
        "insert into public.catalog_categories(name,option_groups) values('Preço QA',$1::jsonb) returning *",
        [JSON.stringify(groups)],
      )
    ).rows[0];
    await db.query(
      "insert into public.catalog_products(id,details,published) values('base-price-qa',$1::jsonb,true)",
      [
        JSON.stringify({
          name: "Bolo QA",
          description: "Fixture",
          price: 19.99,
          category: category.name,
          optionGroupsMode: "category",
          image: "/products/bt-1.jpg",
          orderMode: "simple",
          saleModes: ["preorder"],
        }),
      ],
    );
    let row = (
      await db.query(
        "select details from public.catalog_products where id='base-price-qa'",
      )
    ).rows[0].details;
    assert.equal(Number(row.price), 19.9);
    assert.equal(row.variants[1].price, 45);
    const day = (await db.query("select (current_date+4)::text d")).rows[0].d;
    const payload = (chosen, qty, expected) => ({
      checkout_version: "mvp-2811",
      verified_buyer: null,
      idempotency_key: crypto.randomUUID(),
      delivery_date: day,
      delivery_time: "12:00",
      fulfillment: "pickup",
      customer: {
        name: "Preço Fixture",
        phone: "+351000000000",
        email: "",
        address: "",
      },
      items: [
        {
          product_id: "base-price-qa",
          quantity: qty,
          mode: "preorder",
          variant: "",
          configuration: { selections: chosen },
          expected_unit_cents: expected,
        },
      ],
    });
    const checkout = async (data) => {
      await scope(db, "", pilot, "service_role");
      return (
        await db.query(
          "select public.checkout_order($1,$2::jsonb,'fixture') d",
          [pilot, JSON.stringify(data)],
        )
      ).rows[0].d;
    };
    const chosen = { [size]: [small], [mass]: [extra], [fill]: [fruit] };
    const order = await checkout(payload(chosen, 2, 5000));
    assert.equal(order.total_cents, 10000);
    await assert.rejects(checkout(payload(chosen, 1, 6999)), /preço/);
    await assert.rejects(
      checkout(payload({ ...chosen, [size]: [mini, small] }, 1, 5000)),
      /Escolha/,
    );
    await db.exec("reset role");
    const saved = (
      await db.query(
        "select unit_cents,configuration from public.order_items where order_id=$1",
        [order.id],
      )
    ).rows[0];
    assert.equal(saved.unit_cents, 5000);
    assert.equal(saved.configuration.option_labels[0].pricing, "base");
    const updated = structuredClone(groups);
    updated[0].options[0].extraCents = 2100;
    updated[0].options[1].extraCents = 4800;
    await db.query(
      "update public.catalog_categories set option_groups=$1::jsonb where id=$2",
      [JSON.stringify(updated), category.id],
    );
    row = (
      await db.query(
        "select details from public.catalog_products where id='base-price-qa'",
      )
    ).rows[0].details;
    assert.equal(Number(row.price), 21);
    assert.equal(row.variants[1].price, 48);
    assert.equal(
      (
        await db.query(
          "select unit_cents from public.order_items where order_id=$1",
          [order.id],
        )
      ).rows[0].unit_cents,
      5000,
    );
    const invalid = structuredClone(groups);
    invalid[1].pricing = "base";
    await assert.rejects(
      db.query(
        "update public.catalog_categories set option_groups=$1::jsonb where id=$2",
        [JSON.stringify(invalid), category.id],
      ),
    );
  } finally {
    await db.close();
  }
});
test("base pricing: scoped catalog repair preserves option IDs and corrects stored variant prices", async () => {
  const known = structuredClone(groups);
  known[0].id = "4ec623dc-c4de-4fea-8e27-e68cc22c02d4";
  delete known[0].pricing;
  const db = await createDatabase([], async (db, file) => {
    if (file.endsWith("_option_group_base_pricing.sql"))
      await db.query(
        "update public.catalog_products set details=details||$1::jsonb where id='bt-1'",
        [
          JSON.stringify({
            price: 19.99,
            optionGroups: known,
            optionGroupsMode: "product",
          }),
        ],
      );
  });
  try {
    const d = (
      await db.query(
        "select details from public.catalog_products where id='bt-1'",
      )
    ).rows[0].details;
    assert.equal(Number(d.price), 19.9);
    assert.equal(d.optionGroups[0].pricing, "base");
    assert.equal(d.optionGroups[0].options[0].id, mini);
    assert.equal(d.variants[0].price, 19.9);
    assert.equal(d.variants[1].price, 45);
    assert.deepEqual(d.optionGroups.slice(1), known.slice(1));
  } finally {
    await db.close();
  }
});
