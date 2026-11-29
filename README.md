# SkySense

## Weather & Air Quality Monitoring Dashboard

SkySense is a responsive frontend dashboard that helps users compare hourly weather conditions and air quality for selected locations in Mindanao. It uses Open-Meteo public APIs to display temperature, humidity, precipitation, PM2.5, and PM10 trends over 24 hours, 48 hours, or five days.

## Dashboard Preview

![SkySense Dashboard](assets/skysense-preview.png)

*SkySense provides an interactive overview of weather and air-quality conditions across selected Mindanao cities.*

## Dashboard Question and Audience

**Dashboard Question:**

How do hourly weather conditions and particulate air pollution change in selected Mindanao cities, and when might outdoor conditions be less favorable?

SkySense is intended for residents, students, farmers, and people planning outdoor activities in Ipil, Cagayan de Oro, and Davao. Weather and air-quality information are presented together so users can compare conditions over the same forecast period.

## Project Objectives

- Help students, residents, farmers, and outdoor planners understand weather changes throughout the day.
- Present weather and air-quality readings through clear summary cards and charts.
- Support location and forecast-range changes without reloading the page.
- Provide a beginner-friendly implementation using HTML, CSS, and JavaScript without requiring an API key.

## Key Features

- **Multiple Locations:** Explore weather and air-quality conditions in Ipil, Cagayan de Oro, and Davao.
- **Flexible Forecast Ranges:** View forecast data for 24 hours, 48 hours, or five days.
- **Weather Monitoring:** Track temperature, relative humidity, and precipitation.
- **Air Quality Monitoring:** Compare hourly PM2.5 and PM10 concentrations.
- **Interactive Charts:** Explore weather and air-quality trends through Chart.js visualizations.
- **Data Refresh:** Request updated forecast data from the APIs.
- **Responsive Design:** Access the dashboard on different screen sizes.
- **Error Handling:** Display error messages when API requests fail or hourly data is incomplete.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Chart.js
- Open-Meteo Weather Forecast API
- Open-Meteo Air Quality API

## APIs

### 1. Open-Meteo Weather Forecast API

**Base URL:**

`https://api.open-meteo.com/v1/forecast`

**Hourly Variables:**

- `temperature_2m` – Temperature measured at two meters above ground, in degrees Celsius.
- `precipitation` – Total precipitation in millimeters.
- `relative_humidity_2m` – Relative humidity at two meters above ground, in percent.

**Example Request:**

`https://api.open-meteo.com/v1/forecast?latitude=7.78&longitude=122.59&hourly=temperature_2m,precipitation,relative_humidity_2m&timezone=Asia%2FManila&forecast_days=6`

### 2. Open-Meteo Air Quality API

**Base URL:**

`https://air-quality-api.open-meteo.com/v1/air-quality`

**Hourly Variables:**

- `pm2_5` – Fine particulate matter with a diameter of 2.5 micrometers or smaller, measured in µg/m³.
- `pm10` – Particulate matter with a diameter of 10 micrometers or smaller, measured in µg/m³.

**Example Request:**

`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=7.78&longitude=122.59&hourly=pm2_5,pm10&timezone=Asia%2FManila&forecast_days=6`

## Dashboard Charts

SkySense uses three charts to present weather and air-quality trends clearly.

### 1. Temperature Trends

A line chart displays hourly temperature in degrees Celsius. Since temperature changes continuously over time, a line chart makes patterns, fluctuations, and overall trends easy to follow.

### 2. Rainfall Monitoring

A bar chart displays hourly precipitation in millimeters. Individual bars make it easier to compare rainfall amounts for each hour, including hours with no precipitation.

### 3. Air Quality Comparison

A multi-line chart compares hourly PM2.5 and PM10 concentrations in micrograms per cubic meter (µg/m³). Both continuous data series share a time axis, while separate colors and a legend distinguish the two pollutants.

Each chart includes a title, labeled axes with units, tooltips, a legend, and responsive sizing.

## Data Transformation and Interactivity

- The weather API's `hourly.time` array supplies the temperature and precipitation chart labels. The corresponding `hourly.temperature_2m` and `hourly.precipitation` arrays supply their respective values.
- The air-quality API's own `hourly.time` array supplies the pollutant chart labels, while `hourly.pm2_5` and `hourly.pm10` provide the two data series. The APIs' timestamps are kept independent rather than assuming both services return identical time arrays.
- The APIs retrieve up to six days of forecast data. The dashboard displays the selected 24-hour, 48-hour, or 120-hour window.
- The selected forecast window starts at the next available forecast hour in Manila time. Values remain paired with their source timestamp indexes.
- Changing the selected location fetches weather and air-quality data concurrently using `Promise.all()`.
- Changing the forecast range redraws the charts using the already loaded API responses.
- Refreshing requests fresh API data.
- Existing Chart.js instances are destroyed before replacement to prevent overlapping charts.
- API failures or incomplete hourly data display an error message instead of substituting sample readings.

## Locations

SkySense currently supports three locations in Mindanao:

| Location | Latitude | Longitude |
|---|---:|---:|
| Ipil, Zamboanga Sibugay | 7.78 | 122.59 |
| Cagayan de Oro City | 8.4542 | 124.6319 |
| Davao City | 7.1907 | 125.4553 |

## Run Locally

No additional dependencies or build steps are required.

1. Download or clone this project.
2. Open the project folder in Visual Studio Code.
3. Start a local development server. For example, use the VS Code Live Server extension or run:

   ```bash
   python -m http.server 5500
   ```

4. Open your browser and visit:

   `http://localhost:5500`

**Note:** Opening `index.html` directly can limit browser network requests. Using a local server is recommended.

## Upload to GitHub

1. Create a new public or private repository on GitHub.
2. Open the project folder in your terminal.
3. Initialize Git and upload your project using:

   ```bash
   git init
   git add .
   git commit -m "initial commit"
   git branch -M main
   git remote add origin https://github.com/Katrina061206/SkySense.git
   git push -u origin main
   ```

4. Make sure your project files are uploaded successfully.

**Note:** Do not upload API keys or private credentials. SkySense uses public Open-Meteo APIs and does not require API keys.

## Deploy on Vercel

1. Sign in to [Vercel](https://vercel.com/).
2. Select **Add New Project**.
3. Import the GitHub repository containing SkySense.
4. Set the framework preset to **Other**.
5. Keep the project files in the repository root.
6. Deploy the project.
7. Once deployment is complete, open the generated Vercel URL to access the live dashboard.

## Live Link

**SkySense – Weather & Air Quality Monitoring Dashboard:**

https://skysense-nine.vercel.app

## Data Sources and Acknowledgments

Weather and air-quality forecast data are provided by [Open-Meteo](https://open-meteo.com/).

**API Documentation:**

- [Open-Meteo Weather Forecast API](https://open-meteo.com/en/docs)
- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api)

SkySense is an educational project developed for academic purposes.