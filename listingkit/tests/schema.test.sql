\set QUIET on
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.com'), ('00000000-0000-4000-8000-00000000000b', 'b@example.com');

create function pg_temp.a() returns uuid language sql as $$ select '00000000-0000-4000-8000-00000000000a'::uuid $$;
create function pg_temp.b() returns uuid language sql as $$ select '00000000-0000-4000-8000-00000000000b'::uuid $$;
create function pg_temp.start(u uuid, l uuid default null, addr text default '1 Elm St', cap numeric default 25) returns jsonb language sql as
  $$ select public.start_generation(u, l, jsonb_build_object('address', addr), '{}', cap, 0.5, 5, 3, 20) $$;
create function pg_temp.finish(r jsonb, cost numeric default 0.1, kit jsonb default '{"v":1}') returns boolean language sql as
  $$ select public.finish_generation((r->>'generation_id')::uuid, cost, '{"address":"1 Elm St"}', '{}', kit) $$;
create function pg_temp.is(got anyelement, want anyelement, label text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAILED %: got %, wanted %', label, got, want; end if;
  raise notice 'ok: %', label;
end $$;
create function pg_temp.reset() returns void language sql as $$
  delete from public.generations; delete from public.charges; delete from public.listings;
  delete from public.purchases; delete from public.subscriptions $$;

do $$
declare r jsonb; r2 jsonb; l uuid; i int; n int; ok boolean;
begin
  -- Free listing, and giving it back when generation fails
  r := pg_temp.start(pg_temp.a());
  perform pg_temp.finish(r, 0, null);
  perform pg_temp.is((select count(*)::int from public.listings), 0, 'failed first generation removes the listing');
  r := pg_temp.start(pg_temp.a());
  perform pg_temp.is(r ? 'listing_id', true, 'free listing is available again after a failure');
  l := (r->>'listing_id')::uuid;
  perform pg_temp.is(pg_temp.start(pg_temp.a(), l)->>'error', 'in_progress', 'no parallel generations of one listing');
  perform pg_temp.is(pg_temp.finish(r), true, 'finish saves');
  perform pg_temp.is(pg_temp.finish(r), false, 'finishing twice does nothing');
  perform pg_temp.is(pg_temp.start(pg_temp.a())->>'error', 'payment_required', 'second listing needs payment');
  perform pg_temp.is(pg_temp.start(pg_temp.b(), l)->>'error', 'not_found', 'cannot regenerate another person''s listing');
  perform pg_temp.is(pg_temp.start(pg_temp.a(), l, '9 Oak Ave')->>'error', 'address_changed', 'a listing cannot switch homes');

  -- Three generations per listing; a failed regeneration keeps the old kit
  r := pg_temp.start(pg_temp.a(), l, '1 elm st.');
  perform pg_temp.is(r ? 'generation_id', true, 'punctuation in the address may change');
  perform pg_temp.finish(r, 0.2, null);
  perform pg_temp.is((select kit->>'v' from public.listings where id = l), '1', 'failed regeneration keeps the kit');
  perform pg_temp.finish(pg_temp.start(pg_temp.a(), l)); perform pg_temp.finish(pg_temp.start(pg_temp.a(), l));
  perform pg_temp.is(pg_temp.start(pg_temp.a(), l)->>'error', 'listing_limit', 'three generations per listing');

  -- Deleting does not restore the free listing
  delete from public.listings where id = l;
  perform pg_temp.is(pg_temp.start(pg_temp.a())->>'error', 'payment_required', 'deleting does not restore the free listing');

  -- Single credits
  insert into public.purchases (user_id, stripe_session_id) values (pg_temp.a(), 'cs_1');
  insert into public.purchases (user_id, stripe_session_id, refunded) values (pg_temp.a(), 'cs_2', true);
  perform pg_temp.finish(pg_temp.start(pg_temp.a()));
  perform pg_temp.is((select kind from public.charges where purchase_id is not null), 'single', 'credit is used');
  update public.generations set created_at = now() - interval '2 hours';
  perform pg_temp.is(pg_temp.start(pg_temp.a())->>'error', 'payment_required', 'credit works once, refunded credit never');

  -- Hourly limit
  perform pg_temp.reset();
  insert into public.subscriptions values (pg_temp.a(), 'sub_1', 'active', null, now() - interval '1 day', now() + interval '29 days');
  for i in 1..5 loop perform pg_temp.finish(pg_temp.start(pg_temp.a())); end loop;
  perform pg_temp.is(pg_temp.start(pg_temp.a())->>'error', 'rate_limited', 'five an hour');
  perform pg_temp.is(pg_temp.start(pg_temp.b()) ? 'listing_id', true, 'the limit is per person');

  -- Plan allowance: 1 free + 20 on the plan
  for i in 1..16 loop
    update public.generations set created_at = now() - interval '2 hours';
    r := pg_temp.start(pg_temp.a()); perform pg_temp.is(r->>'error', null::text, 'plan listing ' || i); perform pg_temp.finish(r);
  end loop;
  update public.generations set created_at = now() - interval '2 hours';
  perform pg_temp.is(pg_temp.start(pg_temp.a())->>'error', 'payment_required', 'plan stops at 20');
  update public.subscriptions set period_start = now(), period_end = now() + interval '30 days';
  update public.charges set created_at = now() - interval '1 day';
  perform pg_temp.is(pg_temp.start(pg_temp.a()) ? 'listing_id', true, 'a new period renews the plan');
  update public.subscriptions set status = 'past_due';
  perform pg_temp.is(pg_temp.start(pg_temp.a())->>'error', 'payment_required', 'an unpaid plan stops');

  -- Spending cap counts real cost plus reservations, this month only
  perform pg_temp.reset();
  insert into public.generations (reserved_usd, cost_usd, status) values (0.5, 24.4, 'done');
  r := pg_temp.start(pg_temp.a());
  perform pg_temp.is(r ? 'listing_id', true, 'under the cap');
  perform pg_temp.is(pg_temp.start(pg_temp.b())->>'error', 'budget', 'a pending reservation counts');
  perform pg_temp.finish(r, 0.11);
  perform pg_temp.is(pg_temp.start(pg_temp.b())->>'error', 'budget', 'over the cap for everyone');
  update public.generations set created_at = date_trunc('month', now() at time zone 'utc') at time zone 'utc' - interval '1 second';
  perform pg_temp.is(pg_temp.start(pg_temp.b()) ? 'listing_id', true, 'the cap resets monthly');

  -- A request that died partway
  update public.generations set created_at = now() - interval '11 minutes' where status = 'pending';
  perform pg_temp.is(pg_temp.start(pg_temp.b()) ? 'listing_id', true, 'an abandoned request gives the free listing back');
end $$;

-- Access rules, as signed-in person A
select pg_temp.reset();
select pg_temp.finish(pg_temp.start(pg_temp.a())), pg_temp.finish(pg_temp.start(pg_temp.b())) \g /dev/null
create temp table ids as select user_id, id from public.listings; grant select on ids to authenticated;
create function pg_temp.denied(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when insufficient_privilege then raise notice 'ok: %', label; return; end;
  raise exception 'FAILED: % was allowed', label;
end $$;
set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a"}';
set role authenticated;
do $$
declare n int; mine uuid := (select id from ids where user_id = pg_temp.a()); theirs uuid := (select id from ids where user_id = pg_temp.b());
begin
  perform pg_temp.is((select count(*)::int from public.listings), 1, 'sees only own listings');
  update public.listings set kit = '{"v":2}'; get diagnostics n = row_count;
  perform pg_temp.is(n, 1, 'edits only own listings');
  delete from public.listings where id = theirs; get diagnostics n = row_count;
  perform pg_temp.is(n, 0, 'cannot delete another person''s listing');
  perform pg_temp.is(public.my_allowance(20), '{"free_left":false,"credits":0,"plan":null}'::jsonb, 'allowance');
  perform pg_temp.denied('update public.listings set facts = ''{}''', 'cannot change facts directly');
  perform pg_temp.denied('delete from public.charges', 'cannot erase charges');
  perform pg_temp.denied('insert into public.purchases (user_id, stripe_session_id) values (auth.uid(), ''x'')', 'cannot add credits');
  perform pg_temp.denied('insert into public.subscriptions values (auth.uid(), ''x'', ''active'', null, now(), now())', 'cannot add a plan');
  perform pg_temp.denied('select * from public.customers', 'cannot read Stripe customer IDs');
  perform pg_temp.denied('select public.start_generation(auth.uid(), null, ''{}'', ''{}'', 999, 0, 99, 99, 99)', 'cannot call start_generation');
  perform pg_temp.denied('select public.finish_generation(null, 0, null, null, null)', 'cannot call finish_generation');
  perform pg_temp.denied('select public.release_listing(null)', 'cannot call release_listing');
  insert into storage.objects (bucket_id, name) values ('photos', auth.uid() || '/' || mine || '/0.jpg');
  perform pg_temp.denied(format('insert into storage.objects (bucket_id, name) values (''photos'', %L)', auth.uid() || '/' || mine || '/8.jpg'), 'no more than eight photos');
  perform pg_temp.denied(format('insert into storage.objects (bucket_id, name) values (''photos'', %L)', pg_temp.b() || '/' || theirs || '/0.jpg'), 'no photos in another folder');
  perform pg_temp.denied(format('insert into storage.objects (bucket_id, name) values (''photos'', %L)', auth.uid() || '/' || theirs || '/0.jpg'), 'no photos on another listing');
end $$;
reset role; set request.jwt.claims = '';
set role anon;
select pg_temp.denied('select * from public.listings', 'signed-out visitors see nothing') \g /dev/null
