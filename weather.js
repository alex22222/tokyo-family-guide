(function () {
  const API = "https://api.open-meteo.com/v1/forecast?latitude=35.6762&longitude=139.6503&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=4";
  const KEY = "tokyo_weather_v1";
  const nowEl = document.getElementById("weather-now");
  const noteEl = document.getElementById("weather-note");
  const daysEl = document.getElementById("weather-days");
  const refreshBtn = document.getElementById("weather-refresh");
  if (!nowEl || !daysEl) return;

  const WEEK = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  function describe(code) {
    if (code === 0) return { icon: "☀️", text: "晴" };
    if (code === 1) return { icon: "🌤️", text: "大部晴朗" };
    if (code === 2) return { icon: "⛅", text: "多云" };
    if (code === 3) return { icon: "☁️", text: "阴" };
    if (code === 45 || code === 48) return { icon: "🌫️", text: "雾" };
    if (code >= 51 && code <= 57) return { icon: "🌦️", text: "毛毛雨" };
    if (code === 61) return { icon: "🌧️", text: "小雨" };
    if (code === 63) return { icon: "🌧️", text: "中雨" };
    if (code === 65) return { icon: "🌧️", text: "大雨" };
    if (code === 66 || code === 67) return { icon: "🌧️", text: "冻雨" };
    if (code === 71) return { icon: "🌨️", text: "小雪" };
    if (code === 73) return { icon: "🌨️", text: "中雪" };
    if (code === 75 || code === 77) return { icon: "❄️", text: "大雪" };
    if (code >= 80 && code <= 82) return { icon: "🌦️", text: "阵雨" };
    if (code === 85 || code === 86) return { icon: "🌨️", text: "阵雪" };
    if (code >= 95) return { icon: "⛈️", text: "雷阵雨" };
    return { icon: "🌡️", text: "天气待更新" };
  }

  function tokyoParts(isoDate) {
    const date = new Date(isoDate + "T12:00:00+09:00");
    const month = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", month: "numeric" }).format(date));
    const day = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", day: "numeric" }).format(date));
    const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", weekday: "short" }).format(date);
    const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { month: month, day: day, week: WEEK[map[weekday]] };
  }

  function dayLabel(isoDate, index) {
    const parts = tokyoParts(isoDate);
    const md = parts.month + "/" + parts.day;
    if (index === 0) return "今天 " + md;
    if (index === 1) return "明天 " + md;
    return parts.week + " " + md;
  }

  function roundTemp(value) {
    return Math.round(Number(value));
  }

  function setNote(text) {
    if (!noteEl) return;
    noteEl.hidden = !text;
    noteEl.textContent = text || "";
  }

  function render(payload, cached) {
    const current = payload.current || {};
    const daily = payload.daily || {};
    const now = describe(current.weather_code);
    nowEl.textContent = "当前 " + roundTemp(current.temperature_2m) + "°C · " + now.text;
    daysEl.innerHTML = (daily.time || []).slice(0, 4).map((date, index) => {
      const weather = describe(daily.weather_code[index]);
      const rain = daily.precipitation_probability_max[index];
      return '<article class="weather-day">' +
        "<b>" + dayLabel(date, index) + "</b>" +
        '<span class="weather-icon" aria-hidden="true">' + weather.icon + "</span>" +
        "<span>" + weather.text + "</span>" +
        "<strong>" + roundTemp(daily.temperature_2m_min[index]) + "° / " + roundTemp(daily.temperature_2m_max[index]) + "°</strong>" +
        "<small>降水 " + (rain == null ? "--" : rain) + "%</small>" +
        "</article>";
    }).join("");
    setNote(cached ? "离线缓存" : "");
  }

  function renderEmpty() {
    nowEl.textContent = "联网后自动更新东京天气";
    daysEl.innerHTML = "";
    setNote("");
  }

  function readCache() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "null");
    } catch (error) {
      return null;
    }
  }

  async function loadWeather() {
    const cached = readCache();
    if (cached && cached.payload) render(cached.payload, !navigator.onLine);
    else {
      renderEmpty();
      if (refreshBtn) refreshBtn.textContent = "重试";
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(API, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("weather");
      const payload = await response.json();
      localStorage.setItem(KEY, JSON.stringify({ savedAt: Date.now(), payload: payload }));
      render(payload, false);
      if (refreshBtn) refreshBtn.textContent = "刷新";
    } catch (error) {
      if (cached && cached.payload) render(cached.payload, true);
      else {
        renderEmpty();
        if (refreshBtn) refreshBtn.textContent = "重试";
      }
    } finally {
      clearTimeout(timer);
    }
  }

  if (refreshBtn) refreshBtn.addEventListener("click", loadWeather);
  loadWeather();
})();
