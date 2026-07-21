(function () {
  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    const saved = localStorage.getItem("sentinel-theme");
    if (saved) document.documentElement.setAttribute("data-theme", saved);
    toggle.addEventListener("click", () => {
      const html = document.documentElement;
      const current = html.getAttribute("data-theme");
      const next = current === "light" ? "dark" : "light";
      html.setAttribute("data-theme", next);
      localStorage.setItem("sentinel-theme", next);
      updateChartColors();
    });
  }

  const collapseBtn = document.getElementById("collapse-btn");
  const sidebar = document.getElementById("sidebar");
  if (collapseBtn && sidebar) {
    const saved = localStorage.getItem("sentinel-sidebar");
    if (saved === "collapsed") sidebar.classList.add("collapsed");
    collapseBtn.addEventListener("click", () => {
      sidebar.classList.toggle("collapsed");
      localStorage.setItem("sentinel-sidebar", sidebar.classList.contains("collapsed") ? "collapsed" : "expanded");
    });
  }
})();

function updateChartColors() {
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
  const icons = { safe: "🟢", suspicious: "🟡", malicious: "🔴" };
  return `<span class="verdict-badge verdict-${verdict}">${icons[verdict] || ""} ${verdict}</span>`;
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
  toast.innerHTML = `<span class="toast-icon">${icon || "ℹ️"}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}
