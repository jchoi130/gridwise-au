-- GridWise AU
-- Lesson 03: Inspect the existing PostgreSQL database

-- Check 1: Count existing observations
SELECT COUNT(*) AS total_rows
FROM public.price_demand_observations;

-- Check 2: Inspect the table schema
SELECT
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'price_demand_observations'
ORDER BY ordinal_position;

-- Check 3: Inspect indexes on our observations table
SELECT
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'price_demand_observations';

-- Check 4: Identify the primary-key columns
SELECT
    pg_get_indexdef(
        'public.price_demand_observations_pkey'::regclass,
        1,
        true
    ) AS key_column_1,
    pg_get_indexdef(
        'public.price_demand_observations_pkey'::regclass,
        2,
        true
    ) AS key_column_2;

-- Check 5: Verify the completed monthly data load
SELECT
    COUNT(*) AS total_rows,
    MIN(settlement_date) AS first_observation,
    MAX(settlement_date) AS last_observation
FROM public.price_demand_observations;


