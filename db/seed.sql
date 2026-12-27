INSERT INTO trips (title, origin, destination, distance_km, fuel_consumption, fuel_price, passengers, toll_costs, status, departure_date)
VALUES
  ('Astana - Karaganda (Parkhul Ali · 253331)', 'Astana', 'Karaganda', 220, 7.5, 210, 3, 0, 'completed', '2026-12-01'),
  ('Astana - Semey Winter Drive', 'Astana', 'Semey', 740, 8.2, 215, 4, 1200, 'in_progress', '2026-12-20'),
  ('Karaganda - Temirtau Short', 'Karaganda', 'Temirtau', 35, 6.8, 205, 2, 0, 'planned', '2026-12-28'),
  ('Astana - Kostanay Highway', 'Astana', 'Kostanay', 690, 7.9, 210, 3, 800, 'planned', '2027-01-05'),
  ('Astana - Pavlodar Route', 'Astana', 'Pavlodar', 450, 7.4, 212, 4, 500, 'in_progress', '2026-12-22'),
  ('Astana - Borovoe Weekend', 'Astana', 'Burabay', 260, 7.0, 208, 4, 400, 'planned', '2027-01-10'),
  ('Astana - Kokshetau Trip', 'Astana', 'Kokshetau', 310, 7.2, 208, 2, 300, 'completed', '2026-11-18'),
  ('Astana - Balkhash Stop', 'Astana', 'Balkhash', 600, 8.0, 214, 3, 600, 'completed', '2026-11-02'),
  ('Astana - Almaty Express', 'Astana', 'Almaty', 1210, 8.5, 220, 4, 2500, 'planned', '2027-02-01'),
  ('Astana - Petropavl Run', 'Astana', 'Petropavl', 485, 7.6, 211, 2, 0, 'planned', '2027-01-15')
ON CONFLICT (title) DO NOTHING;

INSERT INTO drivers (full_name, license_no)
VALUES
  ('Parkhul Ali', 'KZ-253331-A'),
  ('Timur Serikov', 'KZ-401122-B'),
  ('Dana Nurpeisova', 'KZ-519033-C'),
  ('Dias Akhmetov', 'KZ-612844-D'),
  ('Aruzhan Tolegen', 'KZ-778155-E')
ON CONFLICT (license_no) DO NOTHING;

INSERT INTO trip_stops (trip_id, stop_order, place_name, note)
SELECT id, 1, 'Osakarovka', 'Fuel and coffee stop' FROM trips WHERE title = 'Astana - Karaganda (Parkhul Ali · 253331)'
UNION ALL
SELECT id, 1, 'Shiyderty', 'Rest area' FROM trips WHERE title = 'Astana - Pavlodar Route'
UNION ALL
SELECT id, 1, 'Shortandy', 'Morning check' FROM trips WHERE title = 'Astana - Borovoe Weekend'
UNION ALL
SELECT id, 1, 'Akkol', 'Highway checkpoint' FROM trips WHERE title = 'Astana - Kokshetau Trip'
UNION ALL
SELECT id, 1, 'Karaganda Ring', 'Lunch stop' FROM trips WHERE title = 'Astana - Almaty Express'
ON CONFLICT (trip_id, stop_order) DO NOTHING;

INSERT INTO trip_drivers (trip_id, driver_id, role)
SELECT t.id, d.id, 'primary'
FROM trips t, drivers d
WHERE t.title = 'Astana - Karaganda (Parkhul Ali · 253331)' AND d.license_no = 'KZ-253331-A'
UNION ALL
SELECT t.id, d.id, 'primary'
FROM trips t, drivers d
WHERE t.title = 'Astana - Semey Winter Drive' AND d.license_no = 'KZ-401122-B'
UNION ALL
SELECT t.id, d.id, 'backup'
FROM trips t, drivers d
WHERE t.title = 'Astana - Semey Winter Drive' AND d.license_no = 'KZ-519033-C'
UNION ALL
SELECT t.id, d.id, 'primary'
FROM trips t, drivers d
WHERE t.title = 'Astana - Pavlodar Route' AND d.license_no = 'KZ-612844-D'
UNION ALL
SELECT t.id, d.id, 'primary'
FROM trips t, drivers d
WHERE t.title = 'Astana - Almaty Express' AND d.license_no = 'KZ-778155-E'
ON CONFLICT (trip_id, driver_id) DO NOTHING;
