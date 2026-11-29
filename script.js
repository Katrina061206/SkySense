"use strict";

const LOCATIONS = {
  ipil: { name: "Ipil, Zamboanga Sibugay", latitude: 7.78, longitude: 122.59 },
  cagayan: { name: "Cagayan de Oro City", latitude: 8.4542, longitude: 124.6319 },
  davao: { name: "Davao City", latitude: 7.1907, longitude: 125.4553 }
};

const WEATHER_BASE_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_QUALITY_BASE_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

const locationSelect = document.getElementById("locationSelect");
const rangeSelect = document.getElementById("rangeSelect");
const refreshButton = document.getElementById("refreshButton");
const loadingIndicator = document.getElementById("loadingIndicator");
const errorMessage = document.getElementById("errorMessage");
const currentDate = document.getElementById("currentDate");

let weatherData = null;
let airQualityData = null;
let temperatureChart = null;
let rainfallChart = null;
let airQualityChart = null;

function setCurrentDate() {
  const now = new Date();
  currentDate.textContent = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila"
  }).format(now);
  currentDate.dateTime = now.toISOString();
}

function buildWeatherURL(location) {
  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    hourly: "temperature_2m,precipitation,relative_humidity_2m",
    timezone: "Asia/Manila",
    forecast_days: "6"
  });
  return `${WEATHER_BASE_URL}?${params.toString()}`;
}

function buildAirQualityURL(location) {
  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    hourly: "pm2_5,pm10",
    timezone: "Asia/Manila",
    forecast_days: "6"
  });
  return `${AIR_QUALITY_BASE_URL}?${params.toString()}`;
}

function setLoading(isLoading) {
  loadingIndicator.hidden = !isLoading;
  refreshButton.disabled = isLoading;
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError() {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

async function fetchDashboardData() {
  const location = LOCATIONS[locationSelect.value];
  setLoading(true);
  clearError();

  try {
    const weatherURL = buildWeatherURL(location);
    const airQualityURL = buildAirQualityURL(location);
    const [weatherResponse, airQualityResponse] = await Promise.all([
      fetch(weatherURL),
      fetch(airQualityURL)
    ]);

    if (!weatherResponse.ok) {
      throw new Error(`Weather API request failed (${weatherResponse.status}).`);
    }
    if (!airQualityResponse.ok) {
      throw new Error(`Air quality API request failed (${airQualityResponse.status}).`);
    }

    const [weatherResult, airQualityResult] = await Promise.all([
      weatherResponse.json(),
      airQualityResponse.json()
    ]);

    if (!hasCompleteWeatherData(weatherResult) || !hasCompleteAirQualityData(airQualityResult)) {
      throw new Error("The API returned incomplete hourly data.");
    }

    weatherData = weatherResult;
    airQualityData = airQualityResult;
    updateDashboard();
  } catch (error) {
    weatherData = null;
    airQualityData = null;
    clearDashboard();
    showError(`Unable to load SkySense data. ${error.message} Please check your connection and try Refresh.`);
  } finally {
    setLoading(false);
  }
}

function hasCompleteWeatherData(data) {
  const hourly = data?.hourly;

  if (!Array.isArray(hourly?.time) || hourly.time.length === 0) {
    return false;
  }

  const length = hourly.time.length;

  return (
    Array.isArray(hourly.temperature_2m) &&
    hourly.temperature_2m.length === length &&
    Array.isArray(hourly.precipitation) &&
    hourly.precipitation.length === length &&
    Array.isArray(hourly.relative_humidity_2m) &&
    hourly.relative_humidity_2m.length === length
  );
}

function hasCompleteAirQualityData(data) {
  const hourly = data?.hourly;

  if (!Array.isArray(hourly?.time) || hourly.time.length === 0) {
    return false;
  }

  const length = hourly.time.length;

  return (
    Array.isArray(hourly.pm2_5) &&
    hourly.pm2_5.length === length &&
    Array.isArray(hourly.pm10) &&
    hourly.pm10.length === length
  );
}

function clearDashboard() {
  ["temperature", "humidity", "precipitation", "pm25", "pm10"].forEach((name) => {
    document.getElementById(`${name}Value`).textContent = "--";
  });
  ["temperature", "humidity", "precipitation", "pm25", "pm10"].forEach((name) => {
    document.getElementById(`${name}Status`).textContent = "Data unavailable";
  });
  destroyCharts();
}

function destroyCharts() {
  if (temperatureChart) {
    temperatureChart.destroy();
    temperatureChart = null;
  }
  if (rainfallChart) {
    rainfallChart.destroy();
    rainfallChart = null;
  }
  if (airQualityChart) {
    airQualityChart.destroy();
    airQualityChart = null;
  }
}

function isUsableNumber(value) {
  return value !== null && value !== undefined && Number.isFinite(Number(value));
}

function formatValue(value, decimals = 1) {
  return isUsableNumber(value) ? Number(value).toFixed(decimals) : "--";
}

function getLatestHourlyIndex(times) {
  if (!Array.isArray(times) || times.length === 0) return -1;

  const now = new Date();
  const nowLocalParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);

  const getPart = (type) => nowLocalParts.find((part) => part.type === type)?.value;
  const nowText = `${getPart("year")}-${getPart("month")}-${getPart("day")}T${getPart("hour")}:${getPart("minute")}`;

  let latestIndex = -1;
  for (let i = 0; i < times.length; i += 1) {
    if (typeof times[i] === "string" && times[i] <= nowText) {
      latestIndex = i;
    }
  }
  return latestIndex >= 0 ? latestIndex : 0;
}

function formatTime(timestamp, includeDate = false) {
  if (!timestamp) return "Unavailable";
  const date = new Date(`${timestamp.replace(" ", "T")}:00+08:00`);
  if (Number.isNaN(date.getTime())) return timestamp;

  if (includeDate) {
    return new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Manila"
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila"
  }).format(date);
}

function setSummaryValue(valueId, statusId, value, unit, timestamp) {
  document.getElementById(valueId).textContent = isUsableNumber(value) ? formatValue(value) : "--";
  const statusText = isUsableNumber(value) && timestamp
    ? `Latest hourly forecast · ${formatTime(timestamp, true)}`
    : "Forecast data unavailable";
  document.getElementById(statusId).textContent = statusText;
}

function updateSummaryCards() {
  const weatherHourly = weatherData.hourly;
  const airHourly = airQualityData.hourly;
  const weatherIndex = getLatestHourlyIndex(weatherHourly.time);
  const airIndex = getLatestHourlyIndex(airHourly.time);

  setSummaryValue(
    "temperatureValue",
    "temperatureStatus",
    weatherHourly.temperature_2m?.[weatherIndex],
    "°C",
    weatherHourly.time?.[weatherIndex]
  );
  setSummaryValue(
    "humidityValue",
    "humidityStatus",
    weatherHourly.relative_humidity_2m?.[weatherIndex],
    "%",
    weatherHourly.time?.[weatherIndex]
  );
  setSummaryValue(
    "precipitationValue",
    "precipitationStatus",
    weatherHourly.precipitation?.[weatherIndex],
    "mm",
    weatherHourly.time?.[weatherIndex]
  );
  setSummaryValue(
    "pm25Value",
    "pm25Status",
    airHourly.pm2_5?.[airIndex],
    "µg/m³",
    airHourly.time?.[airIndex]
  );
  setSummaryValue(
    "pm10Value",
    "pm10Status",
    airHourly.pm10?.[airIndex],
    "µg/m³",
    airHourly.time?.[airIndex]
  );
}

function getRangeCount() {
  return Number.parseInt(rangeSelect.value, 10);
}

function filterHourlyData(hourly, timestampKey = "time") {
  if (!hourly || !Array.isArray(hourly[timestampKey])) return { times: [], indices: [] };

  const times = hourly[timestampKey];
  const now = new Date();
  const nowParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);
  const getPart = (type) => nowParts.find((part) => part.type === type)?.value;
  const nowText = `${getPart("year")}-${getPart("month")}-${getPart("day")}T${getPart("hour")}:${getPart("minute")}`;

  let startIndex = times.findIndex((time) => typeof time === "string" && time >= nowText);
  if (startIndex < 0) startIndex = 0;

  const count = getRangeCount();
  const endIndex = Math.min(startIndex + count, times.length);
  const indices = Array.from({ length: Math.max(0, endIndex - startIndex) }, (_, i) => startIndex + i);
  return {
    times: indices.map((index) => times[index]),
    indices
  };
}

function chartTextLabels(times) {
  return times.map((time, index) => {
    const includeDate = getRangeCount() >= 48;
    const date = new Date(`${time.replace(" ", "T")}:00+08:00`);
    if (Number.isNaN(date.getTime())) return time;
    return new Intl.DateTimeFormat("en-PH", {
      ...(includeDate ? { month: "short", day: "numeric" } : {}),
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Manila"
    }).format(date);
  });
}

function commonChartOptions(yTitle, tooltipUnit) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        display: true,
        labels: {
          usePointStyle: true,
          pointStyle: "circle",
          boxWidth: 8,
          padding: 18,
          color: "#52677d",
          font: { size: 11, weight: "600" }
        }
      },
      tooltip: {
        callbacks: {
          label(context) {
            const value = isUsableNumber(context.parsed.y) ? context.parsed.y : "Unavailable";
            return `${context.dataset.label}: ${value}${tooltipUnit}`;
          }
        }
      }
    },
    scales: {
      x: {
        title: { display: true, text: "Time", color: "#637a90", font: { size: 11, weight: "600" } },
        grid: { color: "rgba(110, 137, 161, 0.1)", drawTicks: false },
        border: { color: "rgba(110, 137, 161, 0.22)" },
        ticks: { color: "#71839a", maxRotation: 0, autoSkip: true, maxTicksLimit: 8, font: { size: 10 } }
      },
      y: {
        beginAtZero: yTitle.includes("Precipitation"),
        title: { display: true, text: yTitle, color: "#637a90", font: { size: 11, weight: "600" } },
        grid: { color: "rgba(110, 137, 161, 0.14)", drawTicks: false },
        border: { display: false },
        ticks: { color: "#71839a", font: { size: 10 }, padding: 8 }
      }
    }
  };
}

const chartGlowPlugin = {
  id: "chartGlow",
  beforeDatasetDraw(chart, args) {
    const dataset = chart.data.datasets[args.index];
    const context = chart.ctx;
    context.save();
    context.shadowColor = typeof dataset.borderColor === "string"
      ? dataset.borderColor
      : "rgba(55, 127, 194, 0.75)";
    context.shadowBlur = 12;
    context.shadowOffsetX = 0;
    context.shadowOffsetY = 0;
  },
  afterDatasetDraw(chart) {
    chart.ctx.restore();
  }
};

function renderTemperatureChart() {
  const filtered = filterHourlyData(weatherData.hourly);
  const values = filtered.indices.map((index) => weatherData.hourly.temperature_2m?.[index] ?? null);

  temperatureChart = new Chart(document.getElementById("temperatureChart"), {
    type: "line",
    plugins: [chartGlowPlugin],
    data: {
      labels: chartTextLabels(filtered.times),
      datasets: [{
        label: "Temperature",
        data: values,
        borderColor: "#377fc2",
        backgroundColor: "rgba(55, 127, 194, 0.12)",
        borderWidth: 3,
        fill: true,
        pointRadius: 2,
        pointHoverRadius: 4,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "#377fc2",
        pointBorderWidth: 2,
        tension: 0.35,
        spanGaps: true
      }]
    },
    options: {
      ...commonChartOptions("Temperature (°C)", " °C"),
      plugins: {
        ...commonChartOptions("Temperature (°C)", " °C").plugins,
        title: {
          display: true,
          text: "Temperature Trends",
          color: "#153b66",
          font: { size: 16, weight: "700" },
          padding: { bottom: 14 }
        }
      }
    }
  });
}

function renderRainfallChart() {
  const filtered = filterHourlyData(weatherData.hourly);
  const values = filtered.indices.map((index) => weatherData.hourly.precipitation?.[index] ?? null);

  rainfallChart = new Chart(document.getElementById("rainfallChart"), {
    type: "bar",
    plugins: [chartGlowPlugin],
    data: {
      labels: chartTextLabels(filtered.times),
      datasets: [{
        label: "Precipitation",
        data: values,
        backgroundColor: "rgba(55, 127, 194, 0.72)",
        borderColor: "#377fc2",
        borderWidth: 1,
        borderRadius: 5,
        hoverBackgroundColor: "#5da7df",
        maxBarThickness: 20
      }]
    },
    options: {
      ...commonChartOptions("Precipitation (mm)", " mm"),
      plugins: {
        ...commonChartOptions("Precipitation (mm)", " mm").plugins,
        title: {
          display: true,
          text: "Rainfall Monitoring",
          color: "#153b66",
          font: { size: 16, weight: "700" },
          padding: { bottom: 14 }
        }
      }
    }
  });
}

function renderAirQualityChart() {
  const filtered = filterHourlyData(airQualityData.hourly);
  const pm25Values = filtered.indices.map((index) => airQualityData.hourly.pm2_5?.[index] ?? null);
  const pm10Values = filtered.indices.map((index) => airQualityData.hourly.pm10?.[index] ?? null);

  airQualityChart = new Chart(document.getElementById("airQualityChart"), {
    type: "line",
    plugins: [chartGlowPlugin],
    data: {
      labels: chartTextLabels(filtered.times),
      datasets: [
        {
          label: "PM2.5",
          data: pm25Values,
          borderColor: "#377fc2",
          backgroundColor: "rgba(55, 127, 194, 0.08)",
          borderWidth: 2.5,
          pointRadius: 2,
          pointHoverRadius: 4,
          pointBackgroundColor: "#ffffff",
          pointBorderColor: "#377fc2",
          pointBorderWidth: 2,
          tension: 0.25,
          spanGaps: true
        },
        {
          label: "PM10",
          data: pm10Values,
          borderColor: "#7b9eb7",
          backgroundColor: "rgba(123, 158, 183, 0.08)",
          borderWidth: 2.5,
          pointRadius: 2,
          pointHoverRadius: 4,
          pointBackgroundColor: "#ffffff",
          pointBorderColor: "#7b9eb7",
          pointBorderWidth: 2,
          tension: 0.25,
          spanGaps: true
        }
      ]
    },
    options: {
      ...commonChartOptions("Concentration (µg/m³)", " µg/m³"),
      plugins: {
        ...commonChartOptions("Concentration (µg/m³)", " µg/m³").plugins,
        title: {
          display: true,
          text: "Air Quality Comparison",
          color: "#153b66",
          font: { size: 16, weight: "700" },
          padding: { bottom: 14 }
        }
      }
    }
  });
}

function updateDashboard() {
  if (typeof Chart !== "function") {
    throw new Error("Chart.js could not be loaded.");
  }

  updateSummaryCards();
  destroyCharts();
  renderTemperatureChart();
  renderRainfallChart();
  renderAirQualityChart();
}

locationSelect.addEventListener("change", fetchDashboardData);
rangeSelect.addEventListener("change", () => {
  if (weatherData && airQualityData) {
    updateDashboard();
  }
});
refreshButton.addEventListener("click", fetchDashboardData);

setCurrentDate();
window.setInterval(setCurrentDate, 60 * 1000);
fetchDashboardData();