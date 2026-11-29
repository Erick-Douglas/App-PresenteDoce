-- Manual, idempotent correction approved for the existing Nakedcake catalog entry.
-- Values are final size prices already entered by the operator. No order history is changed.
update public.catalog_products
set details = jsonb_set(details, '{optionGroups,0,pricing}', '"base"'::jsonb)
where store_id = '11111111-1111-4111-a111-111111111111'
  and lower(details->>'name') = 'nakedcake'
  and (details->>'price')::numeric = 19.90
  and details->>'optionGroupsMode' = 'product'
  and jsonb_array_length(details->'optionGroups') = 1
  and details->'optionGroups'->0->>'title' = 'Tamanho'
  and details->'optionGroups'->0->>'min' = '1'
  and details->'optionGroups'->0->>'max' = '1'
  and not (details->'optionGroups'->0 ? 'pricing')
  and details->'optionGroups'->0->'options'->0->>'label' = 'Mini (800g)'
  and details->'optionGroups'->0->'options'->0->>'extraCents' = '1990'
  and details->'optionGroups'->0->'options'->1->>'extraCents' = '4000'
  and details->'optionGroups'->0->'options'->2->>'extraCents' = '6000'
returning id, details->>'name' as name, details->>'price' as price, details->'variants' as variants;
