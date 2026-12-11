/* =====================================================================
   CarWise Egypt - Parts Finder
   Author: Ibrahim Yasser - 16001033

   What this file does (PD1 user stories):
   - Search parts by name (empty search or no match -> message)
   - Filter parts by category (no match -> "No parts found")
   - Open a part to see its price, compatibility, brand and warranty
   - Add a part to "My garage" (saved in localStorage)

   Live API: ExchangeRate-API open endpoint (free, no key)
   https://open.er-api.com/v6/latest/EGP  -> shows each price in USD and EUR
   ===================================================================== */

/* ---------- 1. Parts data (prices in EGP) ---------- */
const PARTS = [
  { id: 1, name: "Air Filter", category: "Filters", price: 1200, brand: "Bosch", warranty: "6 months", replace: "15,000 km", stock: true,
    fits: "BMW 320i", desc: "Keeps dust and debris out of your engine for cleaner air and better fuel efficiency." },
  { id: 2, name: "Brake Pads", category: "Brakes", price: 2500, brand: "Brembo", warranty: "1 year", replace: "30,000 km", stock: true,
    fits: "BMW 320i", desc: "Front ceramic pads with low dust and quiet, strong braking." },
  { id: 3, name: "Spark Plug", category: "Engine", price: 450, brand: "NGK", warranty: "6 months", replace: "40,000 km", stock: true,
    fits: "Most 4-cylinder engines", desc: "Iridium spark plug for a smooth idle and reliable starts." },
  { id: 4, name: "Oil Filter", category: "Filters", price: 350, brand: "Mann", warranty: "6 months", replace: "10,000 km", stock: true,
    fits: "BMW 320i", desc: "Catches metal particles so the oil stays clean between changes." },
  { id: 5, name: "Car Battery", category: "Electrical", price: 4800, brand: "Varta", warranty: "2 years", replace: "4 years", stock: false,
    fits: "Most sedans", desc: "70Ah AGM battery for cars with start-stop systems." },
  { id: 6, name: "Cold Air Intake", category: "Performance", price: 18000, brand: "K&N", warranty: "1 year", replace: "Washable", stock: true,
    fits: "BMW 3 Series", desc: "Bigger, cooler air supply for more power and a sportier sound." },
  { id: 7, name: "Coilover Kit", category: "Suspension", price: 70000, brand: "KW", warranty: "2 years", replace: "100,000 km", stock: true,
    fits: "BMW 3 Series", desc: "Height and damping adjustable suspension for sharper handling." },
  { id: 8, name: "Rear Spoiler", category: "Exterior", price: 9500, brand: "Maxton", warranty: "1 year", replace: "-", stock: true,
    fits: "BMW 3 Series", desc: "Gloss black boot spoiler that fits on without drilling." },
  { id: 9, name: "Carbon Shift Knob", category: "Interior", price: 1800, brand: "OEM+", warranty: "6 months", replace: "-", stock: false,
    fits: "Manual and DCT gearboxes", desc: "Weighted carbon knob for a premium feel." },
  { id: 10, name: "Brake Discs", category: "Brakes", price: 6500, brand: "Zimmermann", warranty: "1 year", replace: "60,000 km", stock: true,
    fits: "BMW 320i", desc: "Coated front discs that resist rust and stay cool." },
  { id: 11, name: "Cabin Filter", category: "Filters", price: 600, brand: "Bosch", warranty: "6 months", replace: "15,000 km", stock: true,
    fits: "Most sedans", desc: "Activated carbon filter that keeps dust and smells out of the cabin." },
  { id: 12, name: "Alternator", category: "Electrical", price: 12500, brand: "Valeo", warranty: "1 year", replace: "150,000 km", stock: true,
    fits: "BMW 320i", desc: "Keeps the battery charged and powers the electrics while driving." }
];

// Icon for each category (same style as the Figma list).
const ICONS = {
  Filters: '<path d="M4 7h10M4 12h16M10 17h10"/>',
  Brakes: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  Engine: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  Electrical: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 4v3M17 4v3M7 13h3M14 13h3M15.5 11.5v3"/>',
  Performance: '<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4-5"/>',
  Suspension: '<path d="M12 2v3M12 19v3M8 5h8l-8 3h8l-8 3h8l-8 3h8l-8 3h8"/>',
  Exterior: '<path d="M3 15l2-5h14l2 5v3H3z"/><circle cx="7" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/>',
  Interior: '<path d="M8 3h8l1 8H7z"/><path d="M6 11h12v4H6zM8 15l-1 6M16 15l1 6"/>'
};

function iconSVG(category) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[category] + "</svg>";
}

/* ---------- 2. State ---------- */
let currentCategory = "All";
let currentQuery = "";
let rates = null; // filled by the live API: { USD: 0.02, EUR: 0.019 }
let myGarage = JSON.parse(localStorage.getItem("carwise-parts-garage")) || [];

const list = document.getElementById("parts-list");
const searchInput = document.getElementById("parts-search");
const searchMsg = document.getElementById("search-msg");
const modal = document.getElementById("part-modal");

function egp(amount) {
  return amount.toLocaleString() + " EGP";
}

/* ---------- 3. Live API: today's exchange rates ---------- */
// JSON returned (shortened):
// { "result": "success", "base_code": "EGP", "time_last_update_utc": "...",
//   "rates": { "EGP": 1, "USD": 0.0204, "EUR": 0.0187, ... } }
fetch("https://open.er-api.com/v6/latest/EGP")
  .then(function (response) { return response.json(); })
  .then(function (json) {
    if (json.result !== "success") throw new Error("API error");
    rates = { USD: json.rates.USD, EUR: json.rates.EUR };

    const updated = json.time_last_update_utc.slice(0, 16); // "Thu, 10 Dec 2026"
    document.getElementById("rates").innerHTML =
      '<span class="badge green">1 USD = ' + (1 / rates.USD).toFixed(2) + " EGP</span>" +
      '<span class="badge green">1 EUR = ' + (1 / rates.EUR).toFixed(2) + " EGP</span>" +
      '<span class="muted small">Updated ' + updated + "</span>";
    renderParts(); // redraw so every card also shows its USD price
  })
  .catch(function () {
    document.getElementById("rates").innerHTML =
      '<span class="muted small">Live rates unavailable right now. Prices are shown in EGP only.</span>';
  });

// "1,200 EGP" -> "≈ $24.50 · €22.40" using the live rates
function foreignPrice(amount) {
  if (!rates) return "";
  return "&asymp; $" + (amount * rates.USD).toFixed(2) + " &middot; &euro;" + (amount * rates.EUR).toFixed(2);
}

/* ---------- 4. Search and filter ---------- */

function renderParts() {
  const results = PARTS.filter(function (p) {
    const matchesCategory = currentCategory === "All" || p.category === currentCategory;
    const matchesQuery = p.name.toLowerCase().includes(currentQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  // title like the Figma: "Popular parts" or 'Results for "filter"'
  document.getElementById("results-title").textContent =
    currentQuery === "" ? (currentCategory === "All" ? "Popular parts" : currentCategory + " parts")
                        : 'Results for "' + currentQuery + '"';
  document.getElementById("results-count").textContent = results.length + " found";

  list.innerHTML = "";
  if (results.length === 0) {
    list.innerHTML = '<p class="empty" style="grid-column:1/-1">No parts found</p>';
    return;
  }

  results.forEach(function (p) {
    const row = document.createElement("button");
    row.className = "row-item";
    row.style.cssText = "width:100%; text-align:left; cursor:pointer; font:inherit; color:inherit";
    row.dataset.id = p.id;
    row.innerHTML =
      '<span class="icon-box">' + iconSVG(p.category) + "</span>" +
      '<span class="grow">' +
        '<span class="eyebrow">' + p.category + "</span><br>" +
        "<strong>" + p.name + "</strong><br>" +
        '<span class="part-price">' + egp(p.price) + " " + foreignPrice(p.price) + "</span>" +
      "</span>" +
      '<span class="chev">&rsaquo;</span>';
    list.appendChild(row);
  });
}

// The search box: an empty search shows a message instead of results.
document.getElementById("parts-search-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const query = searchInput.value.trim();

  if (query === "") {
    searchMsg.textContent = "Please type a part name to search.";
    searchMsg.className = "msg error";
    return;
  }
  searchMsg.textContent = "";
  currentQuery = query;
  renderParts();
});

// Clearing the box (the x in the search field) shows all parts again.
searchInput.addEventListener("input", function () {
  if (searchInput.value === "") {
    currentQuery = "";
    searchMsg.textContent = "";
    renderParts();
  }
});

// Category chips
document.querySelectorAll("#part-chips .chip").forEach(function (chip) {
  chip.addEventListener("click", function () {
    document.querySelectorAll("#part-chips .chip").forEach(function (c) { c.classList.remove("active"); });
    chip.classList.add("active");
    currentCategory = chip.dataset.category;
    renderParts();
  });
});

/* ---------- 5. Part details and "Add to Garage" ---------- */

list.addEventListener("click", function (event) {
  const row = event.target.closest("[data-id]");
  if (row) openPart(Number(row.dataset.id));
});

function openPart(id) {
  const p = PARTS.find(function (part) { return part.id === id; });
  const inGarage = myGarage.includes(id);

  document.getElementById("part-details").innerHTML =
    '<div class="part-hero"><span class="icon-box">' + iconSVG(p.category) + "</span></div>" +
    '<p class="eyebrow">' + p.category + "</p>" +
    '<div style="display:flex; justify-content:space-between; align-items:center">' +
      '<h2 style="margin:0">' + p.name + "</h2>" +
      (p.stock ? '<span class="badge green">In stock</span>' : '<span class="badge red">Out of stock</span>') +
    "</div>" +
    '<p class="red" style="font-weight:700">' + egp(p.price) + "</p>" +
    '<p class="muted small">' + foreignPrice(p.price) + "</p>" +
    '<span class="fit-note">&#10003; Fits: ' + p.fits + "</span>" +
    '<p class="muted">' + p.desc + "</p>" +
    '<div class="kv">' +
      "<div><span>Brand</span><span>" + p.brand + "</span></div>" +
      "<div><span>Warranty</span><span>" + p.warranty + "</span></div>" +
      "<div><span>Replace every</span><span>" + p.replace + "</span></div>" +
    "</div>" +
    '<div class="msg" id="garage-msg" style="margin-bottom:10px"></div>' +
    '<button class="btn btn-block" id="add-garage" data-part="' + p.id + '"' + (inGarage ? " disabled" : "") + ">" +
      (inGarage ? "&#10003; Already in your garage" : "Add to Garage") + "</button>";

  modal.classList.remove("hidden");
}

// "Add to Garage" (the button is created inside the pop-up, so listen on the pop-up)
modal.addEventListener("click", function (event) {
  if (event.target === modal || event.target.closest("[data-close]")) {
    modal.classList.add("hidden");
    return;
  }
  const button = event.target.closest("#add-garage");
  if (!button) return;

  const id = Number(button.dataset.part);
  if (!myGarage.includes(id)) {
    myGarage.push(id);
    localStorage.setItem("carwise-parts-garage", JSON.stringify(myGarage));
  }
  button.disabled = true;
  button.innerHTML = "&#10003; Already in your garage";
  const msg = document.getElementById("garage-msg");
  msg.textContent = "Added to your garage.";
  msg.className = "msg success";
  updateGarageCount();
});

function updateGarageCount() {
  document.getElementById("garage-count").textContent = "My garage: " + myGarage.length + " parts";
}

/* ---------- 6. Start ---------- */
updateGarageCount();
renderParts();
