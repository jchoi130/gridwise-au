-- GridWise AU
-- Lesson 04: Create electricity price and demand fact table

CREATE TABLE IF NOT EXISTS warehouse.fact_price_demand (
    region_key INTEGER NOT NULL,
    date_key INTEGER NOT NULL,
    settlement_date TIMESTAMP NOT NULL,
    total_demand_mw NUMERIC NOT NULL,
    rrp_aud_per_mwh NUMERIC NOT NULL,
    period_type VARCHAR(50),

    CONSTRAINT fact_price_demand_pk
        PRIMARY KEY (region_key, settlement_date),

    CONSTRAINT fact_region_fk
        FOREIGN KEY (region_key)
        REFERENCES warehouse.dim_region(region_key),

    CONSTRAINT fact_date_fk
        FOREIGN KEY (date_key)
        REFERENCES warehouse.dim_date(date_key)
);