from pathlib import Path
import pandas as pd
import calendar

raw_dir = Path("data/raw")

csv_files = sorted(
    raw_dir.glob("PRICE_AND_DEMAND_*_NSW1.csv")
)

print("Monthly files found:", len(csv_files))

print("\nFiles discovered:")

results = []

for csv_file in csv_files:
    df = pd.read_csv(csv_file)

    year_month = csv_file.stem.split("_")[3]

    year = int(year_month[:4])
    month = int(year_month[4:6])

    days_in_month = calendar.monthrange(year, month)[1]

    expected_rows = days_in_month * 24 * 12
    actual_rows = len(df)

    has_leap_day = month == 2 and calendar.isleap(year)

    if actual_rows == expected_rows:
        status = "PASS"
    else:
        status = "FAIL"

    print(
        csv_file.name,
        "Days:", days_in_month,
        "Contains Feb 29:", has_leap_day,
        "Actual:", actual_rows,
        "Expected:", expected_rows,
        "Row count:", status
    )

    missing_rows = df[["SETTLEMENTDATE", "TOTALDEMAND", "RRP"]].isna().any(axis=1).sum()

    print("  Rows with missing values:", missing_rows)

    duplicate_timestamps = df["SETTLEMENTDATE"].duplicated().sum()

    print("  Duplicate timestamps:", duplicate_timestamps)

    timestamps = pd.to_datetime(
        df["SETTLEMENTDATE"],
        format="%Y/%m/%d %H:%M:%S",
        errors="coerce"
    )

    time_differences = timestamps.diff().dt.total_seconds()

    irregular_intervals = (time_differences.iloc[1:] != 300).sum()

    print("  Irregular 5-minute intervals:", irregular_intervals)

    invalid_timestamps = timestamps.isna().sum()

    print("  Invalid timestamps:", invalid_timestamps)

    demand_numbers = pd.to_numeric(
        df["TOTALDEMAND"], errors="coerce"
    )

    price_numbers = pd.to_numeric(
        df["RRP"], errors="coerce"
    )

    invalid_numeric_rows = (
        demand_numbers.isna() | price_numbers.isna()
    ).sum()

    print("  Rows with invalid numbers:", invalid_numeric_rows)

    all_checks_passed = (
        actual_rows == expected_rows
        and missing_rows == 0
        and duplicate_timestamps == 0
        and irregular_intervals == 0
        and invalid_timestamps == 0
        and invalid_numeric_rows == 0
    )

    overall_status = "PASS" if all_checks_passed else "FAIL"

    results.append({
        "file": csv_file.name,
        "days": days_in_month,
        "contains_feb_29": has_leap_day,
        "actual_rows": actual_rows,
        "expected_rows": expected_rows,
        "row_count_status": status,
        "overall_status": overall_status,
        "missing_rows": int(missing_rows),
        "duplicate_timestamps": int(duplicate_timestamps),
        "irregular_intervals": int(irregular_intervals),
        "invalid_timestamps": int(invalid_timestamps),
        "invalid_numeric_rows": int(invalid_numeric_rows)
    })

print("\nTotal monthly reports collected:", len(results))

report = pd.DataFrame(results)

report_path = Path("outputs/data_quality_report.csv")
report_path.parent.mkdir(parents=True, exist_ok=True)

report.to_csv(report_path, index=False)

print("Data quality report saved to:", report_path)