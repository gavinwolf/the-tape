-- ─────────────────────────────────────────────────────────────
-- Seed the instrument universe. This is the master list of
-- everything that appears in an issue. Add to it to expand
-- coverage; the ingest workers iterate by asset_class.
-- ─────────────────────────────────────────────────────────────

-- Equity indices
insert into instruments (symbol, display_name, asset_class, grouping, sort_order) values
  ('SPX',  'S&P 500',        'equity_index', 'us',  10),
  ('IXIC', 'Nasdaq Comp.',   'equity_index', 'us',  20),
  ('NDX',  'Nasdaq 100',     'equity_index', 'us',  30),
  ('DJI',  'Dow Jones',      'equity_index', 'us',  40),
  ('RUT',  'Russell 2000',   'equity_index', 'us',  50),
  ('MID',  'S&P MidCap',     'equity_index', 'us',  60),
  ('VIX',  'VIX',            'equity_index', 'us',  70);

-- S&P sectors (SPDR ETFs as proxies)
insert into instruments (symbol, display_name, asset_class, grouping, sort_order) values
  ('XLC', 'Communication Svcs', 'sector', 'spx', 10),
  ('XLK', 'Information Tech',   'sector', 'spx', 20),
  ('XLY', 'Consumer Discr.',    'sector', 'spx', 30),
  ('XLF', 'Financials',         'sector', 'spx', 40),
  ('XLI', 'Industrials',        'sector', 'spx', 50),
  ('XLB', 'Materials',          'sector', 'spx', 60),
  ('XLV', 'Health Care',        'sector', 'spx', 70),
  ('XLRE','Real Estate',        'sector', 'spx', 80),
  ('XLP', 'Cons. Staples',      'sector', 'spx', 90),
  ('XLU', 'Utilities',          'sector', 'spx', 100),
  ('XLE', 'Energy',             'sector', 'spx', 110);

-- Treasury curve (FRED series)
insert into instruments (symbol, display_name, asset_class, grouping, sort_order, meta) values
  ('DGS1MO', '1-mo Bill',  'treasury', 'curve', 10,  '{"source":"fred"}'),
  ('DGS3MO', '3-mo Bill',  'treasury', 'curve', 20,  '{"source":"fred"}'),
  ('DGS6MO', '6-mo Bill',  'treasury', 'curve', 30,  '{"source":"fred"}'),
  ('DGS1',   '1-yr Note',  'treasury', 'curve', 40,  '{"source":"fred"}'),
  ('DGS2',   '2-yr Note',  'treasury', 'curve', 50,  '{"source":"fred"}'),
  ('DGS5',   '5-yr Note',  'treasury', 'curve', 60,  '{"source":"fred"}'),
  ('DGS7',   '7-yr Note',  'treasury', 'curve', 70,  '{"source":"fred"}'),
  ('DGS10',  '10-yr Note', 'treasury', 'curve', 80,  '{"source":"fred"}'),
  ('DGS20',  '20-yr Bond', 'treasury', 'curve', 90,  '{"source":"fred"}'),
  ('DGS30',  '30-yr Bond', 'treasury', 'curve', 100, '{"source":"fred"}');

-- Credit spreads & rates indicators
insert into instruments (symbol, display_name, asset_class, grouping, sort_order, meta) values
  ('BAMLC0A0CM',  'IG OAS (bp)',    'credit_spread', 'oas', 10, '{"source":"fred","unit":"bp"}'),
  ('BAMLH0A0HYM2','HY OAS (bp)',    'credit_spread', 'oas', 20, '{"source":"fred","unit":"bp"}'),
  ('SOFR',        'SOFR (o/n)',     'credit_spread', 'rates', 30, '{"source":"fred"}'),
  ('T5YIE',       '5y Breakeven',   'credit_spread', 'inflation', 40, '{"source":"fred"}'),
  ('DFII10',      '10y Real',       'credit_spread', 'inflation', 50, '{"source":"fred"}');

-- FX majors
insert into instruments (symbol, display_name, asset_class, grouping, sort_order) values
  ('DXY',    'DXY',     'fx', 'major', 10),
  ('EURUSD', 'EUR/USD', 'fx', 'major', 20),
  ('USDJPY', 'USD/JPY', 'fx', 'major', 30),
  ('GBPUSD', 'GBP/USD', 'fx', 'major', 40),
  ('USDCNY', 'USD/CNY', 'fx', 'em',    50),
  ('USDMXN', 'USD/MXN', 'fx', 'em',    60),
  ('USDCHF', 'USD/CHF', 'fx', 'major', 70),
  ('AUDUSD', 'AUD/USD', 'fx', 'major', 80);

-- Commodities
insert into instruments (symbol, display_name, asset_class, grouping, sort_order) values
  ('CL',  'Crude WTI',     'commodity', 'energy',  10),
  ('BZ',  'Brent',         'commodity', 'energy',  20),
  ('NG',  'Nat Gas (HH)',  'commodity', 'energy',  30),
  ('GC',  'Gold',          'commodity', 'metals',  40),
  ('SI',  'Silver',        'commodity', 'metals',  50),
  ('HG',  'Copper',        'commodity', 'metals',  60),
  ('ZW',  'Wheat',         'commodity', 'grains',  70),
  ('ZC',  'Corn',          'commodity', 'grains',  80);

-- Crypto majors (CoinGecko IDs in meta)
insert into instruments (symbol, display_name, asset_class, grouping, sort_order, meta) values
  ('BTC',  'BTC',  'crypto', 'major', 10, '{"cg_id":"bitcoin"}'),
  ('ETH',  'ETH',  'crypto', 'major', 20, '{"cg_id":"ethereum"}'),
  ('SOL',  'SOL',  'crypto', 'major', 30, '{"cg_id":"solana"}'),
  ('XRP',  'XRP',  'crypto', 'major', 40, '{"cg_id":"ripple"}'),
  ('BNB',  'BNB',  'crypto', 'major', 50, '{"cg_id":"binancecoin"}'),
  ('DOGE', 'DOGE', 'crypto', 'major', 60, '{"cg_id":"dogecoin"}');
