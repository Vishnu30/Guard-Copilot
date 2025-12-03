// All JS in a single file, with null checks to avoid breaking UI

// ---- Static "memory" of visitors ----
const visitors = [
  { id: 1, name: "Rohit Kumar", type: "Delivery", primaryFlat: "B-1203", visits30d: 14, usualTimeBand: "6–9 PM", aiLabel: "Frequent food delivery partner", usualPurpose: "Food delivery – Swiggy" },
  { id: 2, name: "Anita Devi", type: "Staff", primaryFlat: "A-803", visits30d: 26, usualTimeBand: "8–10 AM", aiLabel: "Househelp – daily", usualPurpose: "Household staff – maid" },
  { id: 3, name: "BlueDart Courier", type: "Delivery", primaryFlat: "Multiple", visits30d: 11, usualTimeBand: "3–6 PM", aiLabel: "Courier – parcels", usualPurpose: "Parcel delivery" },
  { id: 4, name: "Ramesh Singh", type: "Vendor", primaryFlat: "Tower C – multiple", visits30d: 9, usualTimeBand: "11 AM–1 PM", aiLabel: "Water can supplier", usualPurpose: "Water can delivery" },
  { id: 5, name: "Priya Sharma", type: "Guest", primaryFlat: "D-502", visits30d: 2, usualTimeBand: "7–9 PM", aiLabel: "Family guest – occasional", usualPurpose: "Personal visit" },
  { id: 6, name: "Urban Company – AC Service", type: "Vendor", primaryFlat: "C-904", visits30d: 3, usualTimeBand: "12–4 PM", aiLabel: "On-demand service vendor", usualPurpose: "AC service" },
  { id: 7, name: "Zomato Partner", type: "Delivery", primaryFlat: "D-1001", visits30d: 7, usualTimeBand: "8–10 PM", aiLabel: "Evening food delivery", usualPurpose: "Food delivery – Zomato" },
  { id: 8, name: "Kiran – Driver", type: "Staff", primaryFlat: "B-1203", visits30d: 20, usualTimeBand: "7–9 AM", aiLabel: "Driver – daily", usualPurpose: "Driver duty" },
  { id: 9, name: "Milk Booth", type: "Vendor", primaryFlat: "Tower A – kiosk", visits30d: 18, usualTimeBand: "6–8 AM", aiLabel: "Community vendor", usualPurpose: "Milk & essentials" },
  { id: 10, name: "First-time visitor", type: "Guest", primaryFlat: "Unknown", visits30d: 1, usualTimeBand: "Varies", aiLabel: "New visitor", usualPurpose: "To be confirmed" }
];

// ---- State ----
let currentSuggestion = null;
let entries = [];
let anomalies = [];

let totalProcessingSeconds = 0;
let totalEntries = 0;
let totalAiProcessingSeconds = 0;
let totalAiEntries = 0;
let totalManualProcessingSeconds = 0;
let totalManualEntries = 0;

let lastCaptureContext = null;
let lastEntryContext = null;

// ---- Helpers ----
function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Ensure DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  // Basic lookups
  const navItems = document.querySelectorAll(".nav-item");
  const views = document.querySelectorAll(".view");

  const simulateCaptureBtn = document.getElementById("simulateCaptureBtn");
  const captureSummaryEl = document.getElementById("captureSummary");
  const captureNameEl = document.getElementById("captureName");
  const captureTypeEl = document.getElementById("captureType");
  const captureVisitCountEl = document.getElementById("captureVisitCount");
  const captureFootnoteEl = document.getElementById("captureFootnote");

  const visitorNameInput = document.getElementById("visitorName");
  const visitorTypeSelect = document.getElementById("visitorType");
  const phoneInput = document.getElementById("phone");
  const flatInput = document.getElementById("flat");
  const residentInput = document.getElementById("resident");
  const purposeInput = document.getElementById("purpose");

  const nameSuggestionEl = document.getElementById("nameSuggestion");
  const acceptAISuggestionsBtn = document.getElementById("acceptAISuggestions");
  const logEntryBtn = document.getElementById("logEntryBtn");

  const recentEntriesBody = document.getElementById("recentEntriesBody");
  const todayProcessingTimeChip = document.getElementById("todayProcessingTime");
  const aiHighlightsList = document.getElementById("aiHighlights");
  const anomalyListEl = document.getElementById("anomalyList");

  const filterTypeSelect = document.getElementById("filterType");
  const filterFrequencySelect = document.getElementById("filterFrequency");
  const visitorTableBody = document.getElementById("visitorTableBody");

  const metricProcessingTimeEl = document.getElementById("metricProcessingTime");
  const metricAiShareEl = document.getElementById("metricAiShare");
  const metricEntriesTodayEl = document.getElementById("metricEntriesToday");
  const metricAiAvgEl = document.getElementById("metricAiAvg");
  const metricManualAvgEl = document.getElementById("metricManualAvg");
  const barAiEl = document.getElementById("barAi");
  const barManualEl = document.getElementById("barManual");

  const apiPayloadEl = document.getElementById("apiPayload");
  const apiToggleButtons = document.querySelectorAll(".api-toggle");

  // ---- Navigation ----
  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      navItems.forEach((b) => b.classList.remove("active"));
      views.forEach((v) => v.classList.remove("active"));
      btn.classList.add("active");
      const view = document.getElementById(targetId);
      if (view) view.classList.add("active");
    });
  });

  // ---- Simulate capture ----
  if (simulateCaptureBtn) {
    simulateCaptureBtn.addEventListener("click", () => {
      const frequent = visitors.filter((v) => v.visits30d > 8);
      const picked =
        frequent.length > 0
          ? frequent[randomInt(0, frequent.length - 1)]
          : visitors[randomInt(0, visitors.length - 1)];

      const flatGuess =
        picked.primaryFlat &&
        picked.primaryFlat !== "Multiple" &&
        picked.primaryFlat !== "Unknown"
          ? picked.primaryFlat
          : "B-1203";

      currentSuggestion = {
        source: "capture",
        visitor: picked,
        flat: flatGuess,
        purpose: picked.usualPurpose || "",
        phone: "+91-98" + randomInt(1000000, 9999999),
        resident:
          picked.primaryFlat && picked.primaryFlat !== "Unknown"
            ? "Resident of " + flatGuess
            : ""
      };

      if (captureNameEl) captureNameEl.textContent = picked.name;
      if (captureTypeEl) captureTypeEl.textContent = picked.type;
      if (captureVisitCountEl) captureVisitCountEl.textContent = String(picked.visits30d);
      if (captureFootnoteEl) {
        captureFootnoteEl.textContent =
          "Copilot believes this visitor is most likely here for " +
          flatGuess +
          " around " +
          picked.usualTimeBand +
          ". In production this comes from historical logs.";
      }
      if (captureSummaryEl) captureSummaryEl.classList.remove("hidden");

      // Save ingest context for API viewer
      lastCaptureContext = {
        captured_at: new Date().toISOString(),
        guard_id: "guard_17",
        community_id: "MG_COMMUNITY_1024",
        device_id: "gate-tablet-3",
        raw: {
          plate: "KA01AB" + randomInt(1000, 9999),
          image_id: "img_" + randomInt(100000, 999999)
        },
        match: {
          visitor_id: "visitor_" + picked.id,
          name: picked.name,
          type: picked.type,
          visits_30d: picked.visits30d,
          probable_flat: flatGuess,
          confidence_score: 0.86,
          usual_time_band: picked.usualTimeBand
        }
      };

      updateApiPayloadViewer();
      showSuggestionMessage(
        picked,
        picked.name +
          " – " +
          picked.visits30d +
          " visits, usually " +
          picked.usualTimeBand +
          " to " +
          flatGuess
      );
    });
  }

  // ---- Name typing suggestions ----
  if (visitorNameInput) {
    visitorNameInput.addEventListener("input", (e) => {
      const val = (e.target.value || "").trim().toLowerCase();
      if (!val) {
        if (nameSuggestionEl) nameSuggestionEl.classList.add("hidden");
        currentSuggestion = null;
        return;
      }
      const match = visitors.find((v) =>
        v.name.toLowerCase().startsWith(val)
      );
      if (!match) {
        if (nameSuggestionEl) nameSuggestionEl.classList.add("hidden");
        currentSuggestion = null;
        return;
      }

      const flat =
        match.primaryFlat &&
        match.primaryFlat !== "Multiple" &&
        match.primaryFlat !== "Unknown"
          ? match.primaryFlat
          : "B-1203";

      currentSuggestion = {
        source: "typing",
        visitor: match,
        flat,
        purpose: match.usualPurpose || "",
        phone: "+91-9" + randomInt(10000000, 99999999),
        resident:
          match.primaryFlat && match.primaryFlat !== "Unknown"
            ? "Resident of " + flat
            : ""
      };

      showSuggestionMessage(
        match,
        match.name +
          " – " +
          match.visits30d +
          " visits, likely for " +
          flat +
          " (" +
          match.usualTimeBand +
          ")"
      );
    });
  }

  function showSuggestionMessage(v, text) {
    if (!nameSuggestionEl) return;
    nameSuggestionEl.textContent =
      "AI: " + text + ". Click 'Apply AI suggestions' to use.";
    nameSuggestionEl.classList.remove("hidden");
  }

  // ---- Apply AI suggestions ----
  if (acceptAISuggestionsBtn) {
    acceptAISuggestionsBtn.addEventListener("click", () => {
      if (!currentSuggestion) return;
      const v = currentSuggestion.visitor;
      if (visitorNameInput) visitorNameInput.value = v.name;
      if (visitorTypeSelect) visitorTypeSelect.value = v.type;
      if (flatInput) flatInput.value = currentSuggestion.flat;
      if (purposeInput) purposeInput.value = currentSuggestion.purpose;
      if (phoneInput) phoneInput.value = currentSuggestion.phone;
      if (residentInput) residentInput.value = currentSuggestion.resident;
    });
  }

  // ---- Log entry ----
  if (logEntryBtn) {
    logEntryBtn.addEventListener("click", () => {
      const now = new Date();
      const hour = now.getHours();

      const name =
        (visitorNameInput && visitorNameInput.value.trim()) || "Unnamed visitor";
      const type = (visitorTypeSelect && visitorTypeSelect.value) || "Unknown";
      const flat = (flatInput && flatInput.value.trim()) || "Unknown";

      const fromAI =
        !!currentSuggestion &&
        name.toLowerCase() === currentSuggestion.visitor.name.toLowerCase();

      const processingSeconds = fromAI ? randomInt(5, 11) : randomInt(10, 22);

      const entry = {
        time: formatTime(now),
        isoTime: now.toISOString(),
        hour,
        name,
        type,
        flat,
        fromAI,
        processingSeconds
      };

      entries.unshift(entry);
      if (entries.length > 8) entries.pop();

      totalEntries += 1;
      totalProcessingSeconds += processingSeconds;

      if (fromAI) {
        totalAiEntries += 1;
        totalAiProcessingSeconds += processingSeconds;
      } else {
        totalManualEntries += 1;
        totalManualProcessingSeconds += processingSeconds;
      }

      detectAnomalies(entry);
      updateRecentEntries();
      updateMetricsAndHighlights();
      renderAnomalies();

      lastEntryContext = buildOutgoingPayload(entry);
      updateApiPayloadViewer();
    });
  }

  // ---- Anomaly detection ----
  function detectAnomalies(entry) {
    const matchedVisitor = visitors.find(
      (v) => v.name.toLowerCase() === entry.name.toLowerCase()
    );
    const visitCount = matchedVisitor ? matchedVisitor.visits30d : 1;

    let text = "";

    if (
      entry.type === "Guest" &&
      (entry.hour >= 22 || entry.hour <= 6) &&
      visitCount <= 2
    ) {
      text =
        "Late-hour first/second-time guest for flat " +
        entry.flat +
        " (" +
        entry.name +
        ").";
    }

    if (
      entry.type === "Delivery" &&
      matchedVisitor &&
      matchedVisitor.primaryFlat !== "Multiple" &&
      matchedVisitor.primaryFlat !== "Unknown" &&
      matchedVisitor.primaryFlat !== entry.flat
    ) {
      text =
        "Delivery partner " +
        entry.name +
        " usually visits " +
        matchedVisitor.primaryFlat +
        " but is now logged for " +
        entry.flat +
        ".";
    }

    if (!text) return;

    anomalies.unshift({ time: entry.time, text });
    if (anomalies.length > 4) anomalies.pop();
  }

  // ---- Recent entries table ----
  function updateRecentEntries() {
    if (!recentEntriesBody) return;
    recentEntriesBody.innerHTML = "";
    if (entries.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 5;
      cell.textContent =
        "No entries logged yet – simulate a capture and log one to see Copilot in action.";
      cell.style.fontSize = "11px";
      cell.style.color = "#8c8296";
      row.appendChild(cell);
      recentEntriesBody.appendChild(row);
      return;
    }
    entries.forEach((e) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" +
        e.time +
        "</td><td>" +
        e.name +
        "</td><td>" +
        e.flat +
        "</td><td>" +
        e.type +
        "</td><td>" +
        (e.fromAI ? "Yes" : "No") +
        "</td>";
      recentEntriesBody.appendChild(tr);
    });
  }

  // ---- Anomaly list ----
  function renderAnomalies() {
    if (!anomalyListEl) return;
    anomalyListEl.innerHTML = "";
    if (anomalies.length === 0) {
      const li = document.createElement("li");
      li.textContent =
        "No anomalies detected in this short simulation. In production, this would run continuously in the background.";
      anomalyListEl.appendChild(li);
      return;
    }
    anomalies.forEach((a) => {
      const li = document.createElement("li");
      const badge = document.createElement("span");
      badge.className = "badge-anomaly";
      badge.textContent = "Signal";
      const text = document.createElement("span");
      text.textContent = a.text + " • " + a.time;
      li.appendChild(badge);
      li.appendChild(text);
      anomalyListEl.appendChild(li);
    });
  }

  // ---- Visitor table ----
  function renderVisitorTable() {
    if (!visitorTableBody) return;
    const typeFilter = filterTypeSelect ? filterTypeSelect.value : "All";
    const freqFilter = filterFrequencySelect ? filterFrequencySelect.value : "All";

    let filtered = visitors.slice();
    if (typeFilter && typeFilter !== "All") {
      filtered = filtered.filter((v) => v.type === typeFilter);
    }
    if (freqFilter === "Frequent") {
      filtered = filtered.filter((v) => v.visits30d > 8);
    } else if (freqFilter === "New") {
      filtered = filtered.filter((v) => v.visits30d <= 2);
    }

    visitorTableBody.innerHTML = "";
    if (filtered.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 6;
      cell.textContent = "No visitors matching selected filters.";
      cell.style.fontSize = "11px";
      cell.style.color = "#8c8296";
      row.appendChild(cell);
      visitorTableBody.appendChild(row);
      return;
    }

    filtered.forEach((v) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" +
        v.name +
        "</td><td>" +
        v.type +
        "</td><td>" +
        v.primaryFlat +
        "</td><td>" +
        v.visits30d +
        "</td><td>" +
        v.usualTimeBand +
        "</td><td>" +
        v.aiLabel +
        "</td>";
      visitorTableBody.appendChild(tr);
    });
  }

  if (filterTypeSelect) {
    filterTypeSelect.addEventListener("change", renderVisitorTable);
  }
  if (filterFrequencySelect) {
    filterFrequencySelect.addEventListener("change", renderVisitorTable);
  }

  // ---- Metrics & highlights ----
  function updateMetricsAndHighlights() {
    if (!metricProcessingTimeEl || !todayProcessingTimeChip) return;

    if (totalEntries === 0) {
      todayProcessingTimeChip.textContent = "Avg: –";
      metricProcessingTimeEl.textContent = "–";
      if (metricAiShareEl) metricAiShareEl.textContent = "–";
      if (metricEntriesTodayEl) metricEntriesTodayEl.textContent = "0";
      if (metricAiAvgEl) metricAiAvgEl.textContent = "–";
      if (metricManualAvgEl) metricManualAvgEl.textContent = "–";
      if (barAiEl) barAiEl.style.width = "40%";
      if (barManualEl) barManualEl.style.width = "40%";
    } else {
      const avg = Math.round(totalProcessingSeconds / totalEntries);
      todayProcessingTimeChip.textContent = "Avg: " + avg + "s";
      metricProcessingTimeEl.textContent = avg + " s";
      if (metricEntriesTodayEl) metricEntriesTodayEl.textContent = String(totalEntries);

      const aiShare =
        totalAiEntries === 0
          ? 0
          : Math.round((totalAiEntries / totalEntries) * 100);
      if (metricAiShareEl) metricAiShareEl.textContent = aiShare + " %";

      const aiAvg =
        totalAiEntries === 0
          ? null
          : Math.round(totalAiProcessingSeconds / totalAiEntries);
      const manualAvg =
        totalManualEntries === 0
          ? null
          : Math.round(totalManualProcessingSeconds / totalManualEntries);

      if (metricAiAvgEl)
        metricAiAvgEl.textContent = aiAvg === null ? "–" : aiAvg + " ";
      if (metricManualAvgEl)
        metricManualAvgEl.textContent = manualAvg === null ? "–" : manualAvg + " ";

      if (aiAvg && manualAvg && barAiEl && barManualEl) {
        const max = Math.max(aiAvg, manualAvg);
        const aiWidth = Math.max(15, Math.round((aiAvg / max) * 100));
        const manualWidth = Math.max(15, Math.round((manualAvg / max) * 100));
        barAiEl.style.width = aiWidth + "%";
        barManualEl.style.width = manualWidth + "%";
      }
    }

    if (!aiHighlightsList) return;
    aiHighlightsList.innerHTML = "";
    const bullets = [];

    if (totalEntries === 0) {
      bullets.push(
        "No live traffic yet – simulate a capture and log a few entries to see Copilot behaviour."
      );
    } else {
      bullets.push(
        "Copilot assisted with " +
          totalAiEntries +
          " of " +
          totalEntries +
          " entries in this simulation."
      );
      bullets.push(
        "Average processing time for these entries is approximately " +
          Math.round(totalProcessingSeconds / totalEntries) +
          " seconds."
      );
    }

    const frequent = visitors.filter((v) => v.visits30d > 8).length;
    bullets.push(
      "Copilot has memory of " +
        frequent +
        " high-frequency visitors (over 8 visits / 30 days) at this gate."
    );
    bullets.push(
      "Designed as a thin AI layer on top of existing MyGate guard workflows and visitor logs."
    );

    bullets.forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      aiHighlightsList.appendChild(li);
    });
  }

  // ---- API payload viewer ----
  function buildOutgoingPayload(entry) {
    return {
      event: "visitor_entry_logged",
      community_id: "MG_COMMUNITY_1024",
      gate_id: "front-gate-1",
      guard_id: "guard_17",
      source: "guard_copilot_concept",
      payload: {
        visitor_name: entry.name,
        visitor_type: entry.type,
        flat: entry.flat,
        phone: (phoneInput && phoneInput.value) || null,
        resident_label: (residentInput && residentInput.value) || null,
        purpose: (purposeInput && purposeInput.value) || null,
        from_ai_suggestion: entry.fromAI,
        processing_time_seconds: entry.processingSeconds,
        logged_at: entry.isoTime
      }
    };
  }

  function updateApiPayloadViewer() {
    if (!apiPayloadEl) return;
    const activeBtn = document.querySelector(".api-toggle.active");
    const mode = activeBtn ? activeBtn.getAttribute("data-api") : "ingest";

    if (mode === "ingest") {
      if (!lastCaptureContext) {
        apiPayloadEl.textContent =
          "// No capture yet.\n// Click “Simulate ID / plate capture” to see an example payload that Copilot would receive from MyGate.";
        return;
      }
      const payload = {
        event: "visitor_candidate_detected",
        ...lastCaptureContext
      };
      apiPayloadEl.textContent = JSON.stringify(payload, null, 2);
    } else {
      if (!lastEntryContext) {
        apiPayloadEl.textContent =
          "// No entry logged yet.\n// Log an entry (with or without AI) to see what Copilot would write back to MyGate.";
        return;
      }
      apiPayloadEl.textContent = JSON.stringify(lastEntryContext, null, 2);
    }
  }

  apiToggleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      apiToggleButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      updateApiPayloadViewer();
    });
  });

  // ---- Initial render ----
  renderVisitorTable();
  updateRecentEntries();
  updateMetricsAndHighlights();
  renderAnomalies();
  updateApiPayloadViewer();
});
