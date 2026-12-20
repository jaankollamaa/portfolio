-- The Aurora Files, case 4: The Midnight Auction
CREATE TABLE guests (
  id INTEGER PRIMARY KEY,
  alias TEXT NOT NULL,
  name TEXT NOT NULL,
  city TEXT
);
CREATE TABLE invitations (
  id INTEGER PRIMARY KEY,
  holder TEXT,
  code TEXT,
  seat INTEGER
);
CREATE TABLE bids (
  id INTEGER PRIMARY KEY,
  guest_id INTEGER,
  item TEXT,
  amount INTEGER
);
CREATE TABLE guards (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  post TEXT
);
CREATE TABLE accusations (id INTEGER PRIMARY KEY, suspect TEXT);
INSERT INTO guests (id, alias, name, city) VALUES
  (1, 'Silver Fox', 'Lena Ostrova', 'Riga'),
  (2, 'Red Fox', 'Karl Oun', 'Tartu'),
  (3, 'The Magpie', 'Viktor Sarn', 'Oslo'),
  (4, 'Night Heron', 'Ines Marot', 'Paris'),
  (5, 'The Owl', 'Oskar Lindt', 'Riga'),
  (6, 'White Stag', 'Helga Voss', 'Oslo'),
  (7, 'The Otter', 'Rui Faria', 'Lisbon'),
  (8, 'Grey Wolf', 'Anton Reis', 'Tartu');
INSERT INTO invitations (holder, code, seat) VALUES
  ('Lena Ostrova', 'FOX-314', 3),
  ('Karl Oun', 'FOX-271', 5),
  ('Viktor Sarn', 'MAG-101', 2),
  ('Ines Marot', 'HER-550', 7),
  ('Oskar Lindt', 'OWL-000', 4),
  ('Helga Voss', 'STG-808', 9),
  ('Rui Faria', 'OTT-412', 1),
  ('Anton Reis', 'WLF-929', 11);
INSERT INTO bids (guest_id, item, amount) VALUES
  (1, 'Amber Mask', 20000),
  (2, 'Aurora Star', 45000),
  (3, 'Aurora Star', 55000),
  (4, 'Aurora Star', 60000),
  (3, 'Aurora Star', 70000),
  (6, 'Viking Hoard', 40000),
  (6, 'Aurora Star', 75000),
  (3, 'Aurora Star', 90000),
  (4, 'Aurora Star', 95000),
  (7, 'Amber Mask', 25000),
  (3, 'Aurora Star', 120000),
  (8, 'Viking Hoard', 52000),
  (6, 'Aurora Star', 125000),
  (2, 'Amber Mask', 30000);
INSERT INTO guards (name, post) VALUES
  ('Boris Kalm', 'Cellar'),
  ('Mikk Saar', 'Back Door'),
  ('Eva Brun', 'Front Door'),
  ('Jonas Pihl', 'Garden');
