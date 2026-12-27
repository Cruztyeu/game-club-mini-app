create extension if not exists pgcrypto;

create table if not exists public.player_profiles (
  telegram_id text primary key,
  username text,
  first_name text not null,
  last_name text,
  photo_url text,
  balance bigint not null default 10000 check (balance >= 0),
  games_played integer not null default 0 check (games_played >= 0),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  total_won bigint not null default 0 check (total_won >= 0),
  total_lost bigint not null default 0 check (total_lost >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.game_rooms (
  id uuid primary key default gen_random_uuid(),
  game_type text not null check (game_type in ('backgammon-long', 'backgammon-short', 'durak')),
  stake bigint not null check (stake between 10 and 1000000),
  host_id text not null references public.player_profiles(telegram_id),
  host_username text,
  host_first_name text not null,
  host_photo_url text,
  guest_id text references public.player_profiles(telegram_id),
  guest_username text,
  guest_first_name text,
  guest_photo_url text,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (guest_id is null or guest_id <> host_id)
);

create index if not exists game_rooms_waiting_created_idx
  on public.game_rooms (created_at desc)
  where status = 'waiting';

alter table public.player_profiles enable row level security;
alter table public.game_rooms enable row level security;

revoke all on public.player_profiles from anon, authenticated;
revoke all on public.game_rooms from anon, authenticated;
grant all on public.player_profiles to service_role;
grant all on public.game_rooms to service_role;

create or replace function public.upsert_telegram_profile(
  p_telegram_id text,
  p_username text,
  p_first_name text,
  p_last_name text,
  p_photo_url text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.player_profiles;
begin
  insert into public.player_profiles (telegram_id, username, first_name, last_name, photo_url)
  values (p_telegram_id, p_username, p_first_name, p_last_name, p_photo_url)
  on conflict (telegram_id) do update
    set username = excluded.username,
        first_name = excluded.first_name,
        last_name = excluded.last_name,
        photo_url = excluded.photo_url,
        updated_at = now()
  returning * into result;

  return jsonb_build_object(
    'telegramId', result.telegram_id,
    'username', result.username,
    'firstName', result.first_name,
    'lastName', result.last_name,
    'photoUrl', result.photo_url,
    'balance', result.balance,
    'gamesPlayed', result.games_played,
    'wins', result.wins,
    'losses', result.losses,
    'totalWon', result.total_won,
    'totalLost', result.total_lost,
    'createdAt', result.created_at
  );
end;
$$;

create or replace function public.create_game_room(
  p_host_id text,
  p_game_type text,
  p_stake bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  host_profile public.player_profiles;
  new_room public.game_rooms;
begin
  if p_game_type not in ('backgammon-long', 'backgammon-short', 'durak') then
    raise exception 'Выберите доступную игру.' using errcode = '22023';
  end if;
  if p_stake < 10 or p_stake > 1000000 then
    raise exception 'Ставка должна быть от 10 до 1000000 игровых монет.' using errcode = '22023';
  end if;

  select * into host_profile from public.player_profiles
  where telegram_id = p_host_id for update;
  if not found then
    raise exception 'Профиль не найден. Перезапустите Mini App.' using errcode = 'P0002';
  end if;

  insert into public.game_rooms (
    game_type, stake, host_id, host_username, host_first_name, host_photo_url
  ) values (
    p_game_type, p_stake, host_profile.telegram_id,
    host_profile.username, host_profile.first_name, host_profile.photo_url
  ) returning * into new_room;

  return to_jsonb(new_room);
end;
$$;

create or replace function public.join_game_room(
  p_room_id uuid,
  p_guest_id text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  guest_profile public.player_profiles;
  target_room public.game_rooms;
begin
  select * into guest_profile from public.player_profiles
  where telegram_id = p_guest_id for update;
  if not found then
    raise exception 'Профиль не найден. Перезапустите Mini App.' using errcode = 'P0002';
  end if;

  select * into target_room from public.game_rooms
  where id = p_room_id for update;
  if not found or target_room.status <> 'waiting' then
    raise exception 'Комната уже занята или закрыта.' using errcode = 'P0002';
  end if;
  if target_room.host_id = p_guest_id then
    raise exception 'Нельзя подключиться к собственной комнате.' using errcode = '22023';
  end if;

  update public.game_rooms set
    guest_id = guest_profile.telegram_id,
    guest_username = guest_profile.username,
    guest_first_name = guest_profile.first_name,
    guest_photo_url = guest_profile.photo_url,
    status = 'playing',
    updated_at = now()
  where id = p_room_id returning * into target_room;

  return to_jsonb(target_room);
end;
$$;

create or replace function public.cancel_game_room(
  p_room_id uuid,
  p_host_id text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_room public.game_rooms;
begin
  select * into target_room from public.game_rooms
  where id = p_room_id for update;
  if not found or target_room.host_id <> p_host_id then
    raise exception 'Комната не найдена.' using errcode = 'P0002';
  end if;
  if target_room.status <> 'waiting' then
    raise exception 'Нельзя закрыть комнату после подключения соперника.' using errcode = '22023';
  end if;

  update public.game_rooms set status = 'cancelled', updated_at = now()
  where id = p_room_id returning * into target_room;
  return to_jsonb(target_room);
end;
$$;

revoke all on function public.upsert_telegram_profile(text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.create_game_room(text, text, bigint) from public, anon, authenticated;
revoke all on function public.join_game_room(uuid, text) from public, anon, authenticated;
revoke all on function public.cancel_game_room(uuid, text) from public, anon, authenticated;
grant execute on function public.upsert_telegram_profile(text, text, text, text, text) to service_role;
grant execute on function public.create_game_room(text, text, bigint) to service_role;
grant execute on function public.join_game_room(uuid, text) to service_role;
grant execute on function public.cancel_game_room(uuid, text) to service_role;
