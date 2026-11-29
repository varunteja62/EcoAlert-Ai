
(() => {
  "use strict";

  const API = "/get_data";
  const GEO = "/static/india_states.geojson";
  const REFRESH_MS = 30000;

  const $ = id => document.getElementById(id);

  const state = {
    data: [],
    geo: null,
    selected: null,
    metric: "naqi",
    busy: false
  };

  const norm = s => String(s || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");

  const nameOf = x => x?.state || x?.name || x?.region || "Unknown";

  const num = (v, d = 1) =>
    v === null || v === undefined || v === "" ||
      !Number.isFinite(Number(v))
      ? "—"
      : Number(v).toFixed(d);

  const naqi = x => Number(x?.naqi ?? x?.naqi_value ?? x?.aqi ?? 0);
  const aqi = x => Number(x?.aqi ?? 0);
  const pm = x => Number(x?.pm2_5 ?? x?.pm25 ?? 0);

  const valid = () => state.data.filter(x => !x.error);

  function category(x) {
    const raw = String(x?.naqi_category || "").toLowerCase();

    if (raw.includes("satisfactory")) return "Satisfactory";
    if (raw.includes("very")) return "Very Poor";
    if (raw.includes("good")) return "Good";
    if (raw.includes("moderate")) return "Moderate";
    if (raw.includes("poor")) return "Poor";
    if (raw.includes("severe")) return "Severe";

    const n = naqi(x);

    return n <= 50 ? "Good" :
      n <= 100 ? "Satisfactory" :
        n <= 200 ? "Moderate" :
          n <= 300 ? "Poor" :
            n <= 400 ? "Very Poor" : "Severe";
  }

  const colors = {
    Good: "#22c55e",
    Satisfactory: "#84cc16",
    Moderate: "#eab308",
    Poor: "#f97316",
    "Very Poor": "#ef4444",
    Severe: "#a855f7",
    Unavailable: "#26394c"
  };

  function metric(x) {
    return state.metric === "aqi" ? aqi(x) :
      state.metric === "pm25" ? pm(x) : naqi(x);
  }

  // ==========================================
  // CORRECT MAP COLORS FOR EACH METRIC
  // ==========================================

  function metricColor(v) {
    const value = Number(v);

    if (!Number.isFinite(value)) return "#26394c";

    // OpenWeather AQI: scale 1–5
    if (state.metric === "aqi") {
      const level = Math.round(value);

      const owmColors = {
        1: "#22c55e",
        2: "#84cc16",
        3: "#eab308",
        4: "#f97316",
        5: "#ef4444"
      };

      return owmColors[level] || "#26394c";
    }

    // PM2.5: µg/m³
    if (state.metric === "pm25") {
      if (value <= 12) return "#22c55e";
      if (value <= 35.4) return "#84cc16";
      if (value <= 55.4) return "#eab308";
      if (value <= 150.4) return "#f97316";
      if (value <= 250.4) return "#ef4444";
      return "#a855f7";
    }

    // Indian NAQI: 0–500
    if (value <= 50) return "#22c55e";
    if (value <= 100) return "#84cc16";
    if (value <= 200) return "#eab308";
    if (value <= 300) return "#f97316";
    if (value <= 400) return "#ef4444";

    return "#a855f7";
  }

  // ==========================================
  // DYNAMIC MAP LEGEND
  // ==========================================

  function updateMapLegend() {
    const legend = $("map-legend");
    if (!legend) return;

    if (state.metric === "aqi") {
      legend.innerHTML = `
      <span><i style="background:#22c55e"></i> Good (1)</span>
      <span><i style="background:#84cc16"></i> Fair (2)</span>
      <span><i style="background:#eab308"></i> Moderate (3)</span>
      <span><i style="background:#f97316"></i> Poor (4)</span>
      <span><i style="background:#ef4444"></i> Very Poor (5)</span>
    `;
    } else if (state.metric === "pm25") {
      legend.innerHTML = `
      <span><i style="background:#22c55e"></i> Low</span>
      <span><i style="background:#84cc16"></i> Moderate</span>
      <span><i style="background:#eab308"></i> Elevated</span>
      <span><i style="background:#f97316"></i> High</span>
      <span><i style="background:#ef4444"></i> Very High</span>
      <span><i style="background:#a855f7"></i> Extreme</span>
    `;
    } else {
      legend.innerHTML = `
      <span><i style="background:#22c55e"></i> Good</span>
      <span><i style="background:#84cc16"></i> Satisfactory</span>
      <span><i style="background:#eab308"></i> Moderate</span>
      <span><i style="background:#f97316"></i> Poor</span>
      <span><i style="background:#ef4444"></i> Very Poor</span>
      <span><i style="background:#a855f7"></i> Severe</span>
    `;
    }
  }

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value ?? "—";
  }

  function safe(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  // ==========================================
  // LOAD INDIA GEOJSON
  // ==========================================

  async function loadGeo() {
    const msg = $("map-message");

    try {
      const r = await fetch(GEO, { cache: "no-store" });

      if (!r.ok) {
        throw Error(`GeoJSON returned HTTP ${r.status}`);
      }

      state.geo = await r.json();

      if (!state.geo.features?.length) {
        throw Error("GeoJSON has no features");
      }

      if (msg) msg.hidden = true;

      drawMap();

    } catch (e) {
      console.error("Map boundary error:", e);

      if (msg) {
        msg.hidden = false;
        msg.textContent =
          `Map boundaries could not be loaded: ${e.message}. Check ${GEO}`;
      }
    }
  }

  function getFeatureName(f) {
    const p = f.properties || {};

    return p.ST_NM ||
      p.st_nm ||
      p.STATE ||
      p.State ||
      p.state ||
      p.NAME_1 ||
      p.name_1 ||
      p.NAME ||
      p.name ||
      p.state_name ||
      p.STATE_NAME ||
      "";
  }

  function coords(geom, out) {
    if (!geom) return;

    const walk = v => {
      if (!Array.isArray(v)) return;

      if (typeof v[0] === "number" &&
        typeof v[1] === "number") {
        out.push(v);
        return;
      }

      v.forEach(walk);
    };

    walk(geom.coordinates);
  }

  function pathFor(geom, project) {
    const rings = [];

    const addPoly = poly => {
      poly.forEach(r => {
        if (!r?.length) return;

        rings.push(
          r.map((p, i) => {
            const [x, y] = project(p);
            return `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`;
          }).join(" ") + " Z"
        );
      });
    };

    if (geom.type === "Polygon") {
      addPoly(geom.coordinates);
    }

    if (geom.type === "MultiPolygon") {
      geom.coordinates.forEach(addPoly);
    }

    return rings.join(" ");
  }

  // ==========================================
  // DRAW INDIA MAP
  // ==========================================

  function drawMap() {
    updateMapLegend();

    const host = $("india-map");

    if (!host || !state.geo) return;

    const features = state.geo.features;
    const all = [];

    features.forEach(f => coords(f.geometry, all));

    if (!all.length) return;

    const xs = all.map(p => p[0]);
    const ys = all.map(p => p[1]);

    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const W = 650;
    const H = 540;
    const pad = 18;

    const scale = Math.min(
      (W - 2 * pad) / (maxX - minX),
      (H - 2 * pad) / (maxY - minY)
    );

    const offX = (W - (maxX - minX) * scale) / 2;
    const offY = (H - (maxY - minY) * scale) / 2;

    const project = p => [
      offX + (p[0] - minX) * scale,
      H - offY - (p[1] - minY) * scale
    ];

    const lookup = new Map(
      state.data.map(x => [norm(nameOf(x)), x])
    );

    const shapes = features.map(f => {
      const name = getFeatureName(f);
      const item = lookup.get(norm(name));

      const fill = item
        ? metricColor(metric(item))
        : "#26394c";

      const selected =
        norm(name) === norm(state.selected);

      return `
      <path
        class="state-shape ${selected ? "selected" : ""}"
        d="${pathFor(f.geometry, project)}"
        fill="${fill}"
        data-state="${safe(name)}"
        tabindex="0"
        role="button"
        aria-label="${safe(name)}"
      />
    `;
    }).join("");

    host.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}"
         role="img"
         aria-label="India state air quality map">
      ${shapes}
    </svg>
  `;

    host.querySelectorAll("path[data-state]").forEach(p => {
      p.addEventListener("click", () => select(p.dataset.state));

      p.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          select(p.dataset.state);
        }
      });
    });
  }

  // ==========================================
  // HEALTH ADVISORY
  // ==========================================

  function advisory(cat) {
    return {
      Good: "Air quality is good. Enjoy normal outdoor activities.",
      Satisfactory: "Air quality is acceptable. Unusually sensitive people may reduce prolonged exertion.",
      Moderate: "People with respiratory or heart conditions should consider reducing prolonged outdoor exertion.",
      Poor: "Reduce prolonged outdoor activity, especially if you are sensitive to air pollution.",
      "Very Poor": "Avoid strenuous outdoor activity and keep windows closed when pollution is high.",
      Severe: "Avoid outdoor exposure where possible and follow local health advisories."
    }[cat] || "Air quality information is unavailable.";
  }

  // ==========================================
  // STATE DETAILS
  // ==========================================

  function select(name) {
    state.selected = name;

    const item = state.data.find(
      x => norm(nameOf(x)) === norm(name)
    );

    drawMap();

    $("detail-empty").hidden = !!item;
    $("state-details").hidden = !item;

    if (!item) {
      setText("detail-name", name);
      return;
    }

    const cat = category(item);

    setText("detail-name", nameOf(item));
    setText("detail-naqi", num(naqi(item), 0));
    setText("detail-aqi", num(aqi(item), 0));
    setText("detail-dominant", item.dominant_pollutant || "—");

    const pill = $("detail-category");
    pill.textContent = cat;
    pill.style.color = colors[cat];

    const fields = [
      ["PM2.5", item.pm2_5],
      ["PM10", item.pm10],
      ["NO₂", item.no2],
      ["O₃", item.o3],
      ["SO₂", item.so2],
      ["CO", item.co],
      ["NH₃", item.nh3]
    ];

    $("pollutant-grid").innerHTML = fields.map(([k, v]) => `
    <div>
      <span>${k}</span>
      <strong>${num(v)} ${k === "CO" ? "mg/m³" : "µg/m³"}</strong>
    </div>
  `).join("");

    setText("detail-advisory", advisory(cat));

    setText(
      "detail-observation",
      `Observation: ${item.observed_at || "Not provided by source"}`
    );

    renderTable();
  }

  // ==========================================
  // NATIONAL SUMMARY
  // ==========================================

  function average(arr, get) {
    const a = arr.map(get).filter(Number.isFinite);

    return a.length
      ? a.reduce((x, y) => x + y, 0) / a.length
      : null;
  }

  function renderSummary(summary = {}) {
    const rows = valid();

    const avg = summary.avg_naqi ?? average(rows, naqi);
    const p = summary.avg_pm2_5 ?? average(rows, pm);

    const alerts = summary.high_alert_count ??
      rows.filter(x => naqi(x) > 200).length;

    setText("avg-naqi", num(avg, 0));

    setText(
      "reporting-count",
      `${summary.valid_regions ?? rows.length} / ${summary.total_regions ?? state.data.length}`
    );

    setText("alert-count", alerts);
    setText("avg-pm25", num(p));

    const cat = avg === null
      ? "Waiting for data"
      : category({ naqi: avg });

    setText("avg-category", cat);
    $("avg-category").style.color = colors[cat] || "";

    const ordered = [...rows].sort(
      (a, b) => naqi(a) - naqi(b)
    );

    const clean = ordered[0];
    const dirty = ordered.at(-1);

    setText("cleanest-name", clean ? nameOf(clean) : "—");
    setText(
      "cleanest-value",
      clean ? `NAQI ${num(naqi(clean), 0)} · ${category(clean)}` : "—"
    );

    setText("polluted-name", dirty ? nameOf(dirty) : "—");
    setText(
      "polluted-value",
      dirty ? `NAQI ${num(naqi(dirty), 0)} · ${category(dirty)}` : "—"
    );

    const counts = {};

    rows.forEach(x => {
      counts[category(x)] = (counts[category(x)] || 0) + 1;
    });

    $("category-summary").innerHTML =
      Object.keys(colors)
        .filter(k => k !== "Unavailable")
        .map(k => `
        <div class="category-item">
          <i style="background:${colors[k]}"></i>
          ${k}
          <strong>${counts[k] || 0}</strong>
        </div>
      `).join("");
  }

  // ==========================================
  // STATE TABLE
  // ==========================================

  function renderTable() {
    const body = $("regions-table-body");
    if (!body) return;

    let rows = valid();

    const q = $("search-input").value.trim().toLowerCase();
    const filter = $("category-filter").value;

    if (q) {
      rows = rows.filter(
        x => nameOf(x).toLowerCase().includes(q)
      );
    }

    if (filter !== "all") {
      rows = rows.filter(x => category(x) === filter);
    }

    rows.sort((a, b) => naqi(b) - naqi(a));

    body.innerHTML = rows.length
      ? rows.map(x => {
        const n = nameOf(x);
        const c = category(x);

        return `
          <tr class="region-row ${norm(n) === norm(state.selected) ? "selected" : ""
          }" data-name="${safe(n)}">
            <td>${safe(n)}</td>
            <td>
              <span class="table-category" style="color:${colors[c]}">
                ${c}
              </span>
            </td>
            <td>${num(naqi(x), 0)}</td>
            <td>${num(aqi(x), 0)}</td>
            <td>${num(pm(x))}</td>
            <td>${safe(x.dominant_pollutant || "—")}</td>
          </tr>
        `;
      }).join("")
      : `<tr><td colspan="6" class="table-empty">No matching regions found.</td></tr>`;

    body.querySelectorAll("tr[data-name]").forEach(tr => {
      tr.addEventListener("click", () => select(tr.dataset.name));
    });

    setText("table-count", `${rows.length} regions`);
  }

  // ==========================================
  // TIMESTAMP
  // ==========================================

  function timestamp(value) {
    if (!value) return "Updated —";

    const d = new Date(value);

    return Number.isNaN(d.getTime())
      ? "Updated —"
      : `Updated ${d.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
      })}`;
  }

  // ==========================================
  // FETCH LIVE AIR QUALITY DATA
  // ==========================================

  async function refresh(force = false) {
    if (state.busy) return;

    state.busy = true;

    const btn = $("refresh-btn");
    btn.disabled = true;

    setText("connection-status", "UPDATING");

    try {
      const r = await fetch(
        force ? `${API}?force=true` : API,
        { cache: "no-store" }
      );

      if (!r.ok) {
        throw Error(`API returned HTTP ${r.status}`);
      }

      const result = await r.json();

      if (!Array.isArray(result.data)) {
        throw Error("API response does not contain a data array");
      }

      state.data = result.data;

      setText("connection-status", "LIVE");
      setText("last-updated", timestamp(result.updated_at));

      $("error-message").hidden = true;

      renderSummary(result.summary || {});
      renderTable();
      drawMap();

      if (state.selected) {
        select(state.selected);
      } else {
        $("detail-empty").hidden = false;
        $("state-details").hidden = true;
      }

    } catch (e) {
      console.error("AQI API error:", e);

      setText("connection-status", "OFFLINE");

      const err = $("error-message");
      err.hidden = false;

      err.textContent =
        `Could not load air-quality data: ${e.message}. Check ${API}.`;

    } finally {
      state.busy = false;
      btn.disabled = false;
    }
  }

  // ==========================================
  // INITIALIZE WEBSITE
  // ==========================================

  function init() {
    $("refresh-btn").addEventListener(
      "click",
      () => refresh(true)
    );

    $("metric-select").addEventListener("change", e => {
      state.metric = e.target.value;
      drawMap();
    });

    $("reset-map").addEventListener("click", () => {
      state.selected = null;
      drawMap();

      $("detail-name").textContent = "Select a region";
      $("detail-empty").hidden = false;
      $("state-details").hidden = true;

      renderTable();
    });

    $("search-input").addEventListener("input", renderTable);
    $("category-filter").addEventListener("change", renderTable);

    loadGeo();
    refresh();

    setInterval(() => refresh(false), REFRESH_MS);
  }

  document.addEventListener("DOMContentLoaded", init);

})();
