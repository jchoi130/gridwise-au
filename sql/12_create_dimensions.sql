-- GridWise AU
-- Lesson 04: Create dimension tables

-- Dimension 1: Electricity market region
CREATE TABLE IF NOT EXISTS warehouse.dim_region (
    region_key INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    region_code VARCHAR(10) NOT NULL UNIQUE,
    region_name VARCHAR(100)
);

-- Dimension 2: Calendar date
CREATE TABLE IF NOT EXISTS warehouse.dim_date (
    date_key INTEGER PRIMARY KEY,
    calendar_date DATE NOT NULL UNIQUE,
    calendar_year SMALLINT NOT NULL,
    calendar_month SMALLINT NOT NULL,
    day_of_mouth SMALLINT NOT NULL,
    day_of_week SMALLINT NOT NULL
);