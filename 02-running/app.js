(function () {
  "use strict";

  // ── Mock Data ──────────────────────────────────────────────────────
  const ROUTES = [
    "Riverside Loop",
    "Mountain Trail",
    "City Park Circuit",
    "Lakeside Path",
    "Harbor Run",
    "Forest Ridge",
    "Downtown Sprint",
    "Valley View Trail",
    "Coastal Highway",
    "Old Town Streets",
    "Sunrise Boulevard",
    "Hill Repeat Course",
    "Canal Path",
    "University Loop",
    "Beach Promenade",
  ];

  function seededRandom(seed) {
    let s = seed;
    return function () {
      s = (s * 16807 + 0) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function generateActivities() {
    const rng = seededRandom(42);
    const activities = [];
    const today = new Date();

    for (let i = 0; i < 60; i++) {
      const daysAgo = Math.floor(rng() * 90);
      const date = new Date(today);
      date.setDate(date.getDate() - daysAgo);

      const distance = +(rng() * 18 + 2).toFixed(2);
      const paceMin = 4 + Math.floor(rng() * 3);
      const paceSec = Math.floor(rng() * 60);
      const durationSec = Math.round(distance * (paceMin * 60 + paceSec));
      const hr = Math.round(130 + rng() * 55);
      const elevation = Math.round(rng() * 250 + 5);

      activities.push({
        id: i + 1,
        date: date.toISOString().split("T")[0],
        route: ROUTES[Math.floor(rng() * ROUTES.length)],
        distance,
        duration: durationSec,
        pace: `${paceMin}:${String(paceSec).padStart(2, "0")}`,
        paceSec: paceMin * 60 + paceSec,
        heartRate: hr,
        elevation,
      });
    }

    activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    return activities;
  }

  const allActivities = generateActivities();

  // ── Goals Data ─────────────────────────────────────────────────────
  const goals = [
    {
      id: "weekly-distance",
      title: "Weekly Distance",
      target: 30,
      unit: "km",
      icon: "distance",
      status: "on-track",
    },
    {
      id: "monthly-distance",
      title: "Monthly Distance",
      target: 120,
      unit: "km",
      icon: "distance",
      status: "on-track",
    },
    {
      id: "avg-pace",
      title: "Avg Pace Target",
      target: 330,
      unit: "sec/km",
      icon: "pace",
      status: "behind",
    },
    {
      id: "weekly-elevation",
      title: "Weekly Elevation",
      target: 500,
      unit: "m",
      icon: "elevation",
      status: "on-track",
    },
  ];

  const milestones = [
    {
      id: "streak-7",
      title: "7-Day Streak",
      desc: "Run 7 consecutive days",
      icon: "streak",
      current: 4,
      target: 7,
      unit: "days",
    },
    {
      id: "total-500",
      title: "500 km Club",
      desc: "Reach 500 km total this quarter",
      icon: "distance",
      current: 342,
      target: 500,
      unit: "km",
    },
    {
      id: "pace-5min",
      title: "Sub 5:00/km",
      desc: "Complete a 5k under 5:00/km pace",
      icon: "pace",
      current: 312,
      target: 300,
      unit: "sec",
    },
    {
      id: "elevation-2000",
      title: "2000 m Elevation",
      desc: "Accumulate 2000 m elevation in a month",
      icon: "elevation",
      current: 1450,
      target: 2000,
      unit: "m",
    },
  ];

  // ── State ──────────────────────────────────────────────────────────
  let currentPage = "dashboard";
  let currentPeriod = "week";
  let actTypeFilter = "all";
  let actSortFilter = "date-desc";

  // ── Helpers ────────────────────────────────────────────────────────
  function formatDuration(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }

  function formatDurationLong(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m} min`;
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }

  function formatDateFull(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function getFilteredActivities() {
    const now = new Date();
    let filtered = [...allActivities];

    if (currentPeriod === "week") {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      filtered = filtered.filter((a) => new Date(a.date) >= weekAgo);
    } else if (currentPeriod === "month") {
      const monthAgo = new Date(now);
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      filtered = filtered.filter((a) => new Date(a.date) >= monthAgo);
    }

    return filtered;
  }

  function getHRZone(hr) {
    if (hr < 140) return 1;
    if (hr < 155) return 2;
    if (hr < 170) return 3;
    if (hr < 180) return 4;
    return 5;
  }

  function getHRZoneColor(zone) {
    return [
      "",
      "#55efc4",
      "#00cec9",
      "#fdcb6e",
      "#e17055",
      "#ff6b6b",
    ][zone];
  }

  function getHRZoneLabel(zone) {
    return ["", "Zone 1", "Zone 2", "Zone 3", "Zone 4", "Zone 5"][zone];
  }

  function getDistanceType(d) {
    if (d < 5) return "short";
    if (d <= 10) return "medium";
    return "long";
  }

  function getActivitiesFiltered() {
    let acts = [...allActivities];

    if (actTypeFilter === "short") acts = acts.filter((a) => a.distance < 5);
    else if (actTypeFilter === "medium")
      acts = acts.filter((a) => a.distance >= 5 && a.distance <= 10);
    else if (actTypeFilter === "long")
      acts = acts.filter((a) => a.distance > 10);

    if (actSortFilter === "date-desc")
      acts.sort((a, b) => new Date(b.date) - new Date(a.date));
    else if (actSortFilter === "date-asc")
      acts.sort((a, b) => new Date(a.date) - new Date(b.date));
    else if (actSortFilter === "distance-desc")
      acts.sort((a, b) => b.distance - a.distance);
    else if (actSortFilter === "pace-asc")
      acts.sort((a, b) => a.paceSec - b.paceSec);

    return acts;
  }

  function getMonthKey(dateStr) {
    return dateStr.substring(0, 7);
  }

  // ── Routing ────────────────────────────────────────────────────────
  const PAGE_META = {
    dashboard: {
      title: "Dashboard — Stride Analytics",
      description: "Your running overview at a glance. Track distance, pace, heart rate, and weekly progress.",
    },
    activities: {
      title: "Activities — Stride Analytics",
      description: "Browse your full running history. Filter by distance, sort by date or pace.",
    },
    goals: {
      title: "Goals — Stride Analytics",
      description: "Set and track your running targets. Monitor weekly distance, pace goals, and milestones.",
    },
  };

  function navigate(page) {
    currentPage = page;
    document.querySelectorAll(".page").forEach((p) => (p.style.display = "none"));
    const target = document.getElementById("page-" + page);
    if (target) target.style.display = "block";

    document.querySelectorAll(".nav-link").forEach((l) => {
      l.classList.remove("active");
      l.removeAttribute("aria-current");
    });
    const link = document.querySelector(`.nav-link[data-page="${page}"]`);
    if (link) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }

    const meta = PAGE_META[page];
    if (meta) {
      document.title = meta.title;
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) descMeta.setAttribute("content", meta.description);
    }

    if (page === "dashboard") renderDashboard();
    else if (page === "activities") renderActivities();
    else if (page === "goals") renderGoals();
  }

  function handleHash() {
    const hash = window.location.hash.replace("#", "") || "dashboard";
    if (["dashboard", "activities", "goals"].includes(hash)) {
      navigate(hash);
    }
  }

  // ── Dashboard Render ───────────────────────────────────────────────
  function renderDashboard() {
    const activities = getFilteredActivities();
    renderSummary(activities);
    renderWeeklyChart(activities);
    renderHRChart(activities);
    renderRunsTable(activities);
  }

  function renderSummary(activities) {
    const totalDist = activities.reduce((s, a) => s + a.distance, 0);
    const totalDur = activities.reduce((s, a) => s + a.duration, 0);
    const avgPaceSec =
      activities.length > 0
        ? Math.round(
            activities.reduce((s, a) => s + a.paceSec, 0) / activities.length
          )
        : 0;
    const avgHR =
      activities.length > 0
        ? Math.round(
            activities.reduce((s, a) => s + a.heartRate, 0) / activities.length
          )
        : 0;

    const paceMin = Math.floor(avgPaceSec / 60);
    const paceSec = avgPaceSec % 60;

    document.getElementById("totalDistance").textContent =
      totalDist.toFixed(1) + " km";
    document.getElementById("totalDistanceSub").textContent =
      activities.length + " run" + (activities.length !== 1 ? "s" : "");

    document.getElementById("avgPace").textContent =
      paceMin + ":" + String(paceSec).padStart(2, "0");

    document.getElementById("totalTime").textContent = formatDurationLong(
      totalDur
    );
    document.getElementById("totalTimeSub").textContent =
      activities.length + " activities";

    document.getElementById("avgHR").textContent = avgHR || "—";

    const weeklyGoal = 30;
    const pct = Math.min((totalDist / weeklyGoal) * 100, 100);
    document.getElementById("weeklyProgress").textContent =
      totalDist.toFixed(1) + " / " + weeklyGoal + " km";
    document.getElementById("weeklyGoalSub").textContent =
      Math.round(pct) + "% of weekly goal";
    document.getElementById("weeklyGoalFill").style.width = pct + "%";
    const progressBar = document.querySelector(".progress-bar");
    if (progressBar) progressBar.setAttribute("aria-valuenow", Math.round(pct));
  }

  function renderWeeklyChart(activities) {
    const canvas = document.getElementById("weeklyChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;
    const pad = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartW = W - pad.left - pad.right;
    const chartH = H - pad.top - pad.bottom;

    ctx.clearRect(0, 0, W, H);

    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      const dayActivities = activities.filter((a) => a.date === key);
      const dist = dayActivities.reduce((s, a) => s + a.distance, 0);
      days.push({
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        value: +dist.toFixed(1),
      });
    }

    const maxVal = Math.max(...days.map((d) => d.value), 1);
    const barW = chartW / days.length;
    const barGap = 8;

    ctx.strokeStyle = "#2a2d3e";
    ctx.lineWidth = 1;
    const gridLines = 4;
    for (let i = 0; i <= gridLines; i++) {
      const y = pad.top + (chartH / gridLines) * i;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(W - pad.right, y);
      ctx.stroke();

      const val = (maxVal * (1 - i / gridLines)).toFixed(0);
      ctx.fillStyle = "#5c6178";
      ctx.font = "11px -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(val + " km", pad.left - 8, y + 4);
    }

    days.forEach((day, i) => {
      const x = pad.left + i * barW + barGap / 2;
      const barH = (day.value / maxVal) * chartH;
      const y = pad.top + chartH - barH;
      const w = barW - barGap;

      const gradient = ctx.createLinearGradient(x, y, x, pad.top + chartH);
      gradient.addColorStop(0, "#6c5ce7");
      gradient.addColorStop(1, "rgba(108, 92, 231, 0.15)");

      ctx.fillStyle = gradient;
      ctx.beginPath();
      const r = 4;
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, pad.top + chartH);
      ctx.lineTo(x, pad.top + chartH);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.fill();

      if (day.value > 0) {
        ctx.fillStyle = "#e8eaf0";
        ctx.font = "bold 11px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(day.value + "", x + w / 2, y - 8);
      }

      ctx.fillStyle = "#8b90a5";
      ctx.font = "11px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(day.label, x + w / 2, H - pad.bottom + 20);
    });
  }

  function renderHRChart(activities) {
    const canvas = document.getElementById("hrChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;
    const pad = { top: 20, right: 20, bottom: 50, left: 20 };

    ctx.clearRect(0, 0, W, H);

    if (activities.length === 0) {
      ctx.fillStyle = "#5c6178";
      ctx.font = "14px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No data available", W / 2, H / 2);
      return;
    }

    const zones = [0, 0, 0, 0, 0];
    activities.forEach((a) => {
      const z = getHRZone(a.heartRate) - 1;
      zones[z]++;
    });

    const total = activities.length;
    const zoneLabels = [
      "Zone 1\n<140",
      "Zone 2\n140-154",
      "Zone 3\n155-169",
      "Zone 4\n170-179",
      "Zone 5\n180+",
    ];
    const zoneColors = ["#55efc4", "#00cec9", "#fdcb6e", "#e17055", "#ff6b6b"];

    const cx = W * 0.35;
    const cy = H / 2;
    const outerR = Math.min(W * 0.28, H * 0.38);
    const innerR = outerR * 0.6;

    let startAngle = -Math.PI / 2;
    zones.forEach((count, i) => {
      const sliceAngle = total > 0 ? (count / total) * Math.PI * 2 : 0;
      if (sliceAngle === 0) return;

      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startAngle, startAngle + sliceAngle);
      ctx.arc(cx, cy, innerR, startAngle + sliceAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = zoneColors[i];
      ctx.fill();

      startAngle += sliceAngle;
    });

    ctx.fillStyle = "#e8eaf0";
    ctx.font = "bold 22px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(total, cx, cy - 8);
    ctx.fillStyle = "#8b90a5";
    ctx.font = "11px -apple-system, sans-serif";
    ctx.fillText("total runs", cx, cy + 14);

    const legendX = W * 0.65;
    let legendY = pad.top + 10;

    zones.forEach((count, i) => {
      const pct = total > 0 ? ((count / total) * 100).toFixed(0) : 0;

      ctx.fillStyle = zoneColors[i];
      ctx.beginPath();
      ctx.roundRect(legendX, legendY, 12, 12, 3);
      ctx.fill();

      ctx.fillStyle = "#e8eaf0";
      ctx.font = "12px -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(zoneLabels[i], legendX + 18, legendY);

      ctx.fillStyle = "#8b90a5";
      ctx.font = "11px -apple-system, sans-serif";
      ctx.fillText(`${count} runs (${pct}%)`, legendX + 18, legendY + 16);

      legendY += 44;
    });
  }

  function renderRunsTable(activities) {
    const tbody = document.getElementById("runsBody");
    const emptyState = document.getElementById("emptyState");
    const runsCount = document.getElementById("runsCount");

    tbody.innerHTML = "";

    if (activities.length === 0) {
      emptyState.style.display = "block";
      runsCount.textContent = "0 runs";
      return;
    }

    emptyState.style.display = "none";
    runsCount.textContent =
      activities.length + " run" + (activities.length !== 1 ? "s" : "");

    activities.forEach((a) => {
      const zone = getHRZone(a.heartRate);
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${formatDate(a.date)}</td>
        <td class="route-name">${a.route}</td>
        <td class="distance-val">${a.distance.toFixed(2)} km</td>
        <td>${formatDuration(a.duration)}</td>
        <td class="pace-val">${a.pace} /km</td>
        <td><span class="hr-val"><span class="hr-dot hr-zone-${zone}"></span>${a.heartRate} bpm</span></td>
        <td>${a.elevation} m</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // ── Activities Render ──────────────────────────────────────────────
  function renderActivities() {
    const acts = getActivitiesFiltered();

    const statsEl = document.getElementById("actStats");
    const gridEl = document.getElementById("actGrid");
    const emptyEl = document.getElementById("actEmptyState");

    if (acts.length === 0) {
      statsEl.innerHTML = "";
      gridEl.innerHTML = "";
      emptyEl.style.display = "block";
      return;
    }

    emptyEl.style.display = "none";

    const totalDist = acts.reduce((s, a) => s + a.distance, 0);
    const totalDur = acts.reduce((s, a) => s + a.duration, 0);
    const avgHR = Math.round(
      acts.reduce((s, a) => s + a.heartRate, 0) / acts.length
    );
    const bestPace = Math.min(...acts.map((a) => a.paceSec));
    const bpMin = Math.floor(bestPace / 60);
    const bpSec = bestPace % 60;

    statsEl.innerHTML = `
      <div class="act-stat">
        <div class="act-stat-value">${acts.length}</div>
        <div class="act-stat-label">Total Runs</div>
      </div>
      <div class="act-stat">
        <div class="act-stat-value">${totalDist.toFixed(1)} km</div>
        <div class="act-stat-label">Total Distance</div>
      </div>
      <div class="act-stat">
        <div class="act-stat-value">${formatDuration(totalDur)}</div>
        <div class="act-stat-label">Total Time</div>
      </div>
      <div class="act-stat">
        <div class="act-stat-value">${bpMin}:${String(bpSec).padStart(2, "0")}</div>
        <div class="act-stat-label">Best Pace</div>
      </div>
      <div class="act-stat">
        <div class="act-stat-value">${avgHR} bpm</div>
        <div class="act-stat-label">Avg Heart Rate</div>
      </div>
    `;

    gridEl.innerHTML = acts
      .map((a) => {
        const type = getDistanceType(a.distance);
        const zone = getHRZone(a.heartRate);
        const zoneColor = getHRZoneColor(zone);
        return `
        <article class="activity-card type-${type}" role="listitem">
          <div class="act-card-header">
            <span class="act-card-date">${formatDateFull(a.date)}</span>
            <span class="hr-dot hr-zone-${zone}" title="${getHRZoneLabel(zone)}"></span>
          </div>
          <div class="act-card-route">${a.route}</div>
          <div class="act-card-metrics">
            <div class="act-metric">
              <div class="act-metric-value distance">${a.distance.toFixed(2)}</div>
              <div class="act-metric-label">km</div>
            </div>
            <div class="act-metric">
              <div class="act-metric-value pace">${a.pace}</div>
              <div class="act-metric-label">min/km</div>
            </div>
            <div class="act-metric">
              <div class="act-metric-value">${formatDuration(a.duration)}</div>
              <div class="act-metric-label">duration</div>
            </div>
          </div>
          <div class="act-card-footer">
            <div class="act-footer-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M2 12h4l3-6 3 12 3-6h7"/>
              </svg>
              ${a.heartRate} bpm
            </div>
            <div class="act-footer-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 20V4M5 10l7-6 7 6"/>
              </svg>
              ${a.elevation} m
            </div>
          </div>
        </article>
      `;
      })
      .join("");
  }

  // ── Goals Render ───────────────────────────────────────────────────
  function renderGoals() {
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const weekActs = allActivities.filter((a) => new Date(a.date) >= weekAgo);
    const monthActs = allActivities.filter((a) => new Date(a.date) >= monthStart);

    const weekDist = weekActs.reduce((s, a) => s + a.distance, 0);
    const monthDist = monthActs.reduce((s, a) => s + a.distance, 0);
    const weekElev = weekActs.reduce((s, a) => s + a.elevation, 0);
    const avgPaceSec =
      allActivities.length > 0
        ? Math.round(
            allActivities.reduce((s, a) => s + a.paceSec, 0) /
              allActivities.length
          )
        : 0;

    const overviewData = [
      {
        title: "Weekly Distance",
        current: weekDist,
        target: 30,
        unit: "km",
        status: weekDist >= 30 ? "completed" : weekDist >= 20 ? "on-track" : "behind",
      },
      {
        title: "Monthly Distance",
        current: monthDist,
        target: 120,
        unit: "km",
        status: monthDist >= 120 ? "completed" : monthDist >= 80 ? "on-track" : "behind",
      },
      {
        title: "Weekly Elevation",
        current: weekElev,
        target: 500,
        unit: "m",
        status: weekElev >= 500 ? "completed" : weekElev >= 300 ? "on-track" : "behind",
      },
    ];

    const overviewEl = document.getElementById("goalsOverview");
    overviewEl.innerHTML = overviewData
      .map((g) => {
        const pct = Math.min((g.current / g.target) * 100, 100);
        return `
        <div class="goal-overview-card ${g.status}">
          <div class="goal-ov-header">
            <span class="goal-ov-title">${g.title}</span>
            <span class="goal-ov-badge ${g.status}">${
          g.status === "completed"
            ? "Completed"
            : g.status === "on-track"
            ? "On Track"
            : "Behind"
        }</span>
          </div>
          <div class="goal-ov-value">${g.current.toFixed(1)} <span style="font-size:1rem;color:var(--text-muted)">${g.unit}</span></div>
          <div class="goal-ov-target">Target: ${g.target} ${g.unit}</div>
          <div class="goal-ov-progress">
            <div class="goal-ov-progress-bar">
              <div class="goal-ov-progress-fill ${g.status}" style="width:${pct}%"></div>
            </div>
            <div class="goal-ov-pct">${Math.round(pct)}%</div>
          </div>
        </div>
      `;
      })
      .join("");

    const gridEl = document.getElementById("goalsGrid");
    gridEl.innerHTML = milestones
      .map((m) => {
        const pct = Math.min((m.current / m.target) * 100, 100);
        const fillClass = pct >= 100 ? "success" : pct >= 60 ? "accent" : "warning";
        return `
        <div class="goal-card">
          <div class="goal-card-header">
            <div class="goal-icon ${m.icon}">
              ${
                m.icon === "distance"
                  ? "📏"
                  : m.icon === "pace"
                  ? "⚡"
                  : m.icon === "streak"
                  ? "🔥"
                  : "⛰️"
              }
            </div>
            <span class="goal-card-title">${m.title}</span>
          </div>
          <div class="goal-card-desc">${m.desc}</div>
          <div class="goal-card-progress">
            <div class="goal-card-bar">
              <div class="goal-card-fill ${fillClass}" style="width:${pct}%"></div>
            </div>
          </div>
          <div class="goal-card-stats">
            <span class="goal-card-current">${m.current} ${m.unit}</span>
            <span class="goal-card-target">/ ${m.target} ${m.unit}</span>
          </div>
        </div>
      `;
      })
      .join("");

    renderGoalsChart();
  }

  function renderGoalsChart() {
    const canvas = document.getElementById("goalsChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;
    const pad = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartW = W - pad.left - pad.right;
    const chartH = H - pad.top - pad.bottom;

    ctx.clearRect(0, 0, W, H);

    // Aggregate monthly distance for last 6 months
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().substring(0, 7);
      const label = d.toLocaleDateString("en-US", { month: "short" });
      const monthActs = allActivities.filter((a) => getMonthKey(a.date) === key);
      const dist = monthActs.reduce((s, a) => s + a.distance, 0);
      months.push({ label, value: +dist.toFixed(1), target: 120 });
    }

    const maxVal = Math.max(...months.map((m) => Math.max(m.value, m.target)), 1);
    const barW = chartW / months.length;
    const barGap = 12;

    // Grid
    ctx.strokeStyle = "#2a2d3e";
    ctx.lineWidth = 1;
    const gridLines = 4;
    for (let i = 0; i <= gridLines; i++) {
      const y = pad.top + (chartH / gridLines) * i;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(W - pad.right, y);
      ctx.stroke();

      const val = (maxVal * (1 - i / gridLines)).toFixed(0);
      ctx.fillStyle = "#5c6178";
      ctx.font = "11px -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(val + " km", pad.left - 8, y + 4);
    }

    // Target line
    const targetY = pad.top + chartH - (120 / maxVal) * chartH;
    ctx.strokeStyle = "#fdcb6e";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, targetY);
    ctx.lineTo(W - pad.right, targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#fdcb6e";
    ctx.font = "10px -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Target 120 km", W - pad.right - 90, targetY - 6);

    // Bars
    months.forEach((m, i) => {
      const x = pad.left + i * barW + barGap / 2;
      const barH = (m.value / maxVal) * chartH;
      const y = pad.top + chartH - barH;
      const w = barW - barGap;

      const gradient = ctx.createLinearGradient(x, y, x, pad.top + chartH);
      gradient.addColorStop(0, m.value >= m.target ? "#00cec9" : "#6c5ce7");
      gradient.addColorStop(1, m.value >= m.target ? "rgba(0,206,201,0.15)" : "rgba(108,92,231,0.15)");

      ctx.fillStyle = gradient;
      ctx.beginPath();
      const r = 4;
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, pad.top + chartH);
      ctx.lineTo(x, pad.top + chartH);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.fill();

      if (m.value > 0) {
        ctx.fillStyle = "#e8eaf0";
        ctx.font = "bold 11px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(m.value + "", x + w / 2, y - 8);
      }

      ctx.fillStyle = "#8b90a5";
      ctx.font = "11px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(m.label, x + w / 2, H - pad.bottom + 20);
    });
  }

  // ── Event Listeners ────────────────────────────────────────────────
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      window.location.hash = page;
    });
  });

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".filter-btn")
        .forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      currentPeriod = btn.dataset.period;
      if (currentPage === "dashboard") renderDashboard();
    });
  });

  document.getElementById("actTypeFilter").addEventListener("change", (e) => {
    actTypeFilter = e.target.value;
    renderActivities();
  });

  document.getElementById("actSortFilter").addEventListener("change", (e) => {
    actSortFilter = e.target.value;
    renderActivities();
  });

  window.addEventListener("hashchange", handleHash);

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (currentPage === "dashboard") renderDashboard();
      else if (currentPage === "goals") renderGoals();
    }, 150);
  });

  // ── Init ───────────────────────────────────────────────────────────
  handleHash();
})();
