let unit = 'C';
let currentData = null;

function formatTemp(tempC) {
  if (unit === 'C') return Math.round(tempC) + "°C";
  else return Math.round(tempC * 9 / 5 + 32) + "°F";
}

function getEmoji(c) {
  if (c === 'sunny') return '☀️';
  if (c === 'cloudy') return '☁️';
  if (c === 'rain') return '🌧️';
  return '🌤️';
}

// Weather code from Open-Meteo -> sunny / cloudy / rain
function codeToCondition(code) {
  if (code === 0 || code === 1) return 'sunny';
  if (code === 2 || code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'cloudy';
  if (code >= 51 && code <= 67) return 'rain';
  if (code >= 71 && code <= 77) return 'rain';
  if (code >= 80 && code <= 82) return 'rain';
  if (code >= 95) return 'rain';
  return 'sunny';
}

// 1. City -> Latitude, Longitude
async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Network error");
  const data = await res.json();
  if (!data.results || data.results.length === 0) return null;
  return data.results[0];
}

// 2. Lat, Lon -> Weather
async function getWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Network error");
  const data = await res.json();
  return data;
}

function renderAll() {
  if (!currentData) return;
  document.getElementById('cityName').textContent = currentData.current.city;
  document.getElementById('currentTemp').textContent = getEmoji(currentData.current.condition) + " " + formatTemp(currentData.current.tempC);
  document.getElementById('currentCondition').textContent = currentData.current.condition;
  document.getElementById('currentHumidity').textContent = "Humidity " + currentData.current.humidity + "%";
  document.getElementById('currentWind').textContent = "Wind " + currentData.current.wind + " km/h";

  const box = document.getElementById('forecast');
  box.innerHTML = "";
  currentData.daily.forEach(day => {
    const dayName = new Date(day.date).toLocaleDateString('en', { weekday: 'short' });
    box.innerHTML += `<div><p>${dayName}</p><p>${getEmoji(day.condition)}</p><p>${formatTemp(day.tempC)}</p></div>`;
  });
}

async function loadWeather(city) {
  const msg = document.getElementById('searchMsg');
  try {
    msg.textContent = "Loading...";
    const place = await getCoordinates(city);
    if (!place) {
      msg.textContent = "City not found";
      return;
    }
    const w = await getWeather(place.latitude, place.longitude);

    const condition = codeToCondition(w.current.weather_code);
    const daily = w.daily.time.map((date, i) => {
      return {
        date: date,
        tempC: w.daily.temperature_2m_max[i],
        condition: codeToCondition(w.daily.weather_code[i])
      };
    });

    currentData = {
      current: {
        city: place.name,
        tempC: w.current.temperature_2m,
        condition: condition,
        humidity: w.current.relative_humidity_2m,
        wind: w.current.wind_speed_10m
      },
      daily: daily
    };
    msg.textContent = "";
    renderAll();
  } catch (error) {
    msg.textContent = "Network error. Please check your internet and try again.";
  }
}

document.getElementById('unitToggle').addEventListener('click', () => {
  unit = (unit === 'C') ? 'F' : 'C';
  document.getElementById('unitToggle').textContent = unit === 'C' ? "°C" : "°F";
  renderAll();
});

document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const city = document.getElementById('searchInput').value.trim();
  if (city === "") {
    document.getElementById('searchMsg').textContent = "Please enter a city name";
    return;
  }
  loadWeather(city);
});

// First load
loadWeather("Chennai");