/* =====================================================================
   CarWise Egypt - Garage Finder
   Author: Ali Abaza - 19003384

   What this file does (PD1 user stories):
   - Search garages by area (empty or no match -> message)
   - Filter garages by service type
   - Show a garage's name, location, contact details and services,
     with "Information unavailable" for anything missing
   - Live API: OpenStreetMap Nominatim finds the searched area, and an
     OpenStreetMap map shows where the garage is
   ===================================================================== */

/* ---------- 1. Garage data ---------- */
// phone: null or services: [] means we don't have that information.
const GARAGES = [
  { id: 1, name: "Turbo Works", area: "Shorouk City", lat: 30.1286, lon: 31.6081,
    phone: "+20 100 555 0101", hours: "Sat-Thu, 10 AM - 9 PM", services: ["Tuning", "Maintenance", "Electrical"] },
  { id: 2, name: "Pit Stop Auto Care", area: "New Cairo", lat: 30.0074, lon: 31.4913,
    phone: "+20 100 555 0102", hours: "Daily, 9 AM - 11 PM", services: ["Maintenance", "Tires", "Detailing"] },
  { id: 3, name: "Madinaty Motor Lab", area: "Madinaty", lat: 30.1070, lon: 31.6380,
    phone: null, hours: "Sat-Thu, 11 AM - 8 PM", services: ["Bodywork", "Detailing"] },
  { id: 4, name: "Zayed Performance", area: "Sheikh Zayed", lat: 30.0394, lon: 30.9894,
    phone: "+20 100 555 0104", hours: null, services: ["Tuning", "Tires"] },
  { id: 5, name: "Nasr City Service Center", area: "Nasr City", lat: 30.0566, lon: 31.3301,
    phone: "+20 100 555 0105", hours: "Sat-Thu, 9 AM - 6 PM", services: ["Maintenance", "Electrical"] },
  { id: 6, name: "Maadi Body & Paint", area: "Maadi", lat: 29.9602, lon: 31.2569,
    phone: "+20 100 555 0106", hours: "Daily, 10 AM - 10 PM", services: ["Bodywork"] },
  { id: 7, name: "October Tyre Hub", area: "6th of October", lat: 29.9381, lon: 30.9135,
    phone: null, hours: null, services: [] },
  { id: 8, name: "Fifth Settlement Detailing", area: "New Cairo", lat: 30.0200, lon: 31.4400,
    phone: "+20 100 555 0108", hours: "Daily, 12 PM - 12 AM", services: ["Detailing", "Tires"] }
];

const list = document.getElementById("garage-list");
const details = document.getElementById("garage-details");
const areaInput = document.getElementById("area-input");
const serviceSelect = document.getElementById("service-select");
const msg = document.getElementById("garage-msg");
let selectedId = null;

// Fill the area suggestions with the areas we have (no duplicates).
const areas = [];
GARAGES.forEach(function (g) {
  if (!areas.includes(g.area)) areas.push(g.area);
});
document.getElementById("area-list").innerHTML =
  areas.map(function (a) { return '<option value="' + a + '">'; }).join("");

// Stop typed text from being read as HTML when we put it on the page.
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showMessage(text, type) {
  msg.textContent = text;
  msg.className = "msg " + type;
}

/* ---------- 2. The list ---------- */

function renderList(garages) {
  list.innerHTML = "";
  document.getElementById("garage-count").textContent = garages.length + " found";

  if (garages.length === 0) {
    list.innerHTML = '<p class="empty">No garages match your search.</p>';
    return;
  }

  garages.forEach(function (g) {
    const row = document.createElement("button");
    row.className = "row-item garage-row" + (g.id === selectedId ? " selected" : "");
    row.style.cssText = "width:100%; text-align:left; cursor:pointer; font:inherit; color:inherit";
    row.dataset.id = g.id;
    row.innerHTML =
      '<span class="icon-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg></span>' +
      '<span class="grow"><strong>' + g.name + '</strong><br><span class="muted small">' + g.area + "</span></span>" +
      '<span class="chev">&rsaquo;</span>';
    list.appendChild(row);
  });
}

/* ---------- 3. Search by area + filter by service ---------- */

function filterGarages(area, service) {
  return GARAGES.filter(function (g) {
    const matchesArea = area === "" || g.area.toLowerCase().includes(area.toLowerCase());
    const matchesService = service === "All" || g.services.includes(service);
    return matchesArea && matchesService;
  });
}

document.getElementById("garage-search-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const area = areaInput.value.trim();
  const service = serviceSelect.value;

  // Acceptance criteria: an empty location shows a message.
  if (area === "") {
    showMessage("Please enter a location or choose an area to search.", "error");
    return;
  }

  const results = filterGarages(area, service);
  document.getElementById("garage-title").textContent = "Garages in \"" + area + "\"";
  renderList(results);

  if (results.length === 0) {
    showMessage("No garages found in " + area + (service !== "All" ? " for " + service : "") + ".", "error");
  } else {
    msg.textContent = "";
  }

  findArea(area); // live API: show where this area is
});

// Changing the service type re-filters the current list straight away.
serviceSelect.addEventListener("change", function () {
  const area = areaInput.value.trim();
  document.getElementById("garage-title").textContent = area === "" ? "All garages" : "Garages in \"" + area + "\"";
  renderList(filterGarages(area, serviceSelect.value));
});

/* ---------- 4. Live API: OpenStreetMap Nominatim ---------- */
// JSON returned: [ { "display_name": "New Cairo, Cairo, Egypt", "lat": "30.03", "lon": "31.47", ... } ]
function findArea(area) {
  const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=eg&accept-language=en&q=" +
    encodeURIComponent(area);

  fetch(url)
    .then(function (response) { return response.json(); })
    .then(function (results) {
      if (results.length === 0) return;
      const place = results[0];
      selectedId = null;
      details.innerHTML =
        '<p class="eyebrow">Area found on OpenStreetMap</p>' +
        '<h2 style="margin:6px 0 4px">' + escapeHTML(area) + "</h2>" +
        '<p class="muted small">' + escapeHTML(place.display_name) + "</p>" +
        mapHTML(Number(place.lat), Number(place.lon), 0.08) +
        '<p class="muted small" style="margin-top:10px">Choose a garage from the list to see its details.</p>';
    })
    .catch(function () {
      // the list still works without the map
    });
}

// An OpenStreetMap map around a point; "zoom" is how far out the box goes.
function mapHTML(lat, lon, zoom) {
  const bbox = [lon - zoom, lat - zoom / 2, lon + zoom, lat + zoom / 2].join(",");
  return '<iframe class="map-frame" title="Map" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=' +
    bbox + "&layer=mapnik&marker=" + lat + "," + lon + '"></iframe>';
}

/* ---------- 5. Garage details ---------- */

list.addEventListener("click", function (event) {
  const row = event.target.closest("[data-id]");
  if (!row) return;
  selectedId = Number(row.dataset.id);
  showDetails(GARAGES.find(function (g) { return g.id === selectedId; }));

  // highlight the chosen row
  document.querySelectorAll(".garage-row").forEach(function (r) {
    r.classList.toggle("selected", Number(r.dataset.id) === selectedId);
  });
});

// Acceptance criteria: missing info shows "Information unavailable".
function orUnavailable(value) {
  return value ? value : '<span class="unavailable">Information unavailable</span>';
}

function showDetails(g) {
  const servicesHTML = g.services.length > 0
    ? g.services.map(function (s) { return '<span class="badge blue">' + s + "</span>"; }).join("")
    : '<span class="unavailable">Information unavailable</span>';

  details.innerHTML =
    '<p class="eyebrow">' + g.area + "</p>" +
    '<h2 style="margin:6px 0 10px">' + g.name + "</h2>" +
    '<div class="kv">' +
      "<div><span>Location</span><span>" + g.area + ", Egypt</span></div>" +
      "<div><span>Phone</span><span>" + orUnavailable(g.phone) + "</span></div>" +
      "<div><span>Opening hours</span><span>" + orUnavailable(g.hours) + "</span></div>" +
    "</div>" +
    '<p class="eyebrow">Services</p>' +
    '<div class="services">' + servicesHTML + "</div>" +
    mapHTML(g.lat, g.lon, 0.02);

  // on phones the details are under the list, so scroll to them
  if (window.innerWidth < 900) {
    details.scrollIntoView({ behavior: "smooth" });
  }
}

/* ---------- 6. Start: show every garage ---------- */
renderList(GARAGES);
