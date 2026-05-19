-- Top headlines for the bottom of each issue (brief + headline).
create table news_stories (
  id          uuid primary key default uuid_generate_v4(),
  trade_date  date not null references issues(trade_date) on delete cascade,
  sort_rank   integer not null default 0,
  headline    text not null,
  brief       text not null,
  source      text
);

create index news_stories_date_idx on news_stories(trade_date, sort_rank);

alter table news_stories enable row level security;

create policy "news_stories public read"
  on news_stories for select
  using (true);
