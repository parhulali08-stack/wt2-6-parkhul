CREATE TABLE IF NOT EXISTS trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL UNIQUE,
  origin text NOT NULL,
  destination text NOT NULL,
  distance_km numeric(8,2) NOT NULL CHECK (distance_km > 0),
  fuel_consumption numeric(6,2) NOT NULL CHECK (fuel_consumption > 0),
  fuel_price numeric(10,2) NOT NULL CHECK (fuel_price >= 0),
  passengers integer NOT NULL DEFAULT 1 CHECK (passengers >= 1),
  toll_costs numeric(10,2) NOT NULL DEFAULT 0 CHECK (toll_costs >= 0),
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed')),
  departure_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trip_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  stop_order integer NOT NULL CHECK (stop_order >= 1),
  place_name text NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trip_id, stop_order)
);

CREATE TABLE IF NOT EXISTS drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL UNIQUE,
  license_no text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trip_drivers (
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  driver_id uuid NOT NULL REFERENCES drivers(id) ON DELETE RESTRICT,
  role text NOT NULL DEFAULT 'primary' CHECK (role IN ('primary', 'backup')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (trip_id, driver_id)
);

CREATE INDEX IF NOT EXISTS idx_trips_title ON trips(title);
CREATE INDEX IF NOT EXISTS idx_trip_stops_trip_id ON trip_stops(trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_drivers_trip_id ON trip_drivers(trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_drivers_driver_id ON trip_drivers(driver_id);
