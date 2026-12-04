-- GridWise AU
-- Lesson 04: Populate dimension tables

-- 1. Load electricity market regions
INSERT INTO warehouse.dim_region (
    region_code,
    region_name
)
SELECT DISTINCT
    region_code,
    CASE
        WHEN region_code = 'NSW1' THEN 'New South Wales'
        ELSE region_code
    END
FROM public.price_demand_observations
ON CONFLICT (region_code) DO NOTHING;


-- 2. Load calendar dates
-- AEMO timestamps represent the END of each interval.
-- Subtract 5 minutes to find the date the interval belongs to.

INSERT INTO warehouse.dim_date (
    date_key,
    calendar_date,
    calendar_year,
    calendar_month,
    day_of_month,
    day_of_week
)
SELECT
    TO_CHAR(calendar_date, 'YYYYMMDD')::INTEGER,
    calendar_date,
    EXTRACT(YEAR FROM calendar_date),
    EXTRACT(MONTH FROM calendar_date),
    EXTRACT(DAY FROM calendar_date),
    EXTRACT(ISODOW FROM calendar_date)
FROM (
    SELECT DISTINCT
        (settlement_date - INTERVAL '5 minutes')::DATE
            AS calendar_date
    FROM public.price_demand_observations
) AS dates
ON CONFLICT (date_key) DO NOTHING;