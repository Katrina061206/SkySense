"use strict";

/* =========================================================
   SKYSENSE — WEATHER & AIR QUALITY DASHBOARD
   ========================================================= */

/* =========================
   CONFIGURATION
========================= */

const LOCATIONS = {
  ipil: {
    name: "Ipil, Zamboanga Sibugay",
    latitude: 7.78,
    longitude: 122.59
  },
  cagayan: {
    name: "Cagayan de Oro City",
    latitude: 8.4542,
    longitude: 124.6319
  },
  davao: {
    name: "Davao City",
    latitude: 7.1907,
    longitude: 125.4553
  }
};

const WEATHER_BASE_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_QUALITY_BASE_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

/* =========================
   DOM ELEMENTS
========================= */

const locationSelect = document.getElementById("locationSelect");
const rangeSelect = document.getElementById("rangeSelect");
const refreshButton = document.getElementById("refreshButton");

const originalRefreshButtonHTML = refreshButton
  ? refreshButton.innerHTML
  : "Refresh";

const loadingIndicator = document.getElementById("loadingIndicator");
const lastUpdated = document.getElementById("lastUpdated");
const errorMessage = document.getElementById("errorMessage");
const currentDate = document.getElementById("currentDate");

const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const themeToggle = document.getElementById("themeToggle");
const forecastDays = document.getElementById("forecastDays");

/* =========================
   DATA & CHART VARIABLES
========================= */

let weatherData = null;
let airQualityData = null;

let temperatureChart = null;
let rainfallChart = null;
let airQualityChart = null;

/* =========================
   DATE & TIME
========================= */

function setCurrentDate() {
  if (!currentDate) return;

  const now = new Date();

  currentDate.textContent = new Intl.DateTimeFormat("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila"
  }).format(now);

  currentDate.dateTime = now.toISOString();
}

function updateLastUpdated() {
  if (!lastUpdated) return;

  const now = new Date();

  lastUpdated.textContent = `Last updated: ${new Intl.DateTimeFormat(
    "en-PH",
    {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Asia/Manila"
    }
  ).format(now)}`;
}

/* =========================
   API URL BUILDERS
========================= */

function buildWeatherURL(location) {
  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    hourly: "temperature_2m,apparent_temperature,precipitation,precipitation_probability,relative_humidity_2m",
    daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code",
    timezone: "Asia/Manila",
    forecast_days: "7"
  });

  return `${WEATHER_BASE_URL}?${params.toString()}`;
}

function buildAirQualityURL(location) {
  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    hourly: "pm2_5,pm10",
    timezone: "Asia/Manila",
    forecast_days: "7"
  });

  return `${AIR_QUALITY_BASE_URL}?${params.toString()}`;
}

/* =========================
   LOADING STATE
========================= */

function setLoading(isLoading) {
  if (loadingIndicator) {
    loadingIndicator.hidden = !isLoading;
  }

  if (refreshButton) {
    refreshButton.disabled = isLoading;
  }

  if (isLoading) {
    if (loadingIndicator) {
      loadingIndicator.textContent =
        "Updating weather and air quality data...";
    }

    if (refreshButton) {
      refreshButton.textContent = "Refreshing...";
    }
  } else {
    if (loadingIndicator) {
      loadingIndicator.textContent = "Data update complete.";
    }

    if (refreshButton) {
      refreshButton.innerHTML = originalRefreshButtonHTML;
    }
  }
}

/* =========================
   ERROR HANDLING
========================= */

function showError(message) {
  if (!errorMessage) return;

  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function hideError() {
  if (!errorMessage) return;

  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

/* =========================
   DATA VALIDATION
========================= */

function isValidWeatherData(data) {
  return (
    data &&
    data.hourly &&
    data.daily &&
    Array.isArray(data.hourly.time) &&
    Array.isArray(data.hourly.temperature_2m) &&
    Array.isArray(data.hourly.apparent_temperature) &&
    Array.isArray(data.hourly.precipitation) &&
    Array.isArray(data.hourly.precipitation_probability) &&
    Array.isArray(data.hourly.relative_humidity_2m) &&
    Array.isArray(data.daily.time) &&
    Array.isArray(data.daily.temperature_2m_max) &&
    Array.isArray(data.daily.temperature_2m_min) &&
    Array.isArray(data.daily.precipitation_sum) &&
    Array.isArray(data.daily.weather_code)
  );
}

function isValidAirQualityData(data) {
  return (
    data &&
    data.hourly &&
    Array.isArray(data.hourly.time) &&
    Array.isArray(data.hourly.pm2_5) &&
    Array.isArray(data.hourly.pm10)
  );
}

/* =========================
   FETCH DASHBOARD DATA
========================= */

async function fetchDashboardData() {
  const locationKey = locationSelect ? locationSelect.value : "ipil";
  const location = LOCATIONS[locationKey];

  if (!location) {
    showError("Invalid location selected.");
    return;
  }

  setLoading(true);
  hideError();

  try {
    const [weatherResponse, airQualityResponse] = await Promise.all([
      fetch(buildWeatherURL(location)),
      fetch(buildAirQualityURL(location))
    ]);

    if (!weatherResponse.ok) {
      throw new Error("Weather API request failed.");
    }

    if (!airQualityResponse.ok) {
      throw new Error("Air quality API request failed.");
    }

    const [weatherResult, airQualityResult] = await Promise.all([
      weatherResponse.json(),
      airQualityResponse.json()
    ]);

    if (!isValidWeatherData(weatherResult)) {
      throw new Error("Weather data format is invalid.");
    }

    if (!isValidAirQualityData(airQualityResult)) {
      throw new Error("Air quality data format is invalid.");
    }

    weatherData = weatherResult;
    airQualityData = airQualityResult;

    updateDashboard();
    updateLastUpdated();

  } catch (error) {
    console.error("SkySense error:", error);

    clearDashboard();

    showError(
      "Unable to load weather data. Please check your internet connection and try again."
    );

  } finally {
    setLoading(false);
  }
}
/* =========================================================
   TEMPERATURE OVERVIEW
   ========================================================= */

function updateTemperatureOverview() {
  if (!weatherData || !weatherData.hourly || !weatherData.daily) {
    return;
  }

  const hourly = weatherData.hourly;
  const daily = weatherData.daily;

  const index = getLatestHourlyIndex(hourly.time);

  const temperature = hourly.temperature_2m[index];
  const feelsLike = hourly.apparent_temperature[index];
  const high = daily.temperature_2m_max[0];
  const low = daily.temperature_2m_min[0];

  const location = LOCATIONS[
    locationSelect ? locationSelect.value : "ipil"
  ];

  const status = getTemperatureStatus(temperature);

  setSummaryValue(
    "temperatureHeroValue",
    formatNumber(temperature, 1)
  );

  setSummaryStatus(
    "temperatureHeroStatus",
    status.text,
    status.className
  );

  setSummaryValue(
    "temperatureFeelsLike",
    `${formatNumber(feelsLike, 1)}°C`
  );

  setSummaryValue(
    "temperatureHigh",
    `${formatNumber(high, 0)}°`
  );

  setSummaryValue(
    "temperatureLow",
    `${formatNumber(low, 0)}°`
  );

  setSummaryValue(
    "temperatureRange",
    `${formatNumber(low, 0)}° – ${formatNumber(high, 0)}°`
  );

  const locationElement =
    document.getElementById("temperatureLocation");

  if (locationElement && location) {
    locationElement.textContent = location.name;
  }
}
/* =========================
   CLEAR DASHBOARD
========================= */

function clearDashboard() {
  const valueIDs = [
    "temperatureValue",
    "humidityValue",
    "precipitationValue",
    "pm25Value",
    "pm10Value",

    "temperatureHeroValue",
    "temperatureHeroStatus",
    "temperatureFeelsLike",
    "temperatureHigh",
    "temperatureLow",
    "temperatureRange",

    "rainfallHeroValue",
    "rainfallHeroStatus",
    "rainfallHeroProbability",
    "rainfallLocation",
    "rainfallProbability",
    "rainfallIntensity",
    "rainfallNext24Hours",

    /* NEW AIR QUALITY OVERVIEW */
    "airQualityLocation",
    "pm25HeroValue",
    "pm25HeroStatus",
    "pm10OverviewValue",
    "airQualityOverallStatus",
    "airQualityStatusDescription"
  ];

  valueIDs.forEach((id) => {
    const element = document.getElementById(id);
    if (element) element.textContent = "--";
  });

  const statusIDs = [
    "temperatureStatus",
    "humidityStatus",
    "precipitationStatus",
    "pm25Status",
    "pm10Status",
    "pm25HeroStatus",
    "airQualityOverallStatus",
    "rainfallHeroStatus",
    "rainfallIntensity"
  ];

  statusIDs.forEach((id) => {
    const element = document.getElementById(id);

    if (element) {
      element.textContent = "Waiting for data";

      element.classList.remove(
        "status-good",
        "status-moderate",
        "status-warning",
        "status-danger"
      );
    }
  });

  const temperatureLocationElement =
    document.getElementById("temperatureLocation");

  if (temperatureLocationElement) {
    temperatureLocationElement.textContent = "Selected location";
  }

  const rainfallLocationElement =
    document.getElementById("rainfallLocation");

  if (rainfallLocationElement) {
    rainfallLocationElement.textContent = "Selected location";
  }

  const airLocationElement =
    document.getElementById("airQualityLocation");

  if (airLocationElement) {
    airLocationElement.textContent = "Selected location";
  }

  destroyCharts();

  if (forecastDays) {
    forecastDays.innerHTML = `
      <p class="forecast-placeholder">
        Forecast data unavailable.
      </p>
    `;
  }
}

/* =========================
   CHART MANAGEMENT
========================= */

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

/* =========================
   NUMBER FORMATTING
========================= */

function formatNumber(value, decimals = 1) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "--";
  }

  return Number(value).toFixed(decimals);
}

/* =========================
   TIME HELPERS
========================= */

function getLatestHourlyIndex(times) {
  if (!Array.isArray(times) || times.length === 0) return 0;

  const now = new Date();
  let latestIndex = 0;

  for (let i = 0; i < times.length; i++) {
    const time = new Date(times[i]);

    if (time <= now) {
      latestIndex = i;
    } else {
      break;
    }
  }

  return latestIndex;
}

function formatTime(timeString) {
  return new Intl.DateTimeFormat("en-PH", {
    hour: "numeric",
    timeZone: "Asia/Manila"
  }).format(new Date(timeString));
}

function formatDate(timeString) {
  const date = new Date(`${timeString}T12:00:00`);

  return new Intl.DateTimeFormat("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(date);
}

/* =========================
   SUMMARY CARD HELPERS
========================= */

function setSummaryValue(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function setSummaryStatus(id, text, statusClass = "") {
  const element = document.getElementById(id);
  if (!element) return;

  element.textContent = text;

  element.classList.remove(
    "status-good",
    "status-moderate",
    "status-warning",
    "status-danger"
  );

  if (statusClass) {
    element.classList.add(statusClass);
  }
}

/* =========================
   TEMPERATURE STATUS
========================= */

function getTemperatureStatus(value) {
  if (!Number.isFinite(Number(value))) {
    return { text: "Unavailable", className: "" };
  }

  if (value < 20) {
    return { text: "Cool", className: "status-good" };
  }

  if (value < 30) {
    return { text: "Comfortable", className: "status-moderate" };
  }

  if (value < 35) {
    return { text: "Warm", className: "status-warning" };
  }

  return { text: "Hot", className: "status-danger" };
}

/* =========================
   HUMIDITY STATUS
========================= */

function getHumidityStatus(value) {
  if (!Number.isFinite(Number(value))) {
    return { text: "Unavailable", className: "" };
  }

  if (value < 30) {
    return { text: "Low humidity", className: "status-warning" };
  }

  if (value <= 60) {
    return { text: "Comfortable", className: "status-good" };
  }

  if (value <= 80) {
    return { text: "Humid", className: "status-moderate" };
  }

  return { text: "Very humid", className: "status-warning" };
}

/* =========================
   PRECIPITATION STATUS
========================= */

function getPrecipitationStatus(value) {
  if (!Number.isFinite(Number(value))) {
    return { text: "Unavailable", className: "" };
  }

  if (value === 0) {
    return { text: "No expected rainfall", className: "status-good" };
  }

  if (value < 2.5) {
    return { text: "Light rainfall", className: "status-moderate" };
  }

  if (value < 7.5) {
    return { text: "Moderate rainfall", className: "status-warning" };
  }

  return { text: "Heavy rainfall", className: "status-danger" };
}

/* =========================
   AIR QUALITY STATUS
========================= */

function getPM25Status(value) {
  if (!Number.isFinite(Number(value))) {
    return { text: "Unavailable", className: "" };
  }

  if (value <= 12) {
    return { text: "Good", className: "status-good" };
  }

  if (value <= 35.4) {
    return { text: "Moderate", className: "status-moderate" };
  }

  if (value <= 55.4) {
    return {
      text: "Unhealthy for sensitive groups",
      className: "status-warning"
    };
  }

  if (value <= 150.4) {
    return { text: "Unhealthy", className: "status-danger" };
  }

  return { text: "Very unhealthy", className: "status-danger" };
}

function getPM10Status(value) {
  if (!Number.isFinite(Number(value))) {
    return { text: "Unavailable", className: "" };
  }

  if (value <= 54) {
    return { text: "Good", className: "status-good" };
  }

  if (value <= 154) {
    return { text: "Moderate", className: "status-moderate" };
  }

  if (value <= 254) {
    return {
      text: "Unhealthy for sensitive groups",
      className: "status-warning"
    };
  }

  if (value <= 354) {
    return { text: "Unhealthy", className: "status-danger" };
  }

  return { text: "Very unhealthy", className: "status-danger" };
}

/* =========================================================
   RAINFALL STATUS & HELPERS
   ========================================================= */

function getRainfallIntensity(value) {
  if (!Number.isFinite(Number(value))) {
    return { text: "Unavailable", className: "" };
  }

  if (value <= 0) {
    return { text: "No Rain", className: "status-good" };
  }

  if (value < 2.5) {
    return { text: "Light", className: "status-moderate" };
  }

  if (value < 7.5) {
    return { text: "Moderate", className: "status-warning" };
  }

  if (value <= 15) {
    return { text: "Heavy", className: "status-danger" };
  }

  return { text: "Very Heavy", className: "status-danger" };
}

function getNext24HourProbability(times, probabilities) {
  if (
    !Array.isArray(times) ||
    !Array.isArray(probabilities) ||
    times.length === 0 ||
    probabilities.length === 0
  ) {
    return null;
  }

  const currentIndex = getLatestHourlyIndex(times);
  const endIndex = Math.min(currentIndex + 24, probabilities.length);

  const values = probabilities.slice(currentIndex, endIndex);
  const validValues = values.filter((value) =>
    Number.isFinite(Number(value))
  );

  if (validValues.length === 0) return null;

  return Math.max(...validValues);
}

function getNext24HourRainfall(times, precipitation) {
  if (
    !Array.isArray(times) ||
    !Array.isArray(precipitation) ||
    times.length === 0 ||
    precipitation.length === 0
  ) {
    return null;
  }

  const currentIndex = getLatestHourlyIndex(times);
  const endIndex = Math.min(currentIndex + 24, precipitation.length);

  const values = precipitation.slice(currentIndex, endIndex);
  const validValues = values.filter((value) =>
    Number.isFinite(Number(value))
  );

  if (validValues.length === 0) return null;

  return validValues.reduce(
    (total, value) => total + Number(value),
    0
  );
}

/* =========================
   UPDATE SUMMARY CARDS
========================= */

function updateSummaryCards() {
  if (!weatherData || !airQualityData) return;

  const weatherHourly = weatherData.hourly;
  const airHourly = airQualityData.hourly;

  const weatherIndex = getLatestHourlyIndex(weatherHourly.time);
  const airIndex = getLatestHourlyIndex(airHourly.time);

  const temperature = weatherHourly.temperature_2m[weatherIndex];
  const humidity = weatherHourly.relative_humidity_2m[weatherIndex];
  const precipitation = weatherHourly.precipitation[weatherIndex];

  const pm25 = airHourly.pm2_5[airIndex];
  const pm10 = airHourly.pm10[airIndex];

  setSummaryValue("temperatureValue", formatNumber(temperature));
  setSummaryValue("humidityValue", formatNumber(humidity, 0));
  setSummaryValue("precipitationValue", formatNumber(precipitation));
  setSummaryValue("pm25Value", formatNumber(pm25));
  setSummaryValue("pm10Value", formatNumber(pm10));

  const temperatureStatus = getTemperatureStatus(temperature);
  setSummaryStatus(
    "temperatureStatus",
    temperatureStatus.text,
    temperatureStatus.className
  );

  const humidityStatus = getHumidityStatus(humidity);
  setSummaryStatus(
    "humidityStatus",
    humidityStatus.text,
    humidityStatus.className
  );

  const precipitationStatus = getPrecipitationStatus(precipitation);
  setSummaryStatus(
    "precipitationStatus",
    precipitationStatus.text,
    precipitationStatus.className
  );

  const pm25Status = getPM25Status(pm25);
  setSummaryStatus(
    "pm25Status",
    pm25Status.text,
    pm25Status.className
  );

  const pm10Status = getPM10Status(pm10);
  setSummaryStatus(
    "pm10Status",
    pm10Status.text,
    pm10Status.className
  );
}

/* =========================================================
   AIR QUALITY OVERVIEW — FIXED & CONNECTED
   ========================================================= */

function updateAirQualityOverview(pm25, pm10, locationName) {
  const pm25Hero = document.getElementById("pm25HeroValue");
  const pm25HeroStatus = document.getElementById("pm25HeroStatus");
  const pm10Overview = document.getElementById("pm10OverviewValue");
  const overallStatus = document.getElementById("airQualityOverallStatus");
  const statusDescription = document.getElementById("airQualityStatusDescription");
  const airLocation = document.getElementById("airQualityLocation");

  if (
    pm25 == null ||
    pm10 == null ||
    !Number.isFinite(Number(pm25)) ||
    !Number.isFinite(Number(pm10))
  ) {
    return;
  }

  pm25 = Number(pm25);
  pm10 = Number(pm10);

  const status = getPM25Status(pm25);

  let description;

  if (pm25 <= 12) {
    description = "Air quality is relatively clean.";
  } else if (pm25 <= 35.4) {
    description = "Some particles are present in the air.";
  } else if (pm25 <= 55.4) {
    description = "Particle levels are elevated. Sensitive individuals should take care.";
  } else if (pm25 <= 150.4) {
    description = "Air pollution is unhealthy. Consider limiting outdoor exposure.";
  } else {
    description = "Very high particle concentration detected. Avoid prolonged outdoor exposure.";
  }

  /* PM2.5 hero value */
  if (pm25Hero) {
    pm25Hero.textContent = pm25.toFixed(1);
  }

  /* PM2.5 hero status */
  setSummaryStatus(
    "pm25HeroStatus",
    status.text,
    status.className
  );

  /* PM10 value with unit */
  if (pm10Overview) {
    pm10Overview.innerHTML = `${pm10.toFixed(1)} <span>µg/m³</span>`;
  }

  /* Overall air quality status */
  setSummaryStatus(
    "airQualityOverallStatus",
    status.text,
    status.className
  );

  /* Description */
  if (statusDescription) {
    statusDescription.textContent = description;
  }

  /* Location */
  if (airLocation) {
    airLocation.textContent = locationName || "Selected location";
  }
}

/* =========================================================
   UPDATE RAINFALL OVERVIEW
   ========================================================= */

function updateRainfallOverview() {
  if (!weatherData || !weatherData.hourly || !weatherData.daily) return;

  const hourly = weatherData.hourly;
  const daily = weatherData.daily;

  const location = LOCATIONS[
    locationSelect ? locationSelect.value : "ipil"
  ];

  const todayRainfall = daily.precipitation_sum[0];

  const probability = getNext24HourProbability(
    hourly.time,
    hourly.precipitation_probability
  );

  const next24Rainfall = getNext24HourRainfall(
    hourly.time,
    hourly.precipitation
  );

  const intensity = getRainfallIntensity(todayRainfall);

  const locationElement = document.getElementById("rainfallLocation");

  if (locationElement && location) {
    locationElement.textContent = location.name;
  }

  setSummaryValue("rainfallHeroValue", formatNumber(todayRainfall, 1));

  setSummaryStatus(
    "rainfallHeroStatus",
    intensity.text,
    intensity.className
  );

  const probabilityText =
    probability === null
      ? "--%"
      : `${formatNumber(probability, 0)}%`;

  setSummaryValue("rainfallHeroProbability", probabilityText);
  setSummaryValue("rainfallProbability", probabilityText);

  setSummaryStatus(
    "rainfallIntensity",
    intensity.text,
    intensity.className
  );

  setSummaryValue(
    "rainfallNext24Hours",
    next24Rainfall === null
      ? "-- mm"
      : `${formatNumber(next24Rainfall, 1)} mm`
  );
}

/* =========================
   FORECAST WEATHER ICONS
========================= */

function getWeatherIcon(code) {
  if (code === 0) return "☀️";
  if ([1, 2].includes(code)) return "🌤️";
  if (code === 3) return "☁️";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 56, 57].includes(code)) return "🌦️";
  if ([61, 63, 65, 66, 67].includes(code)) return "🌧️";
  if ([71, 73, 75, 77].includes(code)) return "❄️";
  if ([80, 81, 82].includes(code)) return "🌧️";
  if ([85, 86].includes(code)) return "🌨️";
  if ([95, 96, 99].includes(code)) return "⛈️";
  return "🌡️";
}

function getWeatherDescription(code) {
  if (code === 0) return "Clear sky";
  if ([1, 2].includes(code)) return "Partly cloudy";
  if (code === 3) return "Cloudy";
  if ([45, 48].includes(code)) return "Fog";
  if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
  if ([61, 63, 65, 66, 67].includes(code)) return "Rain";
  if ([71, 73, 75, 77].includes(code)) return "Snow";
  if ([80, 81, 82].includes(code)) return "Rain showers";
  if ([85, 86].includes(code)) return "Snow showers";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Weather conditions";
}

/* =========================
   7-DAY FORECAST
========================= */

function renderForecast() {
  if (!forecastDays || !weatherData || !weatherData.daily) return;

  const daily = weatherData.daily;

  if (
    !Array.isArray(daily.time) ||
    !Array.isArray(daily.temperature_2m_max) ||
    !Array.isArray(daily.temperature_2m_min) ||
    !Array.isArray(daily.precipitation_sum) ||
    !Array.isArray(daily.weather_code)
  ) {
    forecastDays.innerHTML = `
      <p class="forecast-placeholder">
        Forecast data unavailable.
      </p>
    `;
    return;
  }

  forecastDays.innerHTML = "";

  daily.time.forEach((date, index) => {
    const maxTemperature = daily.temperature_2m_max[index];
    const minTemperature = daily.temperature_2m_min[index];
    const precipitation = daily.precipitation_sum[index];
    const weatherCode = daily.weather_code[index];

    const card = document.createElement("article");
    card.className = "forecast-card";

    if (index === 0) {
      card.classList.add("forecast-today");
    }

    card.innerHTML = `
      <p class="forecast-day">
        ${index === 0 ? "Today" : formatDate(date)}
      </p>

      <p class="forecast-date">
        ${formatDate(date)}
      </p>

      <div class="forecast-weather-icon">
        ${getWeatherIcon(weatherCode)}
      </div>

      <p class="forecast-condition">
        ${getWeatherDescription(weatherCode)}
      </p>

      <div class="forecast-temperature">
        <span class="forecast-high">
          ${formatNumber(maxTemperature, 0)}°
        </span>

        <span class="forecast-low">
          ${formatNumber(minTemperature, 0)}°
        </span>
      </div>

      <p class="forecast-rain">
        🌧️ ${formatNumber(precipitation, 1)} mm
      </p>
    `;

    forecastDays.appendChild(card);
  });
}

/* =========================
   CHART RANGE FILTERING
========================= */

function filterHourlyData(times, values, hours) {
  const currentIndex = getLatestHourlyIndex(times);
  const startIndex = currentIndex;
  const endIndex = Math.min(currentIndex + hours, times.length);

  return {
    labels: times.slice(startIndex, endIndex),
    values: values.slice(startIndex, endIndex)
  };
}

function chartTextLabels(times, hours) {
  return times.map((time) => {
    const date = new Date(time);

    if (hours === 24) {
      return date.toLocaleTimeString("en-PH", {
        hour: "numeric",
        timeZone: "Asia/Manila"
      });
    }

    return date.toLocaleString("en-PH", {
      weekday: "short",
      hour: "numeric",
      timeZone: "Asia/Manila"
    });
  });
}

/* =========================
   CHART THEME
========================= */

function isDarkMode() {
  return document.body.classList.contains("dark-mode");
}

function getChartColors() {
  const dark = isDarkMode();

  return {
    text: dark ? "#dce6f5" : "#52627a",
    grid: dark ? "rgba(255,255,255,0.09)" : "rgba(20,45,80,0.08)",
    tooltipBackground: dark ? "#17243a" : "#ffffff",
    tooltipText: dark ? "#f4f7ff" : "#1c2c45",
    temperature: "#f59e0b",
    rainfall: "#38bdf8",
    pm25: "#8b5cf6",
    pm10: "#14b8a6"
  };
}

function commonChartOptions(unit) {
  const colors = getChartColors();

  return {
    responsive: true,
    maintainAspectRatio: false,

    interaction: {
      intersect: false,
      mode: "index"
    },

    plugins: {
      legend: {
        labels: {
          color: colors.text,
          usePointStyle: true,
          boxWidth: 8,
          padding: 18,
          font: { size: 12 }
        }
      },

      tooltip: {
        backgroundColor: colors.tooltipBackground,
        titleColor: colors.tooltipText,
        bodyColor: colors.tooltipText,
        borderColor: colors.grid,
        borderWidth: 1,

        callbacks: {
          label(context) {
            return `${context.dataset.label}: ${formatNumber(
              context.parsed.y
            )} ${unit}`;
          }
        }
      }
    },

    scales: {
      x: {
        ticks: {
          color: colors.text,
          maxTicksLimit: 6,
          maxRotation: 0,
          minRotation: 0,
          font: { size: 11 }
        },
        grid: { display: false }
      },

      y: {
        ticks: {
          color: colors.text,
          maxTicksLimit: 6,
          font: { size: 11 }
        },
        grid: { color: colors.grid }
      }
    }
  };
}

/* =========================
   CHART GLOW PLUGIN
========================= */

const chartGlowPlugin = {
  id: "chartGlow",

  beforeDatasetDraw(chart, args) {
    if (args.datasetIndex === 0) {
      chart.ctx.save();
      chart.ctx.shadowBlur = 12;
      chart.ctx.shadowColor = "rgba(59,130,246,0.25)";
    }
  },

  afterDatasetDraw(chart, args) {
    if (args.datasetIndex === 0) {
      chart.ctx.restore();
    }
  }
};

/* =========================
   TEMPERATURE CHART
========================= */

function renderTemperatureChart() {
  if (!weatherData) return;

  const canvas = document.getElementById("temperatureChart");
  if (!canvas) return;

  const hours = Number(rangeSelect ? rangeSelect.value : 24);

  const filtered = filterHourlyData(
    weatherData.hourly.time,
    weatherData.hourly.temperature_2m,
    hours
  );

  const labels = chartTextLabels(filtered.labels, hours);
  const colors = getChartColors();

  if (temperatureChart) temperatureChart.destroy();

  const ctx = canvas.getContext("2d");

  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);

  gradient.addColorStop(0, "rgba(245, 158, 11, 0.30)");
  gradient.addColorStop(0.55, "rgba(245, 158, 11, 0.10)");
  gradient.addColorStop(1, "rgba(245, 158, 11, 0.015)");

  const baseOptions = commonChartOptions("°C");

  temperatureChart = new Chart(canvas, {
    type: "line",

    data: {
      labels,
      datasets: [{
        label: "Temperature",
        data: filtered.values,
        borderColor: "#f59e0b",
        backgroundColor: gradient,
        borderWidth: 3,
        pointRadius: 2.5,
        pointHoverRadius: 7,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "#f59e0b",
        pointBorderWidth: 2,
        tension: 0.42,
        fill: true
      }]
    },

    options: {
      ...baseOptions,

      layout: {
        padding: { top: 8, right: 8, bottom: 4, left: 4 }
      },

      scales: {
        x: {
          ...baseOptions.scales.x,
          grid: { display: false }
        },

        y: {
          ...baseOptions.scales.y,
          title: {
            display: true,
            text: "Temperature (°C)",
            color: colors.text,
            font: { size: 11, weight: "bold" }
          }
        }
      },

      plugins: {
        ...baseOptions.plugins,

        legend: { display: false },

        tooltip: {
          ...baseOptions.plugins.tooltip,
          displayColors: false,
          padding: 12,

          titleFont: { size: 12, weight: "bold" },
          bodyFont: { size: 13, weight: "bold" },

          callbacks: {
            label(context) {
              return `${context.parsed.y.toFixed(1)} °C`;
            }
          }
        }
      }
    },

    plugins: [chartGlowPlugin]
  });
}

/* =========================
   RAINFALL CHART
========================= */

function renderRainfallChart() {
  if (!weatherData) return;

  const canvas = document.getElementById("rainfallChart");
  if (!canvas) return;

  const hours = Number(rangeSelect ? rangeSelect.value : 24);

  const filtered = filterHourlyData(
    weatherData.hourly.time,
    weatherData.hourly.precipitation,
    hours
  );

  const labels = chartTextLabels(filtered.labels, hours);
  const colors = getChartColors();

  if (rainfallChart) rainfallChart.destroy();

  const baseOptions = commonChartOptions("mm");

  rainfallChart = new Chart(canvas, {
    type: "bar",

    data: {
      labels,
      datasets: [{
        label: "Rainfall",
        data: filtered.values,
        backgroundColor: colors.rainfall,
        borderColor: colors.rainfall,
        borderRadius: 5,
        borderSkipped: false
      }]
    },

    options: {
      ...baseOptions,

      scales: {
        x: {
          ...baseOptions.scales.x,
          grid: { display: false }
        },

        y: {
          ...baseOptions.scales.y,
          beginAtZero: true,

          title: {
            display: true,
            text: "Rainfall (mm)",
            color: colors.text,
            font: { size: 11, weight: "bold" }
          }
        }
      },

      plugins: {
        ...baseOptions.plugins,

        tooltip: {
          ...baseOptions.plugins.tooltip,

          callbacks: {
            label(context) {
              return `Rainfall: ${formatNumber(context.parsed.y, 1)} mm`;
            }
          }
        }
      }
    }
  });
}

/* =========================
   AIR QUALITY CHART
========================= */

function renderAirQualityChart() {
  if (!airQualityData) return;

  const canvas = document.getElementById("airQualityChart");
  if (!canvas) return;

  const hours = Number(rangeSelect ? rangeSelect.value : 24);

  const filteredPM25 = filterHourlyData(
    airQualityData.hourly.time,
    airQualityData.hourly.pm2_5,
    hours
  );

  const filteredPM10 = filterHourlyData(
    airQualityData.hourly.time,
    airQualityData.hourly.pm10,
    hours
  );

  const labels = chartTextLabels(filteredPM25.labels, hours);
  const colors = getChartColors();

  if (airQualityChart) airQualityChart.destroy();

  airQualityChart = new Chart(canvas, {
    type: "line",

    data: {
      labels,

      datasets: [
        {
          label: "PM2.5",
          data: filteredPM25.values,
          borderColor: colors.pm25,
          backgroundColor: "rgba(139,92,246,0.10)",
          borderWidth: 2.5,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.35,
          fill: false
        },

        {
          label: "PM10",
          data: filteredPM10.values,
          borderColor: colors.pm10,
          backgroundColor: "rgba(20,184,166,0.10)",
          borderWidth: 2.5,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.35,
          fill: false
        }
      ]
    },

    options: commonChartOptions("µg/m³")
  });
}

/* =========================
   UPDATE ALL CHARTS
========================= */

function updateCharts() {
  renderTemperatureChart();
  renderRainfallChart();
  renderAirQualityChart();
}

/* =========================
   UPDATE DASHBOARD
========================= */

function updateDashboard() {
  updateSummaryCards();
  updateTemperatureOverview();
  updateRainfallOverview();

  /* NEW: CONNECT AIR QUALITY OVERVIEW */
  if (airQualityData && airQualityData.hourly) {
    const airHourly = airQualityData.hourly;
    const airIndex = getLatestHourlyIndex(airHourly.time);

    const currentPM25 = airHourly.pm2_5[airIndex];
    const currentPM10 = airHourly.pm10[airIndex];

    const location = LOCATIONS[
      locationSelect ? locationSelect.value : "ipil"
    ];

    updateAirQualityOverview(
      currentPM25,
      currentPM10,
      location ? location.name : "Selected location"
    );
  }

  renderForecast();
  updateCharts();
}

/* =========================
   DARK / LIGHT MODE
========================= */

function applyTheme(theme) {
  const isDark = theme === "dark";

  document.body.classList.toggle("dark-mode", isDark);

  if (themeToggle) {
    themeToggle.textContent = isDark ? "☀️" : "🌙";

    themeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    themeToggle.setAttribute(
      "title",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  try {
    localStorage.setItem("skysense-theme", theme);
  } catch (error) {
    console.warn("Unable to save theme preference.");
  }

  if (weatherData && airQualityData) {
    updateCharts();
  }
}

function initializeTheme() {
  let savedTheme = "light";

  try {
    savedTheme = localStorage.getItem("skysense-theme") || "light";
  } catch (error) {
    savedTheme = "light";
  }

  applyTheme(savedTheme);
}

/* =========================
   SIDEBAR MENU
========================= */

function openSidebar() {
  if (!sidebar) return;

  sidebar.classList.add("open");

  if (sidebarOverlay) {
    sidebarOverlay.classList.add("active");
  }

  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close navigation menu");
  }

  document.body.classList.add("sidebar-open");
}

function closeSidebar() {
  if (!sidebar) return;

  sidebar.classList.remove("open");

  if (sidebarOverlay) {
    sidebarOverlay.classList.remove("active");
  }

  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
  }

  document.body.classList.remove("sidebar-open");
}

function toggleSidebar() {
  if (!sidebar) return;

  if (sidebar.classList.contains("open")) {
    closeSidebar();
  } else {
    openSidebar();
  }
}

/* =========================
   SIDEBAR NAVIGATION
========================= */

function initializeNavigation() {
  const navLinks = document.querySelectorAll(".nav-link");

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.forEach((navLink) => {
        navLink.classList.remove("active");
      });

      link.classList.add("active");
      closeSidebar();
    });
  });
}

/* =========================
   EVENT LISTENERS
========================= */

if (refreshButton) {
  refreshButton.addEventListener("click", fetchDashboardData);
}

if (locationSelect) {
  locationSelect.addEventListener("change", fetchDashboardData);
}

if (rangeSelect) {
  rangeSelect.addEventListener("change", updateCharts);
}

if (menuToggle) {
  menuToggle.addEventListener("click", toggleSidebar);
}

if (sidebarOverlay) {
  sidebarOverlay.addEventListener("click", closeSidebar);
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const nextTheme = isDarkMode() ? "light" : "dark";
    applyTheme(nextTheme);
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSidebar();
  }
});

/* =========================
   INITIALIZATION
========================= */

setCurrentDate();
initializeTheme();
initializeNavigation();
fetchDashboardData();