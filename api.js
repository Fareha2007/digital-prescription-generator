// api.js - the pages talk to server.js (and so to MySQL) only through these functions.

if (location.protocol === "file:") {
  alert("Open this app at http://localhost:3000 (run: node server.js). Double-clicking the file cannot reach the database.");
}

async function apiCall(url, body) {
  const options = body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {};
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Server error");
  return data;
}

function getPatients(search) { return apiCall("/api/patients?search=" + encodeURIComponent(search || "")); }
function addPatient(data)    { return apiCall("/api/patients", data); }              // returns { patientId }
function getPatient(id)      { return apiCall("/api/patients/" + encodeURIComponent(id)); }   // { patient, visits }
function addVisit(visit)     { return apiCall("/api/visits", visit); }

// Makes text safe to put inside innerHTML
function esc(text) {
  const d = document.createElement("div");
  d.textContent = text == null ? "" : text;
  return d.innerHTML;
}

// "2026-12-01" -> "01 Dec 2026"
function fmtDate(d) {
  if (!d) return "---";
  const parts = String(d).slice(0, 10).split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return parts[2] + " " + months[parseInt(parts[1], 10) - 1] + " " + parts[0];
}

// Remedy list for the autocomplete. To add a remedy, just add a line here.
const REMEDIES = [
  "Nux Vomica 30C - 4 pills twice daily",
  "Belladonna 200C - 4 pills morning & night",
  "Arnica Montana 30C - 4 pills 3 times daily",
  "Pulsatilla 30C - 4 pills bedtime",
  "Bryonia Alba 30C - 4 pills twice daily",
  "Rhus Tox 200C - 4 pills twice daily",
  "Sulphur 30C - 4 pills in morning",
  "Arsenicum Album 30C - 4 pills twice daily",
  "Aconitum Napellus 30C - 4 pills every 2 hours",
  "Apis Mellifica 30C - 4 pills 3 times daily",
  "Calcarea Carbonica 200C - 4 pills once a week",
  "Chamomilla 30C - 4 pills 3 times daily",
  "Gelsemium 30C - 4 pills twice daily",
  "Ignatia Amara 30C - 4 pills twice daily",
  "Lycopodium 200C - 4 pills once a week",
  "Natrum Muriaticum 200C - 4 pills once a week",
  "Phosphorus 200C - 4 pills once a week",
  "Silicea 200C - 4 pills once a week",
  "Thuja Occidentalis 200C - 4 pills once a week",
  "Sepia 200C - 4 pills once a week"
];
