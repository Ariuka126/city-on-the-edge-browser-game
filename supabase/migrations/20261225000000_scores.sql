-- The leaderboard. Players can only read it. Only the server (supabase/functions/score) can write to it.

-- One row per player per board. The board is 'best' for all time, or a date like '2027-01-31' for that day's challenge.
create table public.scores (
  board  text        not null check (board = 'best' or board ~ '^\d{4}-\d{2}-\d{2}$'),
  id     text        not null check (id ~ '^[0-9a-f]{16}$'),          -- made from the player's secret key, but does not reveal it
  name   text        not null check (char_length(name) between 1 and 14),
  score  integer     not null check (score between 1 and 9999999),
  day    text        not null check (day ~ '^[a-z]{1,20}$'),          -- which kind of day was played, like 'winter'
  at     timestamptz not null default now(),                          -- when this score was reached. On a tie, the earlier one comes first
  hidden boolean     not null default false,                          -- set to true to take a row off the board
  primary key (board, id)
);
create index scores_order on public.scores (board, score desc, at);

-- Counts recent requests, so nobody can flood the board. 'ip:...' is a scrambled internet address, 'id:...' is a player,
-- and 'all' is everyone together.
create table public.score_limits (
  who   text        primary key,
  posts integer     not null default 1,
  since timestamptz not null default now()
);
create index score_limits_since on public.score_limits (since);

-- Who may do what. Supabase gives everyone broad rights on new tables, so take them away first.
alter table public.scores enable row level security;
alter table public.score_limits enable row level security;
revoke all on public.scores, public.score_limits from public, anon, authenticated;
grant select (board, id, name, score, day, at) on public.scores to anon, authenticated;   -- every column except hidden
grant select, insert, update, delete on public.scores, public.score_limits to service_role;
create policy "Anyone can read rows that are not hidden" on public.scores for select to anon, authenticated using (not hidden);
create policy "Players never see this table" on public.score_limits for all to anon, authenticated using (false) with check (false);

-- Counts one request from an internet address. Answers false after 200 in an hour, or after 3000 in an hour from everyone.
-- Many phones in Mongolia share one address, so the first limit is loose. The game sends a refused score again later.
create function public.score_gate(p_ip text) returns boolean
language plpgsql set search_path = '' as $$
declare
  v_who   text;
  v_posts integer;
begin
  foreach v_who in array array['ip:' || p_ip, 'all'] loop
    insert into public.score_limits as l (who) values (v_who)
    on conflict (who) do update set
      posts = case when l.since <= now() - interval '1 hour' then 1 else l.posts + 1 end,
      since = case when l.since <= now() - interval '1 hour' then now() else l.since end
    returning l.posts into v_posts;
    if v_posts > (case v_who when 'all' then 3000 else 200 end) then return false; end if;   -- a flooding address stops here, so it can't use up everyone's share
  end loop;

  -- Forget anything older than a day. "skip locked" means two requests never wait for each other here.
  delete from public.score_limits l where l.who in (
    select o.who from public.score_limits o where o.since < now() - interval '1 day' for update skip locked);
  return true;
end $$;

-- Saves a round the server has already checked, and answers with the player's place on each board.
-- Without a score it only changes the player's name. Answers null if the player's last round was under 20 seconds ago.
create function public.score_save(p_id text, p_name text, p_score integer default null, p_day text default null, p_date text default null)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_board  text;
  v_mine   public.scores;
  v_place  jsonb;
  v_answer jsonb := '{}';
begin
  if p_score is not null then
    insert into public.score_limits as l (who) values ('id:' || p_id)
    on conflict (who) do update set since = now() where l.since <= now() - interval '20 seconds';
    if not found then return null; end if;
  end if;

  update public.scores s set name = p_name where s.id = p_id;
  if p_score is null then return v_answer; end if;

  foreach v_board in array array_remove(array['best', p_date], null) loop
    -- A better score replaces the old one, a lower one changes nothing. A hidden row stays hidden,
    -- and a player whose all-time row is hidden starts hidden on the daily boards too.
    insert into public.scores as s (board, id, name, score, day, hidden)
    values (v_board, p_id, p_name, p_score, p_day,
            exists (select 1 from public.scores b where b.board = 'best' and b.id = p_id and b.hidden))
    on conflict (board, id) do update set score = excluded.score, day = excluded.day, at = now()
      where excluded.score > s.score;

    select s.* into v_mine from public.scores s where s.board = v_board and s.id = p_id;
    select jsonb_build_object(
      'score', v_mine.score, 'day', v_mine.day,
      'rank', 1 + count(*) filter (where not s.hidden and s.score > v_mine.score),
      'of', count(*) filter (where not s.hidden or s.id = p_id))
    into v_place from public.scores s where s.board = v_board;
    v_answer := v_answer || jsonb_build_object(v_board, v_place);
  end loop;

  -- Daily boards are kept for 40 days.
  delete from public.scores s where (s.board, s.id) in (
    select o.board, o.id from public.scores o
    where o.board <> 'best' and o.board collate "C" < to_char(now() - interval '40 days', 'YYYY-MM-DD') for update skip locked);
  return v_answer;
end $$;

-- Functions are open to everyone by default. Only the server may use these.
revoke all on function public.score_gate(text), public.score_save(text, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.score_gate(text), public.score_save(text, text, integer, text, text) to service_role;
