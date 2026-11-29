# SkySense
<<<<<<< HEAD

## Weather & Air Quality Monitoring Dashboard

SkySense is a responsive frontend dashboard that helps users compare hourly weather conditions and air quality for selected locations in Mindanao. It uses Open-Meteo public APIs to show temperature, humidity, precipitation, PM2.5, and PM10 trends over 24 hours, 48 hours, or five days.

## Dashboard Question and Audience

**Question:** How do hourly weather conditions and particulate air pollution change in selected Mindanao cities, and when might outdoor conditions be less favorable?

SkySense is intended for residents, students, farmers, and people planning outdoor activities in Ipil, Cagayan de Oro, and Davao. Weather and air quality are shown together so users can compare conditions over the same forecast period.

## Project Objectives

- Help students, residents, farmers, and outdoor planners understand weather changes throughout the day.
- Present weather and air-quality readings in clear summary cards and charts.
- Support location and forecast-range changes without reloading the page.
- Provide a beginner-friendly HTML, CSS, and JavaScript implementation with no API key.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Chart.js
- Open-Meteo Weather Forecast API
- Open-Meteo Air Quality API

## APIs

### Open-Meteo Weather Forecast API

Base URL:

`https://api.open-meteo.com/v1/forecast`

Hourly variables:

- `temperature_2m`
- `precipitation`
- `relative_humidity_2m`

Example request:

`https://api.open-meteo.com/v1/forecast?latitude=7.78&longitude=122.59&hourly=temperature_2m,precipitation,relative_humidity_2m&timezone=Asia%2FManila&forecast_days=6`

### Open-Meteo Air Quality API

Base URL:

`https://air-quality-api.open-meteo.com/v1/air-quality`

Hourly variables:

- `pm2_5`
- `pm10`

Example request:

`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=7.78&longitude=122.59&hourly=pm2_5,pm10&timezone=Asia%2FManila&forecast_days=6`

## Dashboard Charts

1. **Temperature Trends** - A line chart shows hourly temperature in degrees Celsius. Temperature is continuous over time, so a line makes its changes and trends easy to follow.
2. **Rainfall Monitoring** - A bar chart shows hourly precipitation in millimeters. Separate bars emphasize the amount recorded for each hour, including hours with no precipitation.
3. **Air Quality Comparison** - A multi-line chart compares hourly PM2.5 and PM10 concentrations in micrograms per cubic meter. Both continuous series share a time axis, and separate colors and a legend distinguish the two pollutants.

Each chart includes a title, labeled axes with units, tooltips, a legend, and responsive sizing.

## Data Transformation and Interactivity

- The weather API's `hourly.time` array supplies the temperature and precipitation chart labels; `hourly.temperature_2m` and `hourly.precipitation` supply their respective values.
- The air-quality API's own `hourly.time` array supplies the pollutant chart labels; `hourly.pm2_5` and `hourly.pm10` supply its two series. The APIs' timestamps are kept independent rather than assuming both services return identical time arrays.
- The selected 24-, 48-, or 120-hour window starts at the next available forecast hour in Manila time. Values remain paired with their source timestamp indexes.
- Changing the location fetches both APIs concurrently with `Promise.all()`. Changing the forecast range redraws from the loaded responses. Refresh requests fresh API data; existing Chart.js instances are destroyed before replacement.
- API failures or incomplete hourly data show an error message instead of substituting sample readings.

## Locations

- Ipil, Zamboanga Sibugay: `7.78, 122.59`
- Cagayan de Oro City: `8.4542, 124.6319`
- Davao City: `7.1907, 125.4553`

## Run Locally

No dependencies or build step are required.

1. Download or clone this project.
2. Open the project folder in Visual Studio Code.
3. Start a local server. For example, use the VS Code Live Server extension or run:
   ```bash
   python -m http.server 5500
   ```
4. Visit `http://localhost:5500`.

Opening `index.html` directly can limit browser network requests. A local server is recommended.

## Upload to GitHub

1. Create a new public or private repository on GitHub.
2. Initialize the project locally:
   ```bash
   git init
   git add .
   git commit -m "Create SkySense dashboard"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
   git push -u origin main
   ```
3. Do not upload API keys or secrets; this project does not use them.

## Deploy on Vercel

1. Sign in to Vercel and choose **Add New Project**.
2. Import the GitHub repository containing SkySense.
3. Keep the framework preset as **Other**.
4. Use `index.html` as the entry file and keep the other project files in the repository root.
5. Deploy the project.

## Live Link

Final Vercel live link: `https://YOUR-PROJECT-NAME.vercel.app`
=======
A Weather and Air Quality Monitoring Dashboard using two public APIs and interactive data visualizations.
>>>>>>> 63a74297b5b9dcf608a867064d07971d89bc0449
