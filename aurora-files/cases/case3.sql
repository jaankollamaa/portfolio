-- The Aurora Files, case 3: The Harbour Crates
CREATE TABLE crates (
  id INTEGER PRIMARY KEY,
  label TEXT NOT NULL,
  warehouse TEXT,
  weight_kg INTEGER,
  status TEXT
);
CREATE TABLE vans (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  capacity_kg INTEGER
);
CREATE TABLE dispatch (
  id INTEGER PRIMARY KEY,
  van_name TEXT,
  destination TEXT
);
INSERT INTO crates (label, warehouse, weight_kg, status) VALUES
  ('AUR-101', 'Pier 4', 120, 'seized'),
  ('AUR-102', 'Pier 4', 85, 'seized'),
  ('DECOY-7', 'Pier 4', 60, 'seized'),
  ('HRB-220', 'Pier 4', 40, 'seized'),
  ('AUR-103', 'Old Mill', 210, 'seized'),
  ('DECOY-8', 'Old Mill', 95, 'seized'),
  ('AUR-104', 'Old Mill', 55, 'seized'),
  ('HRB-221', 'Customs Shed', 300, 'released'),
  ('HRB-222', 'Customs Shed', 180, 'released'),
  ('DECOY-9', 'Net Loft', 30, 'seized'),
  ('AUR-105', 'Net Loft', 130, 'seized'),
  ('HRB-223', 'Fish Market', 70, 'released');
INSERT INTO vans (name, capacity_kg) VALUES
  ('Sparrow', 350),
  ('Heron', 500),
  ('Walrus', 650),
  ('Whale', 1200);
