# GridWise AU — Power BI Dashboard

**Status:** Version 1 prototype — **not the final GridWise AU dashboard**.

GridWise AU is an open-source project exploring Australian wholesale electricity-market data. This Power BI prototype uses publicly available AEMO NSW1 regional observations for **October and November 2023** to demonstrate exploratory analysis, interactive filtering, and early-stage business intelligence.

## Dashboard pages

### 1. Market Overview

![Market Overview](screenshots/01_market_overview.png)

A monthly view of NSW wholesale electricity prices and the size of the imported dataset.

- **17,568** five-minute observations across October–November 2023.
- **64.35 AUD/MWh** average wholesale price across the imported observations.
- Average wholesale price: **42.08 AUD/MWh** in October and **87.35 AUD/MWh** in November.

### 2. Demand & Price Analysis

![Demand and Price Analysis](screenshots/02_demand_price_analysis.png)

A monthly comparison of average demand (MW) and wholesale prices (AUD/MWh), with a month selector.

| Month | Average demand (MW) | Average wholesale price (AUD/MWh) |
| --- | ---: | ---: |
| October 2023 | 6,531.69 | 42.08 |
| November 2023 | 6,931.27 | 87.35 |

Demand and average wholesale prices were both higher in November. **This does not establish that the change in demand caused the price increase.** The chart uses distinct axes because MW and AUD/MWh are different measures.

### 3. Price Spike Analysis

![Price Spike Analysis](screenshots/03_price_spike_analysis.png)

An initial exploration of five-minute observations with NSW wholesale price **above 300 AUD/MWh**.

| Month | High-price observations (> 300 AUD/MWh) |
| --- | ---: |
| October 2023 | 2 |
| November 2023 | 136 |
| **Total** | **138** |

The highest wholesale price in the two-month dataset was **15,433.42 AUD/MWh**. The 300 AUD/MWh threshold is an **analyst-selected threshold**, not an official definition of a price spike. These figures count individual five-minute **observations**, not necessarily independent spike *events*.

## Power BI file

`GridWise_AU_Dashboard.pbix` contains the three report pages and is designed for Power BI Desktop. It currently uses **Import** mode with data prepared in a local PostgreSQL database; opening it does not provide a live connection to the original developer's local database. Data refresh may require configuring your own source and credentials.

## Data and terminology

- **Source:** Australian Energy Market Operator (AEMO), NSW1 region (New South Wales and ACT).
- **Coverage in this prototype:** October–November 2023 only; future versions will extend coverage.
- **Price:** Regional reference price in **AUD/MWh**, a wholesale market measure — **not** a household retail electricity tariff.
- **Demand:** Regional demand in **MW**.
- **Observation:** One five-minute recorded interval. AEMO settlement timestamps are interval-ending; monthly grouping accounts for the five-minute interval offset.

## Development roadmap

This report is an **early proof of concept** and will be revised. Planned directions include broader historical data, other NEM regions, stronger data quality checks, repeatable Python/SQL ETL, dimensional modelling and a star schema, warehousing/lakehouse concepts, richer dashboards, and evaluated forecasting/AI-enabled analytics. These are development goals, **not completed features**.

## Screenshot note

The PNGs in `screenshots/` are **illustrative recreations** of the Power BI pages, rather than direct native Power BI exports. The `.pbix` file is the authoritative source for report visuals and interactions. Direct Power BI captures may replace these PNGs in a future update.

## Attribution

AEMO is the source of the underlying market data. This independent project is **not affiliated with or endorsed by AEMO**.
