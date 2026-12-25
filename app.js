(function () {
  const views = Array.from(document.querySelectorAll(".view"));
  const navLinks = Array.from(document.querySelectorAll(".nav-scroll a"));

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
  window.addEventListener("load", route);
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

  const printBtn = document.getElementById("printBtn");
  if (printBtn) printBtn.addEventListener("click", () => window.print());

  const safariHint = document.getElementById("safariHint");
  const standalone = window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  if (safariHint && standalone) safariHint.hidden = true;

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
