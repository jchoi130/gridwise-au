-- GridWise AU
-- Lesson 04: Populate the electricity fact table

INSERT INTO warehouse.fact_price_demand (
    region_key,
    date_key,
    settlement_date,
    total_demand_mw,
    rrp_aud_per_mwh,
    period_type
)
SELECT
    r.region_key,
    d.date_key,
    o.settlement_date,
    o.total_demand_mw,
    o.rrp_aud_per_mwh,
    o.period_type
FROM public.price_demand_observations AS o

JOIN warehouse.dim_region AS r
    ON o.region_code = r.region_code

JOIN warehouse.dim_date AS d
    ON d.calendar_date =
        (o.settlement_date - INTERVAL '5 minutes')::DATE

ON CONFLICT (region_key, settlement_date)
DO NOTHING;