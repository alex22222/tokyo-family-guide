(function () {
  const views = Array.from(document.querySelectorAll(".view"));
  const navLinks = Array.from(document.querySelectorAll(".nav-scroll a"));
  const topbar = document.querySelector(".topbar");

  function syncHeaderOffset() {
    if (!topbar) return;
    const height = Math.ceil(topbar.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--header-offset", height + 16 + "px");
  }

  function showView(id) {
    const target = views.find((v) => v.id === id) ? id : "overview";
    views.forEach((v) => v.classList.toggle("active", v.id === target));
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + target));
    const active = document.getElementById(target);
    if (active) active.scrollIntoView({ block: "start" });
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
