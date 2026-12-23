-- ListingKit database. Paste this whole file into Supabase > SQL Editor and run it once.
--
-- People can read their own rows and edit only the text and photo list of their own
-- listings. Everything about money (free listing, plan, credits, limits, spend) is
-- changed only by the functions below, which only the server's secret key can call.

create table public.customers (
  user_id uuid primary key references auth.users on delete cascade,
  stripe_customer_id text unique not null
);

create table public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  stripe_subscription_id text unique not null,
  status text not null,
  cancels_at timestamptz,
  period_start timestamptz not null,
  period_end timestamptz not null
);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  stripe_session_id text unique not null,
  stripe_payment_intent_id text,
  refunded boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  facts jsonb not null,
  agent jsonb not null,
  kit jsonb,
  photos jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kit_size check (kit is null or length(kit::text) < 100000),
  constraint photos_size check (length(photos::text) < 5000)
);
create index on public.listings (user_id, updated_at desc);

-- One row per listing that was paid for, whether free, by plan or by purchase.
-- Deleting a listing keeps this row, so it doesn't give the allowance back.
create table public.charges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  listing_id uuid references public.listings on delete set null,
  kind text not null check (kind in ('free', 'plan', 'single')),
  purchase_id uuid unique references public.purchases on delete set null,
  created_at timestamptz not null default now()
);
create unique index one_free_listing on public.charges (user_id) where kind = 'free';

-- One row per Claude request. reserved_usd counts toward the cap until the real cost is known.
create table public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  listing_id uuid references public.listings on delete set null,
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  reserved_usd numeric(10, 4) not null,
  cost_usd numeric(10, 4),
  created_at timestamptz not null default now()
);
create index on public.generations (created_at);
create index on public.generations (listing_id);

-- Undo the charge for a listing whose first generation failed.
create function public.release_listing(p_listing uuid) returns void
language sql set search_path = '' as $$
  delete from public.charges c using public.listings l
    where c.listing_id = p_listing and l.id = p_listing and l.kit is null;
  delete from public.listings where id = p_listing and kit is null;
$$;

-- Check every limit and reserve budget, in one step. Returns {listing_id, generation_id} or {error}.
create function public.start_generation(
  p_user uuid, p_listing uuid, p_facts jsonb, p_agent jsonb,
  p_cap_usd numeric, p_reserve_usd numeric,
  p_per_hour int, p_per_listing int, p_per_period int
) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_listing uuid := p_listing;
  v_address text;
  v_kind text;
  v_purchase uuid;
  v_generation uuid;
  v_sub public.subscriptions;
  v_stale record;
begin
  -- One at a time, so parallel requests can't both take the last of an allowance.
  perform pg_advisory_xact_lock(hashtext('listingkit.start_generation'));

  -- Requests that died partway. Their reserved budget stays counted, to be safe.
  for v_stale in
    update public.generations set status = 'failed', cost_usd = reserved_usd
    where user_id = p_user and status = 'pending' and created_at < now() - interval '10 minutes'
    returning listing_id
  loop
    perform public.release_listing(v_stale.listing_id);
  end loop;

  -- Failures that cost nothing (such as an outage) don't count against the person.
  if (select count(*) from public.generations
      where user_id = p_user and created_at > now() - interval '1 hour'
        and (status <> 'failed' or cost_usd > 0)) >= p_per_hour then
    return jsonb_build_object('error', 'rate_limited');
  end if;

  if (select coalesce(sum(coalesce(cost_usd, reserved_usd)), 0) from public.generations
      where created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc')
      + p_reserve_usd > p_cap_usd then
    return jsonb_build_object('error', 'budget');
  end if;

  if p_listing is not null then
    select facts->>'address' into v_address from public.listings where id = p_listing and user_id = p_user;
    if not found then return jsonb_build_object('error', 'not_found'); end if;
    -- Otherwise one listing could be reused for several homes.
    if lower(regexp_replace(v_address, '[^[:alnum:]]', '', 'g'))
       <> lower(regexp_replace(p_facts->>'address', '[^[:alnum:]]', '', 'g')) then
      return jsonb_build_object('error', 'address_changed');
    end if;
    if exists (select 1 from public.generations where listing_id = p_listing and status = 'pending') then
      return jsonb_build_object('error', 'in_progress');
    end if;
    if (select count(*) from public.generations where listing_id = p_listing and status <> 'failed') >= p_per_listing then
      return jsonb_build_object('error', 'listing_limit');
    end if;
  else
    select * into v_sub from public.subscriptions
      where user_id = p_user and status in ('active', 'trialing') and period_end > now();
    if not exists (select 1 from public.charges where user_id = p_user and kind = 'free') then
      v_kind := 'free';
    elsif v_sub.user_id is not null and (
      select count(*) from public.charges
      where user_id = p_user and kind = 'plan' and created_at >= v_sub.period_start
    ) < p_per_period then
      v_kind := 'plan';
    else
      select p.id into v_purchase from public.purchases p
        where p.user_id = p_user and not p.refunded
          and not exists (select 1 from public.charges c where c.purchase_id = p.id)
        order by p.created_at limit 1;
      if v_purchase is null then return jsonb_build_object('error', 'payment_required'); end if;
      v_kind := 'single';
    end if;
    insert into public.listings (user_id, facts, agent) values (p_user, p_facts, p_agent) returning id into v_listing;
    insert into public.charges (user_id, listing_id, kind, purchase_id) values (p_user, v_listing, v_kind, v_purchase);
  end if;

  insert into public.generations (user_id, listing_id, reserved_usd)
    values (p_user, v_listing, p_reserve_usd) returning id into v_generation;
  return jsonb_build_object('listing_id', v_listing, 'generation_id', v_generation);
end;
$$;

-- Record the real cost, then save the kit, or give the listing back if p_kit is null.
create function public.finish_generation(
  p_generation uuid, p_cost_usd numeric, p_facts jsonb, p_agent jsonb, p_kit jsonb
) returns boolean
language plpgsql set search_path = '' as $$
declare v_listing uuid;
begin
  update public.generations
    set status = case when p_kit is null then 'failed' else 'done' end, cost_usd = p_cost_usd
    where id = p_generation and status = 'pending'
    returning listing_id into v_listing;
  if not found then return false; end if;
  if p_kit is null then
    perform public.release_listing(v_listing);
    return true;
  end if;
  update public.listings set facts = p_facts, agent = p_agent, kit = p_kit, updated_at = now() where id = v_listing;
  return found;
end;
$$;

-- What the account page shows. Runs as the signed-in person, so they only see their own rows.
create function public.my_allowance(p_per_period int) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'free_left', not exists (select 1 from public.charges where user_id = (select auth.uid()) and kind = 'free'),
    'credits', (select count(*) from public.purchases p where p.user_id = (select auth.uid()) and not p.refunded
                and not exists (select 1 from public.charges c where c.purchase_id = p.id)),
    'plan', (select jsonb_build_object(
        'status', s.status, 'cancels_at', s.cancels_at, 'period_end', s.period_end,
        'active', s.status in ('active', 'trialing') and s.period_end > now(),
        'left', greatest(0, p_per_period - (select count(*) from public.charges c
          where c.user_id = s.user_id and c.kind = 'plan' and c.created_at >= s.period_start)))
      from public.subscriptions s where s.user_id = (select auth.uid()))
  );
$$;

-- Access rules
alter table public.customers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.purchases enable row level security;
alter table public.listings enable row level security;
alter table public.charges enable row level security;
alter table public.generations enable row level security;

revoke all on public.customers, public.subscriptions, public.purchases, public.listings, public.charges, public.generations
  from anon, authenticated;
grant select on public.subscriptions, public.purchases, public.listings, public.charges, public.generations to authenticated;
grant update (kit, photos, updated_at) on public.listings to authenticated;
grant delete on public.listings to authenticated;
grant all on public.customers, public.subscriptions, public.purchases, public.listings, public.charges, public.generations
  to service_role;

create policy "own" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "own" on public.purchases for select to authenticated using (user_id = (select auth.uid()));
create policy "own" on public.charges for select to authenticated using (user_id = (select auth.uid()));
create policy "own" on public.generations for select to authenticated using (user_id = (select auth.uid()));
create policy "own read" on public.listings for select to authenticated using (user_id = (select auth.uid()));
create policy "own edit" on public.listings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own delete" on public.listings for delete to authenticated using (user_id = (select auth.uid()));

revoke execute on function public.release_listing, public.start_generation, public.finish_generation, public.my_allowance
  from public, anon, authenticated;
grant execute on function public.release_listing, public.start_generation, public.finish_generation to service_role;
grant execute on function public.my_allowance to authenticated;

-- Photos: a private bucket, at most eight JPEGs per listing, at <user>/<listing>/<0-7>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', false, 3145728, array['image/jpeg']);

create policy "own photos read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos add" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-7]\.jpg$'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.listings l where l.id::text = (storage.foldername(name))[2] and l.user_id = (select auth.uid()))
  );
