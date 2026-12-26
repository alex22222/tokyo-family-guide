(function () {
  const views = Array.from(document.querySelectorAll(".view"));
  const navLinks = Array.from(document.querySelectorAll(".nav-scroll a"));
  const topbar = document.querySelector(".topbar");
  const headerToggle = document.getElementById("header-toggle");
  const weatherStrip = document.getElementById("tokyo-weather");
  const headerKey = "tokyo-family-guide-header-v1";

  function syncHeaderOffset() {
    if (!topbar) return;
    const height = Math.ceil(topbar.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--header-offset", height + 16 + "px");
  }

  function setHeaderCollapsed(collapsed) {
    document.documentElement.classList.toggle("header-collapsed", collapsed);
    if (topbar) topbar.classList.toggle("is-collapsed", collapsed);
    if (headerToggle) {
      headerToggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
      const label = headerToggle.querySelector(".header-toggle-text");
      if (label) label.textContent = collapsed ? "展开天气" : "收起顶部与天气";
    }
    if (weatherStrip) {
      weatherStrip.setAttribute("aria-hidden", collapsed ? "true" : "false");
      if (collapsed) weatherStrip.setAttribute("inert", "");
      else weatherStrip.removeAttribute("inert");
    }
    try { localStorage.setItem(headerKey, collapsed ? "collapsed" : "expanded"); } catch (e) {}
    syncHeaderOffset();
  }

  let headerCollapsed = false;
  try { headerCollapsed = localStorage.getItem(headerKey) === "collapsed"; } catch (e) {}
  setHeaderCollapsed(headerCollapsed);
  if (headerToggle) {
    headerToggle.addEventListener("click", () => {
      headerCollapsed = !document.documentElement.classList.contains("header-collapsed");
      setHeaderCollapsed(headerCollapsed);
    });
  }

  function showView(id) {
    const target = views.find((v) => v.id === id) ? id : "overview";
    views.forEach((v) => v.classList.toggle("active", v.id === target));
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + target));
    const active = document.getElementById(target);
    syncHeaderOffset();
    if (target === "overview") window.scrollTo(0, 0);
    else if (active) active.scrollIntoView({ block: "start" });
    if (window.refreshRouteMaps) window.refreshRouteMaps(target);
  }

  function route() {
    const id = (location.hash || "#overview").slice(1);
    showView(id === "day7" ? "day6" : id);
  }

  window.addEventListener("hashchange", route);
  window.addEventListener("load", () => {
    syncHeaderOffset();
    route();
  });
  window.addEventListener("resize", syncHeaderOffset);
  if (topbar && window.ResizeObserver) new ResizeObserver(syncHeaderOffset).observe(topbar);
  syncHeaderOffset();
  route();

  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const buttons = group.querySelectorAll("[data-tab]");
    const panels = group.querySelectorAll("[data-panel]");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.getAttribute("data-tab");
        buttons.forEach((b) => b.classList.toggle("active", b === btn));
        panels.forEach((p) => p.classList.toggle("active", p.getAttribute("data-panel") === name));
        const view = group.closest(".view");
        if (view && window.refreshRouteMaps) window.refreshRouteMaps(view.id);
      });
    });
  });

  const storageKey = "tokyo-family-guide-checks-v4";
  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  document.querySelectorAll(".checklist input[type=checkbox]").forEach((box) => {
    if (saved[box.id]) box.checked = true;
    box.addEventListener("change", () => {
      saved[box.id] = box.checked;
      localStorage.setItem(storageKey, JSON.stringify(saved));
    });
  });

  const packKey = "tokyo-family-guide-pack-v1";
  const packSaved = JSON.parse(localStorage.getItem(packKey) || "{}");
  const packBoxes = Array.from(document.querySelectorAll(".pack-list input[type=checkbox]"));
  const packProgress = document.getElementById("pack-progress");
  const packMeter = document.getElementById("pack-meter-fill");
  const packReset = document.getElementById("pack-reset");

  function syncPackProgress() {
    if (!packProgress) return;
    const done = packBoxes.filter((box) => box.checked).length;
    packProgress.textContent = "已装好 " + done + " / " + packBoxes.length;
    if (packMeter) packMeter.style.width = (packBoxes.length ? (done / packBoxes.length) * 100 : 0) + "%";
  }

  packBoxes.forEach((box) => {
    if (packSaved[box.id]) box.checked = true;
    box.addEventListener("change", () => {
      packSaved[box.id] = box.checked;
      localStorage.setItem(packKey, JSON.stringify(packSaved));
      syncPackProgress();
    });
  });
  syncPackProgress();
  if (packReset) {
    packReset.addEventListener("click", () => {
      packBoxes.forEach((box) => {
        box.checked = false;
        packSaved[box.id] = false;
      });
      localStorage.setItem(packKey, JSON.stringify(packSaved));
      syncPackProgress();
    });
  }

  if ("serviceWorker" in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((registration) => {
        registration.update().catch(() => {});
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") registration.update().catch(() => {});
        });
      }).catch(() => {});
    });
  }
})();
