/* =====================================================================
   CarWise Egypt - Modification Planner
   Author: Yousef Hisham - 16005022

   What this file does (PD1 user stories):
   - Select a vehicle by make, model and year (makes/models from a live API)
   - Browse modification categories and add mods to a personal build plan
   - Show each mod's estimated cost and the total planned budget
   - Show an error for a missing vehicle field or an empty plan

   Live API: NHTSA vPIC (free, no key) - https://vpic.nhtsa.dot.gov/api/
   ===================================================================== */

/* ---------- 1. Modification data (estimated prices in EGP) ---------- */
const MODS = [
  { id: 1, category: "Exterior", name: "Carbon front lip", price: 8500, desc: "Sharper front end and a little extra downforce." },
  { id: 2, category: "Exterior", name: "Side skirts", price: 12000, desc: "Lower, wider look along the sides of the car." },
  { id: 3, category: "Exterior", name: "Rear spoiler", price: 9500, desc: "Gloss black boot spoiler." },
  { id: 4, category: "Exterior", name: "19\" alloy wheels", price: 45000, desc: "Lightweight set of four wheels." },
  { id: 5, category: "Exterior", name: "Window tint", price: 3500, desc: "Legal-level tint to keep the cabin cool." },
  { id: 6, category: "Exterior", name: "Ceramic coating", price: 15000, desc: "Long-lasting paint protection and shine." },
  { id: 7, category: "Interior", name: "Sport steering wheel", price: 14000, desc: "Alcantara wheel with a flat bottom." },
  { id: 8, category: "Interior", name: "Bucket seats (pair)", price: 60000, desc: "Hold you in place in fast corners." },
  { id: 9, category: "Interior", name: "Ambient lighting", price: 6000, desc: "Multi-colour LED strips for the cabin." },
  { id: 10, category: "Interior", name: "Carbon interior trim", price: 11000, desc: "Replaces the stock dashboard trim." },
  { id: 11, category: "Interior", name: "Weighted shift knob", price: 1800, desc: "Smoother, shorter-feeling gear changes." },
  { id: 12, category: "Performance", name: "Cold air intake", price: 18000, desc: "Better airflow and a sportier sound." },
  { id: 13, category: "Performance", name: "Stage 1 ECU tune", price: 25000, desc: "More power with no hardware changes." },
  { id: 14, category: "Performance", name: "Sport exhaust", price: 55000, desc: "Cat-back system with a deeper tone." },
  { id: 15, category: "Performance", name: "Coilovers", price: 70000, desc: "Adjustable height and stiffer handling." },
  { id: 16, category: "Performance", name: "Big brake kit", price: 85000, desc: "Six-piston calipers for shorter stops." }
];

/* ---------- 2. Saved state ---------- */
const STORAGE_KEY = "carwise-planner";
let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  car: { make: "BMW", model: "320i", year: "2016" },
  plan: [] // ids of the mods in the build plan
};
let currentCategory = "Exterior";

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// 45000 -> "45,000 EGP"
function egp(amount) {
  return amount.toLocaleString() + " EGP";
}

function showMessage(element, text, type) {
  element.textContent = text;
  element.className = "msg " + type;
}

/* ---------- 3. Page elements ---------- */
const carForm = document.getElementById("car-form");
const carFormCard = document.getElementById("car-form-card");
const carMsg = document.getElementById("car-msg");
const makeSelect = document.getElementById("p-make");
const yearSelect = document.getElementById("p-year");
const modelSelect = document.getElementById("p-model");
const apiNote = document.getElementById("planner-api");
const modsGrid = document.getElementById("mods-grid");
const planList = document.getElementById("plan-list");
const planMsg = document.getElementById("plan-msg");

/* ---------- 4. Vehicle selection ---------- */

function renderCar() {
  document.getElementById("car-name").textContent = state.car.make + " " + state.car.model;
  document.getElementById("car-year").textContent = state.car.year;
}

// "Change car" opens / closes the selection form
document.getElementById("change-car").addEventListener("click", function () {
  carFormCard.classList.toggle("hidden");
});

// Years from next year down to 1990
const thisYear = new Date().getFullYear();
yearSelect.innerHTML = '<option value="">Choose year</option>';
for (let y = thisYear + 1; y >= 1990; y--) {
  yearSelect.innerHTML += '<option value="' + y + '">' + y + "</option>";
}

// LIVE API 1: all car makes.
// JSON: { Count: 195, Results: [ { MakeId: 452, MakeName: "BMW" }, ... ] }
fetch("https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/car?format=json")
  .then(function (response) { return response.json(); })
  .then(function (json) {
    // sort A-Z so the list is easy to scan
    const names = json.Results.map(function (item) { return item.MakeName; }).sort();
    makeSelect.innerHTML = '<option value="">Choose make</option>';
    names.forEach(function (name) {
      makeSelect.innerHTML += '<option value="' + name + '">' + name + "</option>";
    });
    apiNote.textContent = "Live: " + json.Count + " makes loaded from the NHTSA vPIC API.";
  })
  .catch(function () {
    makeSelect.innerHTML = '<option value="">API unavailable</option>';
    apiNote.textContent = "Couldn't reach the NHTSA API. Please try again later.";
  });

// LIVE API 2: models for the chosen make and year.
// JSON: { Count: 51, Results: [ { Make_Name: "BMW", Model_Name: "320i" }, ... ] }
function loadModels() {
  const make = makeSelect.value;
  const year = yearSelect.value;
  if (make === "" || year === "") return;

  modelSelect.innerHTML = '<option value="">Loading models...</option>';
  fetch("https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/" +
        encodeURIComponent(make) + "/modelyear/" + year + "?format=json")
    .then(function (response) { return response.json(); })
    .then(function (json) {
      modelSelect.innerHTML = '<option value="">Choose model</option>';
      json.Results.forEach(function (item) {
        modelSelect.innerHTML += '<option value="' + item.Model_Name + '">' + item.Model_Name + "</option>";
      });
      apiNote.textContent = "Live: " + json.Count + " " + make + " models for " + year + " from the NHTSA vPIC API.";
    })
    .catch(function () {
      modelSelect.innerHTML = '<option value="">Couldn\'t load models</option>';
    });
}

makeSelect.addEventListener("change", loadModels);
yearSelect.addEventListener("change", loadModels);

// Acceptance criteria: a missing field shows an error and is not saved.
carForm.addEventListener("submit", function (event) {
  event.preventDefault();

  if (makeSelect.value === "" || yearSelect.value === "" || modelSelect.value === "") {
    showMessage(carMsg, "Please choose a make, a year and a model.", "error");
    return;
  }

  state.car = { make: makeSelect.value, model: modelSelect.value, year: yearSelect.value };
  saveState();
  renderCar();
  carMsg.textContent = "";
  carFormCard.classList.add("hidden");
  renderMods(); // the mod cards say which car they are for
});

/* ---------- 5. Categories and modification cards ---------- */

document.querySelectorAll(".mod-category").forEach(function (button) {
  button.addEventListener("click", function () {
    currentCategory = button.dataset.category;
    renderMods();
    document.getElementById("mods-title").scrollIntoView({ behavior: "smooth" });
  });
});

function renderMods() {
  // highlight the chosen category
  document.querySelectorAll(".mod-category").forEach(function (button) {
    button.classList.toggle("active", button.dataset.category === currentCategory);
  });

  document.getElementById("mods-title").textContent =
    currentCategory + " mods for your " + state.car.make + " " + state.car.model;

  modsGrid.innerHTML = "";
  MODS.filter(function (m) { return m.category === currentCategory; }).forEach(function (mod) {
    const inPlan = state.plan.includes(mod.id);
    const card = document.createElement("div");
    card.className = "card mod-card" + (inPlan ? " added" : "");
    card.innerHTML =
      '<p class="eyebrow">' + mod.category + "</p>" +
      "<h3>" + mod.name + "</h3>" +
      '<p class="muted small">' + mod.desc + "</p>" +
      '<p class="price">' + egp(mod.price) + "</p>" +
      '<button class="btn ' + (inPlan ? "btn-ghost" : "") + '" data-id="' + mod.id + '">' +
        (inPlan ? "&#10003; In your plan" : "+ Add to plan") + "</button>";
    modsGrid.appendChild(card);
  });
}

// Clicking a card's button adds the mod, or removes it if it's already in.
modsGrid.addEventListener("click", function (event) {
  const button = event.target.closest("[data-id]");
  if (!button) return;
  togglePlan(Number(button.dataset.id));
});

function togglePlan(id) {
  if (state.plan.includes(id)) {
    state.plan = state.plan.filter(function (x) { return x !== id; });
  } else {
    state.plan.push(id);
  }
  saveState();
  planMsg.textContent = "";
  renderMods();
  renderPlan();
}

/* ---------- 6. Build plan and total ---------- */

function planTotal() {
  let total = 0;
  state.plan.forEach(function (id) {
    total += MODS.find(function (m) { return m.id === id; }).price;
  });
  return total;
}

function renderPlan() {
  planList.innerHTML = "";

  if (state.plan.length === 0) {
    planList.innerHTML = '<p class="empty">Your plan is empty. Add a modification to start.</p>';
  }

  state.plan.forEach(function (id) {
    const mod = MODS.find(function (m) { return m.id === id; });
    const item = document.createElement("div");
    item.className = "plan-item";
    item.innerHTML =
      "<div><p>" + mod.name + '</p><p class="muted small">' + mod.category + "</p></div>" +
      '<div style="display:flex; align-items:center; gap:8px">' +
        "<span>" + egp(mod.price) + "</span>" +
        '<button class="remove-x" data-remove="' + mod.id + '" title="Remove">&times;</button>' +
      "</div>";
    planList.appendChild(item);
  });

  document.getElementById("plan-total").textContent = egp(planTotal());
  document.getElementById("total-box").classList.toggle("hidden", state.plan.length === 0);
}

planList.addEventListener("click", function (event) {
  const button = event.target.closest("[data-remove]");
  if (button) togglePlan(Number(button.dataset.remove));
});

// "View Total Cost": a summary of the budget per category.
document.getElementById("view-total").addEventListener("click", function () {
  if (state.plan.length === 0) {
    showMessage(planMsg, "Add at least one modification to see a total cost.", "error");
    return;
  }
  const perCategory = {};
  state.plan.forEach(function (id) {
    const mod = MODS.find(function (m) { return m.id === id; });
    perCategory[mod.category] = (perCategory[mod.category] || 0) + mod.price;
  });
  const parts = Object.keys(perCategory).map(function (c) { return c + ": " + egp(perCategory[c]); });
  showMessage(planMsg, state.plan.length + " mods, " + parts.join(", ") + ". Total: " + egp(planTotal()) + ".", "success");
});

// Acceptance criteria: saving an empty plan shows an explanation.
document.getElementById("save-plan").addEventListener("click", function () {
  if (state.plan.length === 0) {
    showMessage(planMsg, "At least one modification is required before you can save the plan.", "error");
    return;
  }
  saveState();
  showMessage(planMsg, "Build plan saved for your " + state.car.make + " " + state.car.model + ".", "success");
});

/* ---------- 7. Start ---------- */
renderCar();
renderMods();
renderPlan();
