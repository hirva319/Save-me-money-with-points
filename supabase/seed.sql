-- Seed reference data for Save Me Money With Points.
-- Mirrors src/lib/programs.ts. Mock fares/awards are generated deterministically
-- by the app (src/lib/mockData.ts); a few illustrative rows are seeded below so
-- the tables aren't empty if you query them directly.

insert into public.loyalty_programs (id, name, short_name, kind, issuer, baseline_cpp, color) values
  ('chase-ur',        'Chase Ultimate Rewards',           'Chase UR',    'credit-card', 'Chase',            2.05, '#117ACA'),
  ('amex-mr',         'Amex Membership Rewards',          'Amex MR',     'credit-card', 'American Express', 2.00, '#016FD0'),
  ('capital-one',     'Capital One Miles',                'Cap One',     'credit-card', 'Capital One',      1.85, '#004977'),
  ('citi-typ',        'Citi ThankYou Points',             'Citi TYP',    'credit-card', 'Citi',             1.80, '#003B70'),
  ('bilt',            'Bilt Rewards',                     'Bilt',        'credit-card', 'Bilt',             2.05, '#111827'),
  ('united',          'United MileagePlus',               'United',      'airline',     'Star Alliance',    1.35, '#003268'),
  ('aeroplan',        'Air Canada Aeroplan',              'Aeroplan',    'airline',     'Star Alliance',    1.50, '#D82E28'),
  ('ba-avios',        'British Airways Avios',            'BA Avios',    'airline',     'Oneworld',         1.30, '#075AAA'),
  ('qatar-avios',     'Qatar Airways Avios',              'Qatar Avios', 'airline',     'Oneworld',         1.40, '#5C0632'),
  ('flying-blue',     'Air France-KLM Flying Blue',       'Flying Blue', 'airline',     'SkyTeam',          1.30, '#001E62'),
  ('virgin-atlantic', 'Virgin Atlantic Flying Club',      'Virgin',      'airline',     'SkyTeam',          1.50, '#E10A0A'),
  ('emirates',        'Emirates Skywards',                'Emirates',    'airline',     'Emirates',         1.20, '#D71921'),
  ('aadvantage',      'American Airlines AAdvantage',     'AAdvantage',  'airline',     'Oneworld',         1.40, '#0078D2'),
  ('southwest',       'Southwest Rapid Rewards',          'Southwest',   'airline',     'Southwest',        1.35, '#F9B612'),
  ('hyatt',           'World of Hyatt',                   'Hyatt',       'hotel',       'Hyatt',            1.70, '#00274C')
on conflict (id) do nothing;

insert into public.transfer_partners (id, from_program, to_program, ratio_from, ratio_to, speed, speed_score, notes, best_uses) values
  ('chase-ur->united',          'chase-ur', 'united',          1,1,'Instant',100,null,'{"Domestic saver awards","Star Alliance business class"}'),
  ('chase-ur->aeroplan',        'chase-ur', 'aeroplan',        1,1,'Instant',100,'Distance-based chart, great for long-haul business.','{"Star Alliance sweet spots","No fuel surcharges"}'),
  ('chase-ur->ba-avios',        'chase-ur', 'ba-avios',        1,1,'Instant',100,null,'{"Short-haul non-stops","American Airlines flights"}'),
  ('chase-ur->virgin-atlantic', 'chase-ur', 'virgin-atlantic', 1,1,'Instant',100,null,'{"ANA & Delta business class","Transatlantic economy"}'),
  ('chase-ur->flying-blue',     'chase-ur', 'flying-blue',     1,1,'Instant',100,null,'{"Monthly Promo Rewards","Europe redemptions"}'),
  ('chase-ur->emirates',        'chase-ur', 'emirates',        1,1,'Within an hour',90,'Fuel surcharges can be high.','{"Emirates first class"}'),
  ('chase-ur->hyatt',           'chase-ur', 'hyatt',           1,1,'Instant',100,'Often the single best use of Chase points.','{"Category 1-4 hotels","All-inclusives"}'),
  ('amex-mr->aeroplan',         'amex-mr',  'aeroplan',        1,1,'Instant',100,null,'{"Star Alliance business class"}'),
  ('amex-mr->ba-avios',         'amex-mr',  'ba-avios',        1,1,'Instant',100,null,'{"Short-haul awards"}'),
  ('amex-mr->flying-blue',      'amex-mr',  'flying-blue',     1,1,'Instant',100,null,'{"Promo Rewards to Europe"}'),
  ('amex-mr->virgin-atlantic',  'amex-mr',  'virgin-atlantic', 1,1,'Instant',100,null,'{"ANA first class","Delta One"}'),
  ('amex-mr->emirates',         'amex-mr',  'emirates',        1,1,'Instant',100,null,'{"Emirates premium cabins"}'),
  ('amex-mr->qatar-avios',      'amex-mr',  'qatar-avios',     1,1,'Within an hour',90,'Transfers to Qatar Avios (Oneworld).','{"Qsuite business class"}'),
  ('amex-mr->aadvantage',       'amex-mr',  'aadvantage',      1,1,'1-2 days',45,'Not a standing partner; availability varies.','{"Occasional transfer bonuses"}'),
  ('capital-one->aeroplan',     'capital-one','aeroplan',      1,1,'A few hours',70,null,'{"Star Alliance business class"}'),
  ('capital-one->ba-avios',     'capital-one','ba-avios',      1,1,'A few hours',70,null,'{"Short-haul non-stops"}'),
  ('capital-one->flying-blue',  'capital-one','flying-blue',   1,1,'A few hours',70,null,'{"Europe economy deals"}'),
  ('capital-one->virgin-atlantic','capital-one','virgin-atlantic',1,1,'A few hours',70,null,'{"ANA business class"}'),
  ('capital-one->emirates',     'capital-one','emirates',      1,1,'A few hours',70,null,'{"Emirates first class"}'),
  ('capital-one->qatar-avios',  'capital-one','qatar-avios',   1,1,'A few hours',70,null,'{"Qsuite business class"}'),
  ('citi-typ->flying-blue',     'citi-typ', 'flying-blue',     1,1,'Instant',100,null,'{"Europe redemptions"}'),
  ('citi-typ->virgin-atlantic', 'citi-typ', 'virgin-atlantic', 1,1,'Instant',100,null,'{"ANA & Delta premium"}'),
  ('citi-typ->qatar-avios',     'citi-typ', 'qatar-avios',     1,1,'Within an hour',90,null,'{"Qsuite business class"}'),
  ('citi-typ->emirates',        'citi-typ', 'emirates',        1,1,'Within an hour',90,null,'{"Emirates premium cabins"}'),
  ('citi-typ->aadvantage',      'citi-typ', 'aadvantage',      1,1,'Within an hour',90,'Citi is a standing American Airlines partner.','{"American saver awards"}'),
  ('bilt->united',              'bilt',     'united',          1,1,'Instant',100,null,'{"Domestic saver awards"}'),
  ('bilt->aeroplan',            'bilt',     'aeroplan',        1,1,'Instant',100,null,'{"Star Alliance long-haul"}'),
  ('bilt->ba-avios',            'bilt',     'ba-avios',        1,1,'Instant',100,null,'{"Short-haul non-stops"}'),
  ('bilt->flying-blue',         'bilt',     'flying-blue',     1,1,'Instant',100,null,'{"Europe deals"}'),
  ('bilt->virgin-atlantic',     'bilt',     'virgin-atlantic', 1,1,'Instant',100,null,'{"ANA business class"}'),
  ('bilt->aadvantage',          'bilt',     'aadvantage',      1,1,'Instant',100,'One of the few transferable currencies feeding AAdvantage.','{"American saver awards"}'),
  ('bilt->hyatt',               'bilt',     'hyatt',           1,1,'Instant',100,null,'{"Category 1-4 hotels"}')
on conflict (id) do nothing;
