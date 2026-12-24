# GridWise AU

An open-source learning project exploring Australian electricity market data, wholesale price trends, and future forecasting.

## Browser dashboard

[Explore the NSW electricity dashboard](https://ikelaiah.github.io/gridwise-au/)

Run this command from the repository root with Python 3.10 or newer. The dashboard uses the standard library and needs no Power BI, PostgreSQL, npm or pip setup.

```sh
python src/dashboard.py
```

The script downloads NSW1 price and demand files from AEMO, updates `dist/market.json`, then opens [the dashboard](http://127.0.0.1:8000/). Press Ctrl+C to stop the local server. Restart to refresh. If a download fails, the server warns you and uses the saved snapshot. Check the date range above the chart for coverage.

| Option | Behaviour |
| --- | --- |
| `--offline` | Serve the included snapshot without contacting AEMO. |
| `--build` | Refresh the static files and exit. A failed refresh returns a nonzero exit code. |
| `--port 8080` | Change the local port. |
| `--no-browser` | Print the address without opening a browser. |

Choose 24 hours, 7 days, 30 days, 90 days or 180 days. Toggle a series in the legend or focus the chart and use the arrow keys to inspect values. Export CSV saves hourly statistics for the selected window.

The dashboard uses the latest 4,320 complete hours available in AEMO's monthly files. Completed months are cached under `data/raw/`. Each five-minute interval belongs to its start time in AEST, so midnight settlements count toward the previous day. Longer views group hours into consecutive 24-hour blocks. Averages use all five-minute readings. Peaks are individual readings and spikes count intervals strictly above AUD 300/MWh, following the [Power BI prototype](powerbi/README.md).

### Price spike events

In Market overview, each run of consecutive five-minute prices strictly above AUD 300/MWh counts as one event. A price of exactly AUD 300/MWh or a gap ends the run. The threshold is a choice for this analysis. A single qualifying interval lasts five minutes.

The table shows the three highest peaks first. Select a column heading to sort by start time, duration or peak price, or expand the table to see every event. Times are interval starts in AEST. Durations and peaks include only the selected range. Labels flag events that started earlier or may extend beyond the available data.

Older snapshots still show interval counts. Refresh with `python src/dashboard.py` to add event details. Export CSV continues to include hourly statistics.

### Household Insights

[Open Household Insights](https://ikelaiah.github.io/gridwise-au/#household) to compare median hourly wholesale prices for weekdays and weekends across the full snapshot. Each cell groups hourly averages by hour starting in AEST and converts AUD/MWh to cents/kWh by dividing by ten. This historical view is independent of the Market overview time range.

The calculator uses your own retail usage rate. Choose an editable example or a custom appliance. Energy per run is average watts × minutes ÷ 60,000 in kWh. Multiply by your rate in cents/kWh and divide by 100 for dollars per run. The yearly estimate assumes 52 identical weeks. Fixed supply charges are excluded. If rates change during a run, calculate each part separately. Calculator inputs stay in the browser.

### Publish on GitHub Pages

In your fork, enable Actions and select **Settings → Pages → Source → GitHub Actions**. Once the workflow is on the default branch, run **Actions → GridWise Pages → Run workflow**. It also runs daily. Each successful run publishes only `dist/` with a fresh snapshot. A failed build leaves the previous deployment in place. The workflow does not commit data to the repository.

The site uses relative paths and runs entirely in the browser. You can also copy `dist/` to any static web server. Opening the HTML directly from the filesystem may block the data request.

📖 Project Overview

GridWise AU is a Python-based data analysis project focused on understanding electricity demand and wholesale electricity prices in Australia's National Electricity Market (NEM).

The project currently focuses on New South Wales (NSW1) using historical electricity market data published by the Australian Energy Market Operator (AEMO).

The main goals are to:

Understand how electricity demand and wholesale prices change over time.

Explore the relationship between electricity demand and wholesale electricity prices.

Identify patterns across different months, seasons, and times of day.

Develop practical skills in Python, SQL, data analysis, and visualisation.

Eventually build simple forecasting models.

Note: Wholesale electricity prices are different from the retail electricity tariffs paid by households.

🛠️ Technologies Used

Technology

Purpose

Python

Data collection, processing, and analysis

Pandas

Working with CSV files and calculating statistics

Matplotlib

Creating charts and visualisations

Requests

Downloading historical electricity data

Git

Tracking changes to the project

GitHub

Hosting and sharing the project

Planned Technologies

PostgreSQL: Store and query historical electricity market data.

DataGrip: Write SQL queries and manage the PostgreSQL database.

Streamlit: Build an interactive electricity market dashboard.

Scikit-learn: Explore beginner-friendly electricity demand and price-risk forecasting.

Power BI: Create additional data visualisations (optional).

These tools are part of the future roadmap and have not yet been integrated into GridWise AU.

📊 Dataset

Source: Australian Energy Market Operator (AEMO)

Dataset: Price and Demand

Region: NSW1 — New South Wales

Historical period analysed: October 2023 to September 2026

The three-year dataset contains:

36 months of historical records.

315,648 five-minute observations.

Electricity demand measured in megawatts (MW).

Wholesale electricity prices measured in Australian dollars per megawatt-hour (AUD/MWh).

The original data comes from:

AEMO Price and Demand Data

Large downloaded and processed datasets are excluded from the Git repository. Python scripts are provided to reproduce the analysis.

✅ Completed Work

1. Data Collection

Created Python scripts to download historical NSW electricity market data from AEMO.

2. Data Validation

Checked for missing values, duplicate timestamps, and irregular five-minute intervals to help ensure the dataset is suitable for analysis.

3. Electricity Market Visualisation

Created charts showing historical NSW electricity demand and wholesale electricity prices.

4. Demand and Price Correlation

Investigated whether higher electricity demand tends to occur alongside higher wholesale electricity prices.

For September 2026, the hourly demand–price Pearson correlation was approximately +0.738, indicating a strong positive linear relationship during that month.

5. Three-Year Correlation Analysis

Expanded the analysis to 36 months, examining how the relationship changes over time.

Key observations:

All 36 months showed positive demand–price correlations.

The strongest monthly correlation was approximately +0.787 in October 2023.

The weakest monthly correlation was approximately +0.156 in May 2024.

Correlation strengths varied substantially across months.

Correlations calculated across complete years were generally weaker than those observed in some individual months.

These findings suggest that demand alone cannot fully explain wholesale electricity price movements.

6. Hour-of-Day Analysis

Calculated average electricity demand and wholesale prices for each hour of the day using three years of historical data.

Key observations:

Highest average wholesale price: $278.68/MWh, between 5 PM and 6 PM.

Highest average electricity demand: 9,407 MW, between 6 PM and 7 PM.

Lowest average wholesale price: $35.38/MWh, between 10 AM and 11 AM.

The results show a pronounced evening peak in average wholesale prices.

These are historical averages, not forecasts. Correlation also does not establish causation.

📈 Visualisations

The project currently includes charts such as:

NSW wholesale electricity prices during September 2026.

NSW electricity demand during September 2026.

NSW electricity demand versus wholesale price.

Monthly demand–price correlations across three years.

Average NSW wholesale electricity prices by hour of day.

Generated charts are stored in outputs/charts/.

📁 Project Structure

gridwise-au/
├── src/
│   ├── fetch_aemo.py
│   ├── check_aemo_data.py
│   ├── plot_aemo.py
│   ├── demand_vs_price.py
│   ├── download_36_months.py
│   ├── monthly_correlations.py
│   └── hour_of_day.py
├── data/
│   ├── raw/
│   └── processed/
├── outputs/
│   ├── charts/
│   └── tables/
├── .gitignore
└── README.md

Folder descriptions:

src/ — Python scripts used for data collection and analysis.

data/raw/ — Original downloaded AEMO data.

data/processed/ — Combined and prepared datasets.

outputs/charts/ — Generated graphs and visualisations.

outputs/tables/ — CSV summaries of analysis results.

🚀 Getting Started

1. Clone the repository

git clone https://github.com/jchoi130/gridwise-au.git
cd gridwise-au

2. Create a Python virtual environment

On Windows:

py -m venv .venv

3. Install the required Python libraries

.\.venv\Scripts\python.exe -m pip install pandas matplotlib requests

4. Download and prepare the historical dataset

.\.venv\Scripts\python.exe src\download_36_months.py

This script downloads and validates the historical AEMO records, then creates the processed three-year dataset.

5. Run the analysis

For monthly correlations:

.\.venv\Scripts\python.exe src\monthly_correlations.py

For hourly electricity prices:

.\.venv\Scripts\python.exe src\hour_of_day.py

Results are displayed in the terminal, with relevant charts and tables saved in the outputs/ directory.

🗺️ Project Roadmap

Download historical electricity market data.

Validate and clean data.

Visualise demand and wholesale electricity prices.

Investigate demand–price correlations.

Analyse three years of NSW electricity market data.

Explore hourly electricity price patterns.

Set up PostgreSQL and connect using DataGrip.

Learn and apply SQL queries to electricity data.

Connect Python to PostgreSQL.

Build an interactive Streamlit dashboard.

Investigate additional factors affecting electricity prices.

Develop and evaluate introductory forecasting models.

🎯 Project Purpose

GridWise AU is both a personal learning project and an effort to make Australian electricity market data easier to explore and understand.

The project is being developed incrementally, with a focus on clear code, reproducible analysis, and practical learning.

The long-term goal is to create an accessible platform for understanding electricity market behaviour and investigating how wholesale market conditions relate to broader electricity costs.

⚠️ Disclaimer

GridWise AU is an educational and exploratory project.

Its analysis uses historical market data and should not be treated as financial advice, retail electricity pricing guidance, or a reliable prediction of future electricity costs.

Electricity market conditions are influenced by many factors, and historical relationships do not guarantee future outcomes.

GridWise AU — Understanding Australia's electricity market, one dataset at a time. ⚡
