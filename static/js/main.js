(function () {
  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    const saved = localStorage.getItem("sentinel-theme");
    if (saved) document.documentElement.setAttribute("data-theme", saved);

    function syncThemeToggle() {
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      const target = isLight ? "dark" : "light";
      toggle.setAttribute("aria-label", "Switch to " + target + " theme");
      toggle.title = "Switch to " + target + " theme";
    }

    syncThemeToggle();
    toggle.addEventListener("click", () => {
      const html = document.documentElement;
      const current = html.getAttribute("data-theme");
      const next = current === "light" ? "dark" : "light";
      html.setAttribute("data-theme", next);
      localStorage.setItem("sentinel-theme", next);
      syncThemeToggle();
      updateChartColors();
    });

    if (typeof MutationObserver !== "undefined") {
      const observer = new MutationObserver(syncThemeToggle);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }
  }

  const collapseBtn = document.getElementById("collapse-btn");
  const sidebar = document.getElementById("sidebar");
  if (collapseBtn && sidebar) {
    const saved = localStorage.getItem("sentinel-sidebar");
    if (saved === "collapsed") sidebar.classList.add("collapsed");
    collapseBtn.setAttribute("aria-expanded", String(!sidebar.classList.contains("collapsed")));
    collapseBtn.addEventListener("click", () => {
      sidebar.classList.toggle("collapsed");
      const collapsed = sidebar.classList.contains("collapsed");
      collapseBtn.setAttribute("aria-expanded", String(!collapsed));
      localStorage.setItem("sentinel-sidebar", collapsed ? "collapsed" : "expanded");
    });
  }

  const menuBtn = document.getElementById("mobile-menu-btn");
  const overlay = document.getElementById("sidebar-overlay");
  function setMobileMenu(open, restoreFocus) {
    document.body.classList.toggle("sidebar-open", open);
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      menuBtn.title = open ? "Close navigation" : "Open navigation";
    }
    if (open && sidebar) {
      const firstLink = sidebar.querySelector(".nav-link");
      if (firstLink) firstLink.focus();
    } else if (restoreFocus && menuBtn) {
      menuBtn.focus();
    }
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      setMobileMenu(!document.body.classList.contains("sidebar-open"), false);
    });
  }
  if (overlay) overlay.addEventListener("click", () => setMobileMenu(false, true));
  if (sidebar) {
    sidebar.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => setMobileMenu(false, false));
    });
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && document.body.classList.contains("sidebar-open")) {
      setMobileMenu(false, true);
    }
  });

  if (window.matchMedia) {
    const query = window.matchMedia("(min-width: 901px)");
    const handleBreakpoint = event => {
      if (event.matches) setMobileMenu(false, false);
    };
    if (query.addEventListener) query.addEventListener("change", handleBreakpoint);
    else if (query.addListener) query.addListener(handleBreakpoint);
  }
})();

function updateChartColors() {
  const styles = getComputedStyle(document.documentElement);
  const read = name => styles.getPropertyValue(name).trim();
  const palette = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"].map(read).filter(Boolean);
  const fills = ["--chart-fill-1", "--chart-fill-2", "--chart-fill-3", "--chart-fill-4", "--chart-fill-5"].map(read).filter(Boolean);
  const tickColor = read("--chart-tick");
  const gridColor = read("--chart-grid");
  const tooltipBg = read("--chart-tooltip-bg");
  const tooltipText = read("--chart-tooltip-text");
  const tooltipBorder = read("--chart-tooltip-border");
  const instances = window.chartInstances;

  if (instances) {
    let charts = [];
    if (instances instanceof Map) charts = Array.from(instances.values());
    else if (Array.isArray(instances)) charts = instances;
    else if (instances.data && instances.options) charts = [instances];
    else if (typeof instances === "object") charts = Object.values(instances);

    charts.filter(chart => chart && typeof chart.update === "function").forEach(chart => {
      const chartType = chart.config && chart.config.type ? chart.config.type : "";
      const datasets = chart.data && chart.data.datasets ? chart.data.datasets : [];
      datasets.forEach((dataset, index) => {
        if (!dataset || !palette.length) return;
        const color = palette[index % palette.length];
        if (dataset.borderColor !== undefined) dataset.borderColor = color;
        if (Array.isArray(dataset.backgroundColor)) {
          dataset.backgroundColor = dataset.backgroundColor.map((_, colorIndex) => palette[colorIndex % palette.length]);
        } else if (dataset.backgroundColor !== undefined) {
          const fill = fills[index % fills.length] || color;
          dataset.backgroundColor = chartType === "line" ? fill : color;
        }
      });

      const options = chart.options || {};
      const plugins = options.plugins || {};
      if (tickColor) {
        if (plugins.legend && plugins.legend.labels) plugins.legend.labels.color = tickColor;
        if (tooltipText) {
          if (plugins.tooltip) plugins.tooltip.titleColor = tooltipText;
          if (plugins.tooltip) plugins.tooltip.bodyColor = tooltipText;
        }
        Object.values(options.scales || {}).forEach(scale => {
          if (scale && scale.ticks) scale.ticks.color = tickColor;
        });
      }
      if (gridColor) {
        Object.values(options.scales || {}).forEach(scale => {
          if (scale && scale.grid) scale.grid.color = gridColor;
        });
      }
      if (plugins.tooltip) {
        if (tooltipBg) plugins.tooltip.backgroundColor = tooltipBg;
        if (tooltipBorder) plugins.tooltip.borderColor = tooltipBorder;
      }
      chart.update();
    });
  }

  document.querySelectorAll("canvas").forEach(c => {
    const parent = c.closest(".card");
    if (parent && parent.querySelector(".chart-updated")) return;
    if (parent) {
      const badge = document.createElement("span");
      badge.className = "chart-updated";
      badge.style.display = "none";
      parent.appendChild(badge);
    }
  });
}

function verdictBadge(verdict) {
  const value = String(verdict || "unknown").toLowerCase();
  return `<span class="verdict-badge verdict-${value}"><span class="verdict-dot" aria-hidden="true"></span>${value}</span>`;
}

function scoreColor(score) {
  if (score >= 60) return "var(--danger)";
  if (score >= 25) return "var(--suspicious)";
  return "var(--success)";
}

async function postJSON(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

function showToast(message, icon) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<span class="toast-icon" aria-hidden="true">${icon || "i"}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}
