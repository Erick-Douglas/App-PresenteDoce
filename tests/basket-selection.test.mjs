import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  selectedCartItems,
  settlePurchasedItems,
} from "../src/features/cart/selection.ts";
import { orderSubtotal } from "../src/features/checkout/order.ts";
import { createDatabase } from "./helpers/database.mjs";
test("basket selection: legacy defaults, unchecked items, quantity and distinct configurations", () => {
  const items = [
    { cartId: "cake-mini", id: "cake", quantity: 2, price: 19.9 },
    {
      cartId: "cake-small",
      id: "cake",
      quantity: 1,
      price: 40,
      checkoutSelected: false,
    },
    { cartId: "other", quantity: 1, price: 5, checkoutSelected: true },
  ];
  assert.deepEqual(
    selectedCartItems(items).map((i) => i.cartId),
    ["cake-mini", "other"],
  );
  assert.equal(orderSubtotal(selectedCartItems(items)), 44.8);
  assert.deepEqual(
    settlePurchasedItems(items, [
      { cartId: "cake-mini", quantity: 2 },
      { cartId: "other", quantity: 1 },
    ]),
    [items[1]],
  );
});
test("basket settlement: only committed quantities leave; unknown configuration and unselected lines survive", () => {
  const items = [
    { cartId: "one", quantity: 4, price: 10 },
    { cartId: "two", quantity: 2, price: 15, checkoutSelected: false },
  ];
  assert.deepEqual(
    settlePurchasedItems(items, [{ cartId: "one", quantity: 2 }]),
    [{ ...items[0], quantity: 2 }, items[1]],
  );
  assert.deepEqual(
    settlePurchasedItems(items, [{ cartId: "unknown", quantity: 5 }]),
    items,
  );
  assert.deepEqual(settlePurchasedItems(items, []), items);
  assert.deepEqual(settlePurchasedItems(items), []);
});
test("Nakedcake repair: preserve operator prices and IDs; idempotent and scoped", async () => {
  const db = await createDatabase();
  try {
    const id = crypto.randomUUID(),
      group = crypto.randomUUID(),
      mini = crypto.randomUUID(),
      small = crypto.randomUUID(),
      medium = crypto.randomUUID();
    const details = {
      name: "Nakedcake",
      price: 19.9,
      description: "Fixture",
      category: "Bolos Temáticos",
      image: "/products/bt-1.jpg",
      orderMode: "simple",
      optionGroupsMode: "product",
      optionGroups: [
        {
          id: group,
          title: "Tamanho",
          min: 1,
          max: 1,
          options: [
            { id: mini, label: "Mini (800g)", extraCents: 1990 },
            { id: small, label: "Pequeno (1,5kg)", extraCents: 4000 },
            { id: medium, label: "Médio (3kg)", extraCents: 6000 },
          ],
        },
      ],
    };
    await db.query(
      "insert into public.catalog_products(id,details,published) values($1,$2::jsonb,true)",
      [id, JSON.stringify(details)],
    );
    await db.query(
      "insert into public.catalog_products(id,details,published) values('unrelated-naked',$1::jsonb,true)",
      [JSON.stringify({ ...details, name: "Outro bolo" })],
    );
    const sql = fs.readFileSync(
      "scripts/sql/repair-nakedcake-pricing.sql",
      "utf8",
    );
    const result = (await db.query(sql)).rows;
    assert.equal(result.length, 1);
    const d = (
      await db.query(
        "select details from public.catalog_products where id=$1",
        [id],
      )
    ).rows[0].details;
    assert.equal(d.optionGroups[0].pricing, "base");
    assert.equal(d.optionGroups[0].id, group);
    assert.equal(d.optionGroups[0].options[0].id, mini);
    assert.equal(d.price, 19.9);
    assert.deepEqual(
      d.variants.map((v) => v.price),
      [19.9, 40, 60],
    );
    assert.equal((await db.query(sql)).rows.length, 0);
    assert.equal(
      (
        await db.query(
          "select details from public.catalog_products where id='unrelated-naked'",
        )
      ).rows[0].details.optionGroups[0].pricing,
      undefined,
    );
  } finally {
    await db.close();
  }
});
