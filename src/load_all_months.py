from pathlib import Path
import getpass
import pandas as pd
import psycopg

raw_dir = Path("data/raw")
report_path = Path("outputs/data_quality_report.csv")

csv_files = sorted(raw_dir.glob("PRICE_AND_DEMAND_*_NSW1.csv"))

# Only load files that passed Lesson 02 validation.
report = pd.read_csv(report_path)

if len(csv_files) != 36:
    raise ValueError("Expected 36 monthly CSV files.")

if (
    len(report) != len(csv_files)
    or set(report["file"]) != {file.name for file in csv_files}
    or not report["overall_status"].eq("PASS").all()
):
    raise ValueError("Data quality report is incomplete or has failures.")

print("GridWise AU — Monthly PostgreSQL Loader")
print("Validated files ready:", len(csv_files))

username = input("PostgreSQL username [postgres]: ") or "postgres"
password = getpass.getpass("PostgreSQL password: ")

with psycopg.connect(
    host="localhost",
    port=5432,
    dbname="gridwise_au",
    user=username,
    password=password
) as conn:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT COUNT(*) FROM public.price_demand_observations"
        )
        before = cur.fetchone()[0]

        # Temporary staging table for safe bulk loading.
        cur.execute("""
            CREATE TEMP TABLE gridwise_stage
            (LIKE public.price_demand_observations)
            ON COMMIT DROP
        """)

        total_inserted = 0

        for csv_file in csv_files:
            df = pd.read_csv(
                csv_file, dtype=str, keep_default_na=False
            )

            columns = [
                "REGION", "SETTLEMENTDATE",
                "TOTALDEMAND", "RRP", "PERIODTYPE"
            ]

            if not set(columns).issubset(df.columns):
                raise ValueError(f"Missing columns: {csv_file.name}")

            if df[columns].eq("").any().any():
                raise ValueError(f"Blank values: {csv_file.name}")

            if not df["REGION"].eq("NSW1").all():
                raise ValueError(f"Incorrect region: {csv_file.name}")

            if any(
                pd.to_numeric(df[col], errors="coerce").isna().any()
                for col in ["TOTALDEMAND", "RRP"]
            ):
                raise ValueError(f"Invalid numbers: {csv_file.name}")

            df["SETTLEMENTDATE"] = pd.to_datetime(
                df["SETTLEMENTDATE"],
                format="%Y/%m/%d %H:%M:%S",
                errors="raise"
            ).dt.strftime("%Y-%m-%d %H:%M:%S")

            if df["SETTLEMENTDATE"].duplicated().any():
                raise ValueError(f"Duplicate timestamps: {csv_file.name}")

            cur.execute("TRUNCATE TABLE gridwise_stage")

            with cur.copy("""
                COPY gridwise_stage (
                    region_code,
                    settlement_date,
                    total_demand_mw,
                    rrp_aud_per_mwh,
                    period_type
                ) FROM STDIN
            """) as copy:
                for record in df[columns].itertuples(
                    index=False, name=None
                ):
                    copy.write_row(record)

            cur.execute("""
                INSERT INTO public.price_demand_observations (
                    region_code,
                    settlement_date,
                    total_demand_mw,
                    rrp_aud_per_mwh,
                    period_type
                )
                SELECT
                    region_code,
                    settlement_date,
                    total_demand_mw,
                    rrp_aud_per_mwh,
                    period_type
                FROM gridwise_stage
                ON CONFLICT (region_code, settlement_date)
                DO NOTHING
            """)

            inserted = cur.rowcount
            total_inserted += inserted

            print(
                csv_file.name,
                "Inserted:", inserted,
                "Already present:", len(df) - inserted
            )

        cur.execute(
            "SELECT COUNT(*) FROM public.price_demand_observations"
        )
        after = cur.fetchone()[0]

print("\nDatabase load completed!")
print("Rows before:", before)
print("New rows inserted:", total_inserted)
print("Rows after:", after)
