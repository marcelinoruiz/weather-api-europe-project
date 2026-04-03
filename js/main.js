const citySelect = document.getElementById("ciudad");
const resultContainer = document.getElementById("resultado");

const weatherLabels = {
    clear: "Despejado",
    pcloudy: "Parcialmente nublado",
    pcloudyday: "Parcialmente nublado",
    pcloudynight: "Parcialmente nublado por la noche",
    mcloudy: "Mayormente nublado",
    mcloudyday: "Mayormente nublado",
    mcloudynight: "Mayormente nublado por la noche",
    cloudy: "Nublado",
    cloudyday: "Nublado",
    cloudynight: "Nublado por la noche",
    humid: "Húmedo",
    lightrain: "Lluvia ligera",
    oshower: "Chubascos ocasionales",
    ishower: "Chubascos aislados",
    lightsnow: "Nieve ligera",
    rain: "Lluvia",
    snow: "Nieve",
    rainsnow: "Lluvia y nieve",
    tsrain: "Tormenta con lluvia",
    tstorm: "Tormenta",
    windy: "Viento",
    fog: "Niebla"
};

const weatherImageMap = {
    clear: "clear.png",
    pcloudy: "pcloudy.png",
    pcloudyday: "pcloudy.png",
    pcloudynight: "pcloudy.png",
    mcloudy: "mcloudy.png",
    mcloudyday: "mcloudy.png",
    mcloudynight: "mcloudy.png",
    cloudy: "cloudy.png",
    cloudyday: "cloudy.png",
    cloudynight: "cloudy.png",
    humid: "humid.png",
    lightrain: "lightrain.png",
    oshower: "oshower.png",
    ishower: "ishower.png",
    lightsnow: "lightsnow.png",
    rain: "rain.png",
    snow: "snow.png",
    rainsnow: "rainsnow.png",
    tsrain: "tsrain.png",
    tstorm: "tstorm.png",
    windy: "windy.png",
    fog: "fog.png"
};

function formatDate(dateValue) {
    return dateValue.toLocaleDateString("es-ES", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function buildForecastDate(initValue, timepoint) {
    const year = Number(initValue.slice(0, 4));
    const month = Number(initValue.slice(4, 6)) - 1;
    const day = Number(initValue.slice(6, 8));
    const hour = Number(initValue.slice(8, 10));

    const initDate = new Date(year, month, day, hour);
    initDate.setHours(initDate.getHours() + Number(timepoint));

    return initDate;
}

function getDayKey(dateValue) {
    const year = dateValue.getFullYear();
    const month = String(dateValue.getMonth() + 1).padStart(2, "0");
    const day = String(dateValue.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function groupForecastByDay(dataseries, initValue) {
    const groupedForecast = new Map();

    dataseries.forEach((entry) => {
        const forecastDate = buildForecastDate(initValue, entry.timepoint);
        const dayKey = getDayKey(forecastDate);
        const currentTemperature = Number(entry.temp2m);
        const currentWeather = weatherLabels[entry.weather] || entry.weather;
        const currentWeatherCode = entry.weather;

        if (!groupedForecast.has(dayKey)) {
            groupedForecast.set(dayKey, {
                date: forecastDate,
                maxTemp: currentTemperature,
                minTemp: currentTemperature,
                weather: currentWeather,
                weatherCode: currentWeatherCode
            });
            return;
        }

        const dayForecast = groupedForecast.get(dayKey);

        dayForecast.maxTemp = Math.max(dayForecast.maxTemp, currentTemperature);
        dayForecast.minTemp = Math.min(dayForecast.minTemp, currentTemperature);
    });

    return Array.from(groupedForecast.values()).slice(0, 7);
}

function createForecastCard(dayForecast) {
    const weatherImage = weatherImageMap[dayForecast.weatherCode] || "clear.png";

    return `
        <article class="forecast-card">
            <div class="forecast-card-top">
                <p class="forecast-day">${formatDate(dayForecast.date)}</p>
                <img class="forecast-icon" src="images/${weatherImage}" alt="${dayForecast.weather}">
            </div>
            <p class="forecast-weather">${dayForecast.weather}</p>
            <div class="forecast-temperatures">
                <p class="forecast-temp forecast-temp-max">Max ${dayForecast.maxTemp} °C</p>
                <p class="forecast-temp forecast-temp-min">Min ${dayForecast.minTemp} °C</p>
            </div>
        </article>
    `;
}

function renderMessage(message, className = "weather-message") {
    resultContainer.innerHTML = `<p class="${className}">${message}</p>`;
}

async function loadWeatherForecast() {
    const selectedOption = citySelect.options[citySelect.selectedIndex];
    const latitude = selectedOption.dataset.lat;
    const longitude = selectedOption.dataset.lon;
    const cityName = selectedOption.textContent;

    resultContainer.innerHTML = "";

    if (!latitude || !longitude) {
        renderMessage("Selecciona una ciudad para ver el pronóstico.");
        return;
    }

    renderMessage(`Cargando pronóstico para ${cityName}...`, "weather-message weather-loading");

    const apiUrl = `https://www.7timer.info/bin/api.pl?lon=${longitude}&lat=${latitude}&product=civil&output=json`;

    try {
        const response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }

        const data = await response.json();
        const forecast = groupForecastByDay(data.dataseries, data.init);

        if (!forecast.length) {
            renderMessage("No se encontraron datos del clima para esta ciudad.", "weather-message weather-error");
            return;
        }

        const forecastCards = forecast.map(createForecastCard).join("");

        resultContainer.innerHTML = `
            <div class="forecast-header-card">
                <p class="forecast-overline">Pronóstico extendido</p>
                <h2 class="forecast-city">${cityName}</h2>
                <p class="forecast-summary">Resumen de clima para los próximos 7 días.</p>
            </div>
            <div class="forecast-list">
                ${forecastCards}
            </div>
        `;
    } catch (error) {
        console.error("No fue posible obtener el pronóstico:", error);
        renderMessage("Ocurrió un error al consultar el clima. Intenta nuevamente.", "weather-message weather-error");
    }
}

citySelect.addEventListener("change", loadWeatherForecast);

renderMessage("Selecciona una ciudad para ver el pronóstico.");
