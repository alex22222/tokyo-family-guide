(function () {
  const KIND = {
    start: "起点",
    end: "终点",
    hotel: "酒店",
    sight: "景点",
    shop: "购物",
    food: "用餐",
    transit: "换乘"
  };

  const maps = new Map();

  function gmapsRoute(stops) {
    const origin = stops[0];
    const dest = stops[stops.length - 1];
    const mid = stops.slice(1, -1).map((s) => s.lat + "," + s.lng).join("|");
    const params = new URLSearchParams({
      api: "1",
      origin: origin.lat + "," + origin.lng,
      destination: dest.lat + "," + dest.lng,
      travelmode: "transit"
    });
    if (mid) params.set("waypoints", mid);
    return "https://www.google.com/maps/dir/?" + params.toString();
  }

  function gmapsLeg(from, to) {
    const params = new URLSearchParams({
      api: "1",
      origin: from.lat + "," + from.lng,
      destination: to.lat + "," + to.lng,
      travelmode: "transit"
    });
    return "https://www.google.com/maps/dir/?" + params.toString();
  }

  function near(a, b) {
    return Math.abs(a.lat - b.lat) < 0.0012 && Math.abs(a.lng - b.lng) < 0.0012;
  }

  function displayPoint(stops, index) {
    const stop = stops[index];
    const earlier = stops.slice(0, index).filter((item) => near(item, stop)).length;
    if (!earlier) return { lat: stop.lat, lng: stop.lng };
    return {
      lat: stop.lat + earlier * 0.00042,
      lng: stop.lng + earlier * 0.00055
    };
  }

  function project(stops, width, height, pad) {
    const points = stops.map((_, index) => displayPoint(stops, index));
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const minLat = Math.min.apply(null, lats);
    const maxLat = Math.max.apply(null, lats);
    const minLng = Math.min.apply(null, lngs);
    const maxLng = Math.max.apply(null, lngs);
    const spanLat = Math.max(maxLat - minLat, 0.01);
    const spanLng = Math.max(maxLng - minLng, 0.01);
    return points.map((point) => ({
      x: pad + ((point.lng - minLng) / spanLng) * (width - pad * 2),
      y: pad + ((maxLat - point.lat) / spanLat) * (height - pad * 2)
    }));
  }

  function drawFallback(svg, stops) {
    const width = 640;
    const height = 360;
    const pts = spreadFallback(project(stops, width, height, 42), width, height, 34);
    const line = pts.map((p) => p.x.toFixed(1) + "," + p.y.toFixed(1)).join(" ");
    const arrows = pts.slice(0, -1).map((p, i) => {
      const q = pts[i + 1];
      const mx = (p.x + q.x) / 2;
      const my = (p.y + q.y) / 2;
      const angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      return '<polygon points="-6,-4 7,0 -6,4" transform="translate(' + mx.toFixed(1) + " " + my.toFixed(1) + ") rotate(" + angle.toFixed(1) + ')" fill="#1E3A5F"></polygon>';
    }).join("");
    const marks = stops.map((stop, i) => {
      const p = pts[i];
      return '<g class="fallback-stop" data-stop="' + i + '">' +
        '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="13" class="k-' + stop.kind + '"></circle>' +
        '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 4).toFixed(1) + '" text-anchor="middle">' + stop.n + "</text>" +
        "</g>";
    }).join("");
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.innerHTML = '<rect width="640" height="360" fill="#f7f1e6"></rect>' +
      '<polyline points="' + line + '" fill="none" stroke="#C83E2B" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></polyline>' +
      arrows + marks +
      '<text class="fallback-caption" x="16" y="348">顺序示意图，按当天游玩先后连接，不是精确道路。</text>';
  }

  function spreadFallback(pts, width, height, pad) {
    const placed = [];
    const bottom = height - 46;
    return pts.map((origin) => {
      let point = { x: origin.x, y: origin.y };
      let step = 0;
      while (placed.some((prev) => Math.hypot(point.x - prev.x, point.y - prev.y) < 30) && step < 16) {
        const angle = -Math.PI / 2 + step * (Math.PI / 4);
        const radius = 26 + Math.floor(step / 8) * 16;
        point = {
          x: Math.min(Math.max(origin.x + Math.cos(angle) * radius, pad), width - pad),
          y: Math.min(Math.max(origin.y + Math.sin(angle) * radius, pad), bottom)
        };
        step += 1;
      }
      placed.push(point);
      return point;
    });
  }

  function cardHtml(route, index) {
    const stop = route.stops[index];
    const prev = route.stops[index - 1];
    const leg = prev
      ? '<a class="maps" href="' + gmapsLeg(prev, stop) + '" target="_blank" rel="noopener">这一段的 Google Maps 导航</a>'
      : "";
    return "<p class=\"route-kicker\">" + stop.n + " · " + KIND[stop.kind] + " · " + stop.time + "</p>" +
      "<h3>" + stop.zh + "<small>" + stop.ja + "</small></h3>" +
      "<p>" + stop.what + "</p>" +
      "<p class=\"muted\">从上一站过来：" + stop.from + "</p>" +
      leg;
  }

  function renderShell(block, route) {
    const legs = route.stops.slice(1).map((stop, index) => {
      const prev = route.stops[index];
      return '<a href="' + gmapsLeg(prev, stop) + '" target="_blank" rel="noopener">' + prev.n + " → " + stop.n + " " + prev.zh + " → " + stop.zh + "</a>";
    }).join("");
    block.innerHTML =
      '<div class="route-head"><h3>当日游玩路线</h3><p>按顺序走。点编号可看这一站做什么、怎么过来。</p>' +
      '<p class="route-legend"><span class="k-start">起点</span><span class="k-sight">景点</span><span class="k-shop">购物</span><span class="k-food">用餐</span><span class="k-transit">换乘</span><span class="k-hotel">酒店</span><span class="k-end">终点</span></p></div>' +
      '<div class="route-map-wrap">' +
        '<div class="route-leaflet" role="application" aria-label="' + route.title + '"></div>' +
        '<svg class="route-fallback" role="img" aria-label="' + route.title + '顺序示意图"></svg>' +
      "</div>" +
      '<div class="route-strip" aria-label="路线顺序"></div>' +
      '<div class="route-card" aria-live="polite"></div>' +
      '<p class="route-links"><a class="maps" href="' + gmapsRoute(route.stops) + '" target="_blank" rel="noopener">用 Google Maps 打开当天完整路线</a></p>' +
      '<details class="route-legs"><summary>逐段打开 Google Maps</summary><div>' + legs + "</div></details>" +
      '<p class="small">连线表示游玩顺序，方便看动线，不是逐条轨道。现场导航以 Google Maps 为准。</p>';

    const strip = block.querySelector(".route-strip");
    route.stops.forEach((stop, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "route-chip k-" + stop.kind;
      btn.dataset.stop = String(index);
      btn.innerHTML = "<b>" + stop.n + "</b><span>" + stop.zh + "</span>";
      strip.appendChild(btn);
      if (index < route.stops.length - 1) {
        const arrow = document.createElement("span");
        arrow.className = "route-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        strip.appendChild(arrow);
      }
    });
    drawFallback(block.querySelector(".route-fallback"), route.stops);
  }

  function selectStop(entry, index) {
    entry.userMoved = true;
    const stop = entry.route.stops[index];
    entry.block.querySelector(".route-card").innerHTML = cardHtml(entry.route, index);
    entry.block.querySelectorAll(".route-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.stop === String(index));
    });
    if (entry.map && stop) {
      const marker = entry.markers[index];
      if (marker) {
        entry.map.panTo(marker.getLatLng());
        marker.openPopup();
      }
    }
  }

  function markerIcon(stop) {
    return L.divIcon({
      className: "route-marker k-" + stop.kind,
      html: "<span>" + stop.n + "</span>",
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -12]
    });
  }

  function arrowIcon(angle) {
    return L.divIcon({
      className: "route-dir",
      html: '<span style="transform:rotate(' + angle + 'deg)">➤</span>',
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  }

  function bearing(a, b) {
    const toRad = Math.PI / 180;
    const lat1 = a.lat * toRad;
    const lat2 = b.lat * toRad;
    const dLng = (b.lng - a.lng) * toRad;
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function markTilesReady(entry) {
    entry.block.classList.add("tiles-ready");
    entry.block.classList.remove("tiles-failed");
  }

  function addTiles(map, entry) {
    const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap"
    });
    let osmErrors = 0;
    osm.on("tileerror", function () {
      osmErrors += 1;
      if (osmErrors >= 4) entry.block.classList.add("tiles-failed");
    });
    osm.on("load", function () { markTilesReady(entry); });
    osm.addTo(map);
    window.setTimeout(function () {
      if (!entry.block.classList.contains("tiles-ready")) entry.block.classList.add("tiles-failed");
    }, 7000);
  }

  function routePoints(route) {
    return route.stops.map(function (stop) { return [stop.lat, stop.lng]; });
  }

  function spreadMarkers(entry) {
    if (!entry.map || !entry.markers.length) return;
    const map = entry.map;
    const placed = [];
    entry.markers.forEach(function (marker, index) {
      const stop = entry.route.stops[index];
      const origin = map.latLngToContainerPoint([stop.lat, stop.lng]);
      let point = origin;
      let step = 0;
      while (placed.some(function (prev) { return point.distanceTo(prev) < 36; }) && step < 16) {
        const angle = -Math.PI / 2 + step * (Math.PI / 4);
        const radius = 32 + Math.floor(step / 8) * 18;
        point = origin.add(L.point(Math.cos(angle) * radius, Math.sin(angle) * radius));
        step += 1;
      }
      const size = map.getSize();
      point.x = Math.min(Math.max(point.x, 18), size.x - 18);
      point.y = Math.min(Math.max(point.y, 18), size.y - 18);
      placed.push(point);
      marker.setLatLng(map.containerPointToLatLng(point));
    });
  }

  function fitRoute(entry) {
    if (!entry.map) return;
    const size = entry.map.getSize();
    if (size.x < 40 || size.y < 40) return;
    const points = routePoints(entry.route);
    entry.map.fitBounds(points, { padding: [42, 42], maxZoom: 15 });
    spreadMarkers(entry);
  }

  function scheduleFit(entry) {
    const run = function () {
      if (!entry.map) return;
      entry.map.invalidateSize();
      if (!entry.userMoved) fitRoute(entry);
    };
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(run);
    });
    window.setTimeout(run, 120);
    window.setTimeout(run, 400);
  }

  function addLeaflet(entry) {
    if (!window.L || entry.map) return;
    const canvas = entry.block.querySelector(".route-leaflet");
    const map = L.map(canvas, { scrollWheelZoom: false, attributionControl: true });
    addTiles(map, entry);
    const points = routePoints(entry.route);
    L.polyline(points, { color: "#C83E2B", weight: 4, opacity: 0.92 }).addTo(map);
    points.slice(0, -1).forEach((point, index) => {
      const next = points[index + 1];
      const mid = [(point[0] + next[0]) / 2, (point[1] + next[1]) / 2];
      const angle = bearing({ lat: point[0], lng: point[1] }, { lat: next[0], lng: next[1] });
      L.marker(mid, { icon: arrowIcon(angle - 90), interactive: false, keyboard: false }).addTo(map);
    });
    entry.markers = entry.route.stops.map((stop, index) => {
      const marker = L.marker([stop.lat, stop.lng], { icon: markerIcon(stop), title: stop.n + " " + stop.zh }).addTo(map);
      marker.bindPopup("<b>" + stop.n + ". " + stop.zh + "</b><br>" + stop.ja + "<br>" + stop.time);
      marker.on("click", function () { selectStop(entry, index); });
      return marker;
    });
    entry.map = map;
    map.on("zoomend", function () { spreadMarkers(entry); });
    fitRoute(entry);
  }

  function refresh(entry) {
    if (!entry) return;
    if (!navigator.onLine) entry.block.classList.add("offline");
    if (!entry.map) addLeaflet(entry);
    if (!entry.map) {
      entry.block.classList.add("tiles-failed");
      return;
    }
    scheduleFit(entry);
  }

  function visibleEntries(viewId) {
    return Array.from(maps.values()).filter((entry) => {
      if (!entry.block.closest("#" + viewId)) return false;
      const panel = entry.block.closest(".tab-panel");
      return !panel || panel.classList.contains("active");
    });
  }

  function refreshView(viewId) {
    visibleEntries(viewId).forEach(refresh);
  }

  function syncOnline() {
    const offline = !navigator.onLine;
    document.querySelectorAll(".route-block").forEach((block) => {
      block.classList.toggle("offline", offline);
    });
  }

  function mount() {
    document.querySelectorAll(".route-block").forEach((block) => {
      const route = window.TOKYO_ROUTES[block.dataset.route];
      if (!route) return;
      renderShell(block, route);
      const entry = { block: block, route: route, map: null, markers: [] };
      maps.set(block, entry);
      block.addEventListener("click", function (event) {
        const chip = event.target.closest("[data-stop]");
        if (!chip || !block.contains(chip)) return;
        selectStop(entry, Number(chip.dataset.stop));
      });
      selectStop(entry, 0);
    });
    syncOnline();
    const active = document.querySelector(".view.active");
    if (active) refreshView(active.id);
  }

  window.refreshRouteMaps = refreshView;
  window.addEventListener("online", syncOnline);
  window.addEventListener("offline", syncOnline);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
