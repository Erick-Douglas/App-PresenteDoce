-- Explicit base-price group; default extra pricing remains backward compatible.
begin;
set local lock_timeout='5s';
create or replace function presente_doce_private.valid_option_groups(groups jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare g jsonb;o jsonb;ids text[]:='{}';all_options text[]:='{}';names text[];lim record;
begin
 if jsonb_typeof(groups) is distinct from 'array' or jsonb_array_length(groups)>10 then return false;end if;
 if (select count(*) from jsonb_array_elements(groups) v where v->>'pricing'='base')>1 then return false;end if;
 for g in select value from jsonb_array_elements(groups) loop
  if jsonb_typeof(g) is distinct from 'object' or coalesce(g->>'id','') !~ '^[a-f0-9-]{36}$' or g->>'id'=any(ids)
   or length(btrim(coalesce(g->>'title',''))) not between 1 and 80 or jsonb_typeof(g->'options') is distinct from 'array'
   or jsonb_array_length(g->'options') not between 1 and 30 or coalesce(g->>'min','') !~ '^[0-9]{1,2}$' or coalesce(g->>'max','') !~ '^[0-9]{1,2}$'
   or (g->>'min')::int>(g->>'max')::int or (g->>'max')::int not between 1 and jsonb_array_length(g->'options')
   or (g ? 'legacyKey' and g->>'legacyKey' not in('variant','massa','recheios','flavors')) then return false;end if;
  if (g ? 'pricing' and (jsonb_typeof(g->'pricing') is distinct from 'string' or g->>'pricing' not in('base','extra')))
   or (g->>'pricing'='base' and ((g->>'min')::int<>1 or (g->>'max')::int<>1)) then return false;end if;
  perform (g->>'id')::uuid;ids:=array_append(ids,g->>'id');names:='{}';
  for o in select value from jsonb_array_elements(g->'options') loop
   if coalesce(o->>'id','') !~ '^[a-f0-9-]{36}$' or o->>'id'=any(ids) or length(btrim(coalesce(o->>'label',''))) not between 1 and 80
    or lower(btrim(o->>'label'))=any(names) or coalesce(o->>'extraCents','') !~ '^[0-9]{1,7}$' then return false;end if;
   perform (o->>'id')::uuid;ids:=array_append(ids,o->>'id');all_options:=array_append(all_options,o->>'id');names:=array_append(names,lower(btrim(o->>'label')));
  end loop;
 end loop;
 for g in select value from jsonb_array_elements(groups) loop
  if g ? 'maxByOption' then
   if jsonb_typeof(g->'maxByOption')<>'object' then return false;end if;
   for lim in select * from jsonb_each_text(g->'maxByOption') loop
    if not lim.key=any(all_options) or lim.value !~ '^[0-9]{1,2}$' or lim.value::int<(g->>'min')::int or lim.value::int>(g->>'max')::int then return false;end if;
   end loop;
  end if;
 end loop;
 return true;
exception when others then return false;
end $$;

create or replace function presente_doce_private.resolve_product_options(groups jsonb,configuration jsonb,p_variant text) returns jsonb language plpgsql immutable set search_path='' as $$
declare base_cents bigint:=null;g jsonb;o jsonb;chosen jsonb;selections jsonb:=coalesce(configuration->'selections','{}');labels jsonb:='[]';options_labels jsonb;extra bigint:=0;group_extra bigint;max_choices integer;variant_label text:='';r record;
begin
 if not presente_doce_private.valid_option_groups(groups) or jsonb_typeof(selections) is distinct from 'object' then raise exception 'Personalização inválida.';end if;
 if exists(select 1 from jsonb_object_keys(selections) k where not exists(select 1 from jsonb_array_elements(groups) available_group where available_group->>'id'=k)) then raise exception 'Um grupo de opções já não existe.';end if;
 -- Older clients may still send legacy labels; map only explicitly marked stored groups.
 if not configuration ? 'selections' then
  for g in select value from jsonb_array_elements(groups) loop
   select coalesce(jsonb_agg(opt->'id'),'[]') into chosen from jsonb_array_elements(g->'options') opt where
    case g->>'legacyKey' when 'variant' then opt->>'label'=p_variant when 'massa' then opt->>'label'=configuration->>'massa'
     when 'recheios' then opt->>'label' in(configuration->>'recheio1',configuration->>'recheio2')
     when 'flavors' then coalesce(configuration->'selectedFlavors','[]') ? (opt->>'label') else false end;
   selections:=jsonb_set(selections,array[g->>'id'],chosen);
  end loop;
 end if;
 for g in select value from jsonb_array_elements(groups) loop
  chosen:=coalesce(selections->(g->>'id'),'[]');max_choices:=(g->>'max')::int;
  if jsonb_typeof(chosen) is distinct from 'array' then raise exception 'Opções inválidas em %.',g->>'title';end if;
  if g ? 'maxByOption' then
   for r in select * from jsonb_each_text(g->'maxByOption') loop
    if exists(select 1 from jsonb_each(selections) s cross join lateral jsonb_array_elements_text(s.value) v where v=r.key) then max_choices:=least(max_choices,r.value::int);end if;
   end loop;
  end if;
  if jsonb_array_length(chosen)<(g->>'min')::int or jsonb_array_length(chosen)>max_choices then raise exception 'Escolha entre % e % em %.',g->>'min',max_choices,g->>'title';end if;
  if (select count(*) from jsonb_array_elements_text(chosen))<>(select count(distinct value) from jsonb_array_elements_text(chosen)) or exists(select 1 from jsonb_array_elements_text(chosen) picked where not exists(select 1 from jsonb_array_elements(g->'options') available_option where available_option->>'id'=picked)) then raise exception 'Uma opção de % já não está disponível.',g->>'title';end if;
  options_labels:='[]';group_extra:=0;
  for o in select value from jsonb_array_elements(g->'options') loop
   if chosen ? (o->>'id') then
    group_extra:=group_extra+(o->>'extraCents')::bigint;options_labels:=options_labels||jsonb_build_array(jsonb_build_object('label',o->>'label','extraCents',(o->>'extraCents')::int));
    if g->>'legacyKey'='variant' or g->>'pricing'='base' then variant_label:=o->>'label';end if;
   end if;
  end loop;
  if jsonb_array_length(options_labels)>0 then labels:=labels||jsonb_build_array(jsonb_build_object('title',g->>'title','pricing',coalesce(g->>'pricing','extra'),'options',options_labels));end if;
  if g->>'pricing'='base' then base_cents:=group_extra;else extra:=extra+group_extra;end if;
 end loop;
 return jsonb_build_object('base_cents',base_cents,'extra_cents',extra,'labels',labels,'selections',selections,'variant',variant_label);
end $$;

create or replace function presente_doce_private.sync_product_options() returns trigger language plpgsql security definer set search_path='' as $$
declare base_group jsonb;
begin
 if new.details->>'optionGroupsMode'='category' then
  new.details:=new.details||jsonb_build_object('optionGroups',coalesce((select c.option_groups from public.catalog_categories c where c.store_id=new.store_id and c.name=new.details->>'category'),'[]'));
 end if;
 if new.details ? 'optionGroups' and not presente_doce_private.valid_option_groups(new.details->'optionGroups') then raise exception 'Confira os títulos, opções, preços e limites dos grupos.' using errcode='22023';end if;
 if new.details ? 'optionGroupsMode' and new.details->>'optionGroupsMode' not in('category','product') then raise exception 'Origem dos grupos inválida.';end if;
 select g into base_group from jsonb_array_elements(coalesce(new.details->'optionGroups','[]')) g where g->>'pricing'='base';
 if base_group is not null then
  new.details:=new.details||jsonb_build_object('price',round((base_group->'options'->0->>'extraCents')::numeric/100,2),'variants',
   (select jsonb_agg(coalesce((select v from jsonb_array_elements(coalesce(new.details->'variants','[]')) v where v->>'label'=o->>'label' limit 1),'{}'::jsonb)||jsonb_build_object('label',o->>'label','price',round((o->>'extraCents')::numeric/100,2)) order by ord)
    from jsonb_array_elements(base_group->'options') with ordinality as e(o,ord)));
 end if;
 return new;
end $$;

CREATE OR REPLACE FUNCTION presente_doce_private.create_order(p_store uuid, p_payload jsonb, p_manual boolean, p_client text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare delivery_at_value timestamptz;delivery_time_value text;notice_hours integer;resolved_options jsonb;item_configuration jsonb;config jsonb;store public.stores;old public.orders;o public.orders;line jsonb;product public.catalog_products;variant jsonb;
 recipe_id uuid;cake_option jsonb;choice_field text;label text;cid uuid;day date;today date;unit bigint;total bigint:=0;fee integer:=0;v_delivery_pending boolean:=false;units integer:=0;qty integer;mode text;option_key text;
 v_order_id uuid:=gen_random_uuid();key uuid;fingerprint text;quote boolean;customer jsonb;bucket text;hits integer;cost bigint;recipe jsonb; buyer uuid; normalized_phone text; structured_address jsonb; mvp boolean;
begin
 if p_manual and (p_store<>presente_doce_private.require_store_write()) then raise exception 'Loja inválida.';end if;
 select * into strict store from public.stores where id=p_store;
 if not p_manual and (not store.visible or not exists(select 1 from public.store_entitlements where store_id=p_store and
  (status='internal' or (status in('trial','active') and (expires_at is null or expires_at>now()))))) then raise exception 'A loja não está a receber encomendas.';end if;
 if jsonb_typeof(p_payload)<>'object' or pg_column_size(p_payload)>32768 or jsonb_typeof(p_payload->'items') is distinct from 'array'
 or jsonb_array_length(p_payload->'items') not between 1 and 50 then raise exception 'Confira os itens da encomenda.';end if;
 mvp:=not p_manual and coalesce(p_payload->>'checkout_version','')='mvp-2811';
 if mvp then buyer:=nullif(p_payload->>'verified_buyer','')::uuid;end if;
 key:=(p_payload->>'idempotency_key')::uuid;fingerprint:=encode(sha256(convert_to(p_payload::text,'UTF8')),'hex');
 if key is null then raise exception 'Identificação da tentativa em falta.';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_store::text||key::text,1));
 select * into old from public.orders where store_id=p_store and idempotency_key=key;
 if found then if old.payload_hash<>fingerprint then raise exception 'Esta tentativa já contém outro pedido.';end if;
 return jsonb_build_object('id',old.id,'reference',old.reference,'total_cents',old.total_cents,'deposit_cents',old.deposit_cents,'status',old.status,'currency',old.currency,'delivery_cents',old.delivery_cents,'delivery_pending',old.delivery_pending);end if;
 select settings into strict config from public.store_settings where store_id=p_store;
 if not p_manual and coalesce(config->>'whatsapp','') !~ '^[+0-9 ()-]{6,30}$' then raise exception 'A loja ainda precisa configurar o contato para encomendas.';end if;
 today:=(now() at time zone store.timezone)::date;day:=(p_payload->>'delivery_date')::date;
 if day is null or day<today or day>today+366 then raise exception 'Escolha uma data válida no próximo ano.';end if;
 delivery_time_value:=p_payload->>'delivery_time';
 if delivery_time_value is not null and delivery_time_value !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Escolha um horário válido.';end if;
 if mvp or coalesce((config->>'preorder_only')::boolean,false) then
  if delivery_time_value is null then raise exception 'Atualize a aplicação e escolha a data e o horário no checkout.';end if;
  delivery_at_value:=(day::text||' '||delivery_time_value)::timestamp at time zone store.timezone;
  notice_hours:=case when mvp then 0 else greatest(48,coalesce((config->>'min_notice_hours')::integer,48)) end;
  if delivery_at_value<now()+make_interval(hours=>notice_hours) then
   if mvp then raise exception 'Escolha uma data e um horário futuros.';end if;
   raise exception 'Escolha data e horário com pelo menos % horas de antecedência.',notice_hours;
  end if;
 elsif delivery_time_value is not null then delivery_at_value:=(day::text||' '||delivery_time_value)::timestamp at time zone store.timezone;
 end if;
 if coalesce(p_payload->>'fulfillment','') not in('pickup','delivery') then raise exception 'Escolha recolha ou entrega.';end if;
 if p_payload->>'fulfillment'='delivery' then
  if not coalesce((config->>'delivery_enabled')::boolean,false) then raise exception 'A entrega não está disponível.';end if;
  if length(btrim(coalesce(p_payload->'customer'->>'address','')))<5 then raise exception 'Informe a morada para entrega.';end if;
  if mvp then
   structured_address:=p_payload->'customer'->'delivery_address';
   if jsonb_typeof(structured_address) is distinct from 'object' or exists(
    select 1 from unnest(array['street','number','postal_code','city']) field
    where nullif(btrim(structured_address->>field),'') is null) then raise exception 'Complete a morada de entrega.';end if;
  end if;
  fee:=coalesce((config->>'delivery_fee_cents')::integer,0);v_delivery_pending:=config->'delivery_fee_cents'='null'::jsonb;
 end if;
 customer:=p_payload->'customer';
 if nullif(customer->>'birth_date','') is not null then
  if (customer->>'birth_date') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or (customer->>'birth_date')::date>today then raise exception 'Confira a data de nascimento.';end if;
 end if;
 if length(btrim(coalesce(customer->>'name',''))) not between 1 and 100 or coalesce(customer->>'phone','') !~ '^[+0-9 ()-]{6,30}$'
 or length(coalesce(customer->>'email',''))>254 or length(coalesce(customer->>'address',''))>500 or length(coalesce(p_payload->>'notes',''))>2000 then raise exception 'Confira nome, telefone, morada e observações.';end if;
 quote:=p_manual and coalesce(p_payload->>'kind','order')='quote';
 if nullif(p_payload->>'customer_id','') is not null and p_manual then
  cid:=(p_payload->>'customer_id')::uuid;
  if not exists(select 1 from public.customers where store_id=p_store and id=cid) then raise exception 'Cliente não encontrado nesta loja.';end if;
 else
  if mvp then
   normalized_phone:=regexp_replace(customer->>'phone','[^0-9]','','g');
   if normalized_phone !~ '^[0-9]{9,15}$' then raise exception 'Confira o número de WhatsApp.';end if;
   perform pg_advisory_xact_lock(hashtextextended(p_store::text||coalesce(buyer::text,normalized_phone),2));
   if buyer is not null then
    select id into cid from public.customers where store_id=p_store and auth_user_id=buyer;
   else
    select id into cid from public.customers where store_id=p_store and auth_user_id is null and not archived
     and regexp_replace(phone,'[^0-9]','','g')=normalized_phone order by updated_at,id limit 1;
   end if;
  end if;
  if cid is null then
   insert into public.customers(store_id,name,phone,email,address,birth_date,auth_user_id)
    values(p_store,btrim(customer->>'name'),customer->>'phone',coalesce(customer->>'email',''),coalesce(customer->>'address',''),nullif(customer->>'birth_date','')::date,buyer)
    returning customers.id into cid;
  end if;
 end if;
 insert into public.orders(id,store_id,customer_id,kind,status,delivery_date,delivery_time,delivery_at,fulfillment,customer_snapshot,notes,total_cents,deposit_cents,currency,idempotency_key,payload_hash,hold_until,buyer_user_id)
 values(v_order_id,p_store,cid,case when quote then 'quote' else 'order' end,case when quote then 'draft' when p_manual then 'confirmed' else 'pending' end,
 day,delivery_time_value,delivery_at_value,p_payload->>'fulfillment',case when mvp then customer - 'birth_date' else customer end,coalesce(p_payload->>'notes',''),0,0,store.currency,key,fingerprint,case when not p_manual then now()+interval '30 minutes' end,buyer);
 for line in select value from jsonb_array_elements(p_payload->'items') loop
  qty:=(line->>'quantity')::integer;mode:=coalesce(line->>'mode','preorder');option_key:=coalesce(line->>'variant','');
  if qty is null or qty not between 1 and 1000 or mode not in('ready','preorder') then raise exception 'Quantidade ou modalidade inválida.';end if;
  select * into product from public.catalog_products where store_id=p_store and id=line->>'product_id';
  if not found or (not p_manual and not product.published) then raise exception 'Um produto já não está disponível.';end if;
  if coalesce((config->>'preorder_only')::boolean,false) and mode<>'preorder' then raise exception 'A loja trabalha apenas por encomenda. A pronta entrega está desativada.';end if;
  if not coalesce((config->>'preorder_only')::boolean,false) and not coalesce(product.details->'saleModes','["preorder"]'::jsonb) ? mode then raise exception 'Esta modalidade não está disponível para o produto.';end if;
  if mode='ready' and day<>today then raise exception 'Pronta entrega é para hoje. Separe os pedidos por modalidade/data.';end if;
  if not p_manual and not mvp and mode='preorder' and day<today+coalesce((config->>'lead_days')::integer,1) then raise exception 'A data não respeita a antecedência da loja.';end if;
  item_configuration:=coalesce(line->'configuration','{}');
  if jsonb_typeof(item_configuration)<>'object' or pg_column_size(item_configuration)>16384 then raise exception 'Personalização inválida.';end if;
  if product.details ? 'optionGroups' then
   resolved_options:=presente_doce_private.resolve_product_options(product.details->'optionGroups',item_configuration,option_key);
   unit:=coalesce((resolved_options->>'base_cents')::bigint,round((product.details->>'price')::numeric*100)::bigint)+(resolved_options->>'extra_cents')::bigint;
   option_key:=resolved_options->>'variant';
   item_configuration:=jsonb_build_object('selections',resolved_options->'selections','option_labels',resolved_options->'labels','observations',coalesce(item_configuration->>'observations',''));
  else
  if jsonb_array_length(coalesce(product.details->'variants','[]'))>0 then
   select v into variant from jsonb_array_elements(product.details->'variants') v where v->>'label'=option_key;
   if variant is null then raise exception 'Escolha uma opção válida do produto.';end if;
   unit:=round((variant->>'price')::numeric*100);
  else if option_key<>'' then raise exception 'Opção de produto inválida.';end if;unit:=round((product.details->>'price')::numeric*100);end if;
  if jsonb_typeof(coalesce(line->'configuration','{}'))<>'object' or pg_column_size(coalesce(line->'configuration','{}'))>4096 then raise exception 'Personalização inválida.';end if;
  if product.details->>'orderMode'='cake' then
   foreach choice_field in array array['massa','recheio1','recheio2'] loop
    label:=coalesce(line->'configuration'->>choice_field,'');
    if label='' and choice_field='recheio2' then continue;end if;
    select v into cake_option from jsonb_array_elements(config->case when choice_field='massa' then 'cake_masses' else 'cake_fillings' end) v
     where case when jsonb_typeof(v)='string' then v#>>'{}' else v->>'label' end=label;
    if cake_option is null then raise exception 'Selecione uma massa e recheio disponíveis.';end if;
    if choice_field<>'recheio2' or label is distinct from line->'configuration'->>'recheio1' then unit:=unit+coalesce((cake_option->>'extra_cents')::integer,0);end if;
   end loop;
  end if;
  if product.details ? 'flavors' and line->'configuration' ? 'selectedFlavors' then
   if jsonb_typeof(line->'configuration'->'selectedFlavors')<>'array'
   or jsonb_array_length(line->'configuration'->'selectedFlavors')>coalesce((variant->>'maxFlavors')::integer,100)
   or exists(select 1 from jsonb_array_elements_text(line->'configuration'->'selectedFlavors') f where not product.details->'flavors' ? f) then raise exception 'Confira os sabores selecionados.';end if;
  end if;
  end if;
  if mvp and line ? 'expected_unit_cents' and (line->>'expected_unit_cents')::bigint<>unit then
   raise exception 'O preço de um produto mudou. Reveja a sacola antes de tentar novamente.' using errcode='PT409';
  end if;
  if mvp and line->'configuration' ? 'references' then
   if coalesce((product.details->>'referenceStep')::boolean,false) is not true then raise exception 'Este produto não aceita referências.';end if;
   item_configuration:=item_configuration||jsonb_build_object('references',line->'configuration'->'references');
  end if;
  if unit<=0 then raise exception 'Um produto está sem preço de venda válido.';end if;
  cost:=null;
  select r.id,r.recipe into recipe_id,recipe from public.pricing_recipes r where r.store_id=p_store and r.product_id=product.id
   and coalesce(r.recipe->>'variant','')=option_key order by r.updated_at desc limit 1;
  if recipe is not null then
   cost:=round(presente_doce_private.recipe_cost(p_store,recipe_id)/replace(recipe->>'yieldCount',',','.')::numeric*100);
  end if;
  insert into public.order_items(store_id,order_id,product_id,option_key,quantity,mode,unit_cents,unit_cost_cents,snapshot,configuration)
   values(p_store,v_order_id,product.id,option_key,qty,mode,unit,cost,jsonb_build_object('name',product.details->'name','image',product.details->'image','category',product.details->'category'),item_configuration);
  total:=total+unit*qty;if mode='preorder' then units:=units+qty*coalesce((product.details->>'capacityUnits')::integer,1);end if;
 end loop;
 total:=total+fee;
 update public.orders set total_cents=total,delivery_cents=fee,delivery_pending=v_delivery_pending,deposit_percent=(config->>'deposit_percent')::integer,deposit_cents=round(total*coalesce((config->>'deposit_percent')::numeric,50)/100),
 capacity_units=units where orders.id=v_order_id returning * into o;
 perform presente_doce_private.expire_holds(p_store);
 if not quote then perform presente_doce_private.reserve_order(v_order_id);end if;
 insert into public.audit_events(store_id,actor,action,entity_id) values(p_store,auth.uid(),'order.create',v_order_id::text);
 select * into o from public.orders where id=v_order_id; return jsonb_build_object('version',o.version,'id',v_order_id,'reference',o.reference,'total_cents',total,'deposit_cents',o.deposit_cents,'status',o.status,'currency',o.currency,'delivery_cents',o.delivery_cents,'delivery_pending',o.delivery_pending);
end $function$
;

-- Correct the one catalog entry confirmed by Erick; preserve IDs/options and historical orders.
do $repair$
declare d jsonb;g jsonb;
begin
 select details into d from public.catalog_products where store_id='11111111-1111-4111-a111-111111111111' and id='bt-1' for update;
 if d->'optionGroups'->0->>'legacyKey'='variant' and d->'optionGroups'->0->'options'->0->>'label'='Mini (800g)' and coalesce(d->'optionGroups'->0->>'pricing','extra')<>'base' then
  if (d->>'price')::numeric<>19.99 or d->'optionGroups'->0->'options'->0->>'extraCents'<>'1990' or d->'optionGroups'->0->'options'->1->>'extraCents'<>'4500' then raise exception 'O catálogo mudou; rever correção de preço antes de aplicar.';end if;
  g:=jsonb_set(d->'optionGroups'->0,'{pricing}','"base"'::jsonb);
  update public.catalog_products set details=jsonb_set(d,'{optionGroups,0}',g) where store_id='11111111-1111-4111-a111-111111111111' and id='bt-1';
 end if;
end $repair$;
commit;
