SELECT
    (SELECT COUNT(*)
     FROM public.price_demand_observations) AS source_rows,

    (SELECT COUNT(*)
     FROM warehouse.fact_price_demand) AS warehouse_rows,

    (SELECT COUNT(*)
     FROM warehouse.dim_region) AS regions,

    (SELECT COUNT(*)
     FROM warehouse.dim_date) AS dates;