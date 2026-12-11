/* =====================================================================
   CarWise Egypt - Maintenance Tracker
   Author: Adam Hisham - 19002056 (Team Leader)

   What this file does (PD1 user stories):
   - Add a vehicle profile (make + model come from the live NHTSA API)
   - Add a maintenance record (activity, date, mileage) with validation
   - Set a reminder by date or target mileage, with validation
   - Show upcoming tasks, mark overdue ones in red, update the counters
   - Save everything in localStorage so it survives a page refresh

   Live API: NHTSA vPIC (free, no key) - https://vpic.nhtsa.dot.gov/api/
   ===================================================================== */

/* ---------- 1. Saved data ---------- */

const STORAGE_KEY = "carwise-maintenance";

// Load saved data, or start with a demo car so the page is not empty.
let data = JSON.parse(localStorage.getItem(STORAGE_KEY));
if (!data) {
  data = createDemoData();
}

// Write the whole data object back to localStorage.
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// A unique id for each new vehicle / record / reminder.
function newId() {
  return Date.now().toString() + Math.floor(Math.random() * 1000);
}

/* ---------- 2. Date helpers ---------- */

// Adds a leading zero: 7 -> "07"
function pad(n) {
  return n < 10 ? "0" + n : "" + n;
}

// Today as "YYYY-MM-DD", the same format a date input gives us.
// These strings can be compared with < and > directly.
function dateFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

const TODAY = dateFromToday(0);

// "2026-12-10" -> "10/12/2026" (the DD/MM/YYYY format from our wireframe)
function formatDate(iso) {
  const parts = iso.split("-");
  return parts[2] + "/" + parts[1] + "/" + parts[0];
}

/* ---------- 3. Validation helpers (acceptance criteria) ---------- */

// A date is valid if the input is filled and the year is sensible.
function isValidDate(value) {
  if (value === "") {
    return false;
  }
  const year = Number(value.split("-")[0]);
  return !isNaN(new Date(value).getTime()) && year >= 1980 && year <= 2100;
}

// Mileage must be a whole number that is 0 or more.
function isValidMileage(value) {
  const km = Number(value);
  return value !== "" && Number.isInteger(km) && km >= 0;
}

// Show an error (red) or success (green) message under a form.
function showMessage(element, text, type) {
  element.textContent = text;
  element.className = "msg " + type;
}

// Stop user text from being read as HTML when we put it on the page.
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/* ---------- 4. Page elements ---------- */

const vehicleSelect = document.getElementById("vehicle-select");
const vehicleFormCard = document.getElementById("vehicle-form-card");
const vehicleForm = document.getElementById("vehicle-form");
const vehicleMsg = document.getElementById("vehicle-msg");
const yearSelect = document.getElementById("v-year");
const makeInput = document.getElementById("v-make");
const modelInput = document.getElementById("v-model");
const makeList = document.getElementById("make-list");
const modelList = document.getElementById("model-list");
const apiStatus = document.getElementById("api-status");

const recordForm = document.getElementById("record-form");
const recordMsg = document.getElementById("record-msg");
const reminderForm = document.getElementById("reminder-form");
const reminderMsg = document.getElementById("reminder-msg");

const upcomingList = document.getElementById("upcoming-list");
const historyBody = document.getElementById("history-body");
const historyEmpty = document.getElementById("history-empty");

/* ---------- 5. Vehicles ---------- */

// Fill the "My vehicle" dropdown from the saved vehicles.
function renderVehicleSelect() {
  vehicleSelect.innerHTML = "";

  if (data.vehicles.length === 0) {
    vehicleSelect.innerHTML = '<option value="">No vehicles yet, add one</option>';
    return;
  }

  data.vehicles.forEach(function (v) {
    const option = document.createElement("option");
    option.value = v.id;
    option.textContent = v.make + " " + v.model + " (" + v.year + ")";
    if (v.id === data.selectedId) {
      option.selected = true;
    }
    vehicleSelect.appendChild(option);
  });
}

// Choosing another car redraws the counters, list and history for it.
vehicleSelect.addEventListener("change", function () {
  data.selectedId = vehicleSelect.value;
  saveData();
  renderAll();
});

// "+ Add vehicle" shows the form; "Cancel" hides it.
document.getElementById("show-vehicle-form").addEventListener("click", function () {
  vehicleFormCard.classList.remove("hidden");
  makeInput.focus();
});

document.getElementById("cancel-vehicle").addEventListener("click", function () {
  vehicleFormCard.classList.add("hidden");
  vehicleForm.reset();
  vehicleMsg.textContent = "";
});

// Year dropdown: this year + 1 down to 1990.
const thisYear = new Date().getFullYear();
yearSelect.innerHTML = '<option value="">Choose year</option>';
for (let y = thisYear + 1; y >= 1990; y--) {
  yearSelect.innerHTML += '<option value="' + y + '">' + y + "</option>";
}

// Save a new vehicle after checking all three fields.
vehicleForm.addEventListener("submit", function (event) {
  event.preventDefault(); // stop the browser from reloading the page

  const make = makeInput.value.trim();
  const model = modelInput.value.trim();
  const year = yearSelect.value;

  if (year === "" || make === "" || model === "") {
    showMessage(vehicleMsg, "Please choose a year and enter the make and model.", "error");
    return;
  }

  const vehicle = { id: newId(), make: make, model: model, year: year };
  data.vehicles.push(vehicle);
  data.selectedId = vehicle.id; // switch to the new car straight away
  saveData();

  vehicleForm.reset();
  vehicleFormCard.classList.add("hidden");
  renderAll();
});

/* ---------- 6. Live API: NHTSA vPIC ---------- */

// 6a. All car makes -> suggestions in the Make field.
// JSON returned: { Count: 500+, Results: [ { MakeId: 452, MakeName: "BMW", ... }, ... ] }
function loadMakes() {
  fetch("https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/car?format=json")
    .then(function (response) {
      return response.json();
    })
    .then(function (json) {
      makeList.innerHTML = "";
      json.Results.forEach(function (item) {
        const option = document.createElement("option");
        option.value = item.MakeName;
        makeList.appendChild(option);
      });
      apiStatus.textContent = "Live: " + json.Count + " car makes loaded from the NHTSA vPIC API.";
    })
    .catch(function () {
      // If the API is down, the user can still type the make by hand.
      apiStatus.textContent = "Couldn't reach the NHTSA API, so type the make and model yourself.";
    });
}

// 6b. Models for the chosen make and year -> suggestions in the Model field.
// JSON returned: { Count: 40, Results: [ { Make_Name: "BMW", Model_Name: "340i", ... }, ... ] }
function loadModels() {
  const make = makeInput.value.trim();
  const year = yearSelect.value;
  if (make === "" || year === "") {
    return; // we need both before asking the API
  }

  apiStatus.textContent = "Loading " + make + " models for " + year + "...";
  const url = "https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/" +
    encodeURIComponent(make) + "/modelyear/" + year + "?format=json";

  fetch(url)
    .then(function (response) {
      return response.json();
    })
    .then(function (json) {
      modelList.innerHTML = "";
      json.Results.forEach(function (item) {
        const option = document.createElement("option");
        option.value = item.Model_Name;
        modelList.appendChild(option);
      });
      if (json.Count === 0) {
        apiStatus.textContent = "No models found for " + make + " " + year + ", so type the model yourself.";
      } else {
        apiStatus.textContent = "Live: " + json.Count + " " + make + " models for " + year + " from the NHTSA vPIC API.";
      }
    })
    .catch(function () {
      apiStatus.textContent = "Couldn't load models, so type the model yourself.";
    });
}

// Ask for models whenever the make or the year changes.
makeInput.addEventListener("change", loadModels);
yearSelect.addEventListener("change", loadModels);

/* ---------- 7. Records and reminders for the selected car ---------- */

function currentRecords() {
  return data.records.filter(function (r) { return r.vehicleId === data.selectedId; });
}

function currentReminders() {
  return data.reminders.filter(function (r) { return r.vehicleId === data.selectedId; });
}

// Latest known mileage = the highest mileage in this car's records.
function latestMileage() {
  let max = 0;
  currentRecords().forEach(function (r) {
    if (r.mileage > max) {
      max = r.mileage;
    }
  });
  return max;
}

// A reminder is overdue if its date has passed,
// or the car has already reached its target mileage.
function isOverdue(reminder) {
  const datePassed = reminder.date !== "" && reminder.date < TODAY;
  const mileageReached = reminder.targetMileage !== null && latestMileage() >= reminder.targetMileage;
  return datePassed || mileageReached;
}

/* ---------- 8. Add record form ---------- */

recordForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const activity = document.getElementById("r-activity").value.trim();
  const date = document.getElementById("r-date").value;
  const mileage = document.getElementById("r-mileage").value;

  // Acceptance criteria: empty field, invalid date or negative mileage -> error, nothing saved.
  if (!data.selectedId) {
    showMessage(recordMsg, "Add a vehicle first.", "error");
    return;
  }
  if (activity === "" || date === "" || mileage === "") {
    showMessage(recordMsg, "Please fill in the activity, the service date and the mileage.", "error");
    return;
  }
  if (!isValidDate(date)) {
    showMessage(recordMsg, "Please enter a valid service date.", "error");
    return;
  }
  if (date > TODAY) {
    showMessage(recordMsg, "A service record can't be in the future. Use a reminder instead.", "error");
    return;
  }
  if (!isValidMileage(mileage)) {
    showMessage(recordMsg, "Mileage must be a whole number and can't be negative.", "error");
    return;
  }

  data.records.push({
    id: newId(),
    vehicleId: data.selectedId,
    activity: activity,
    date: date,
    mileage: Number(mileage)
  });
  saveData();

  recordForm.reset();
  showMessage(recordMsg, "Record saved to the maintenance history.", "success");
  renderAll();
});

/* ---------- 9. Set reminder form ---------- */

reminderForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const activity = document.getElementById("m-activity").value.trim();
  const date = document.getElementById("m-date").value;
  const mileage = document.getElementById("m-mileage").value;

  if (!data.selectedId) {
    showMessage(reminderMsg, "Add a vehicle first.", "error");
    return;
  }
  if (activity === "") {
    showMessage(reminderMsg, "Please choose a maintenance activity.", "error");
    return;
  }
  if (date === "" && mileage === "") {
    showMessage(reminderMsg, "Please enter a reminder date or a target mileage.", "error");
    return;
  }
  if (date !== "" && !isValidDate(date)) {
    showMessage(reminderMsg, "Please enter a valid reminder date.", "error");
    return;
  }
  if (date !== "" && date < TODAY) {
    showMessage(reminderMsg, "The reminder date has already passed. Choose today or a later date.", "error");
    return;
  }
  if (mileage !== "" && !isValidMileage(mileage)) {
    showMessage(reminderMsg, "Target mileage must be a whole number and can't be negative.", "error");
    return;
  }

  data.reminders.push({
    id: newId(),
    vehicleId: data.selectedId,
    activity: activity,
    date: date,
    targetMileage: mileage === "" ? null : Number(mileage)
  });
  saveData();

  reminderForm.reset();
  showMessage(reminderMsg, "Reminder added to upcoming maintenance.", "success");
  renderAll();
});

/* ---------- 10. Tabs: switch between the two forms ---------- */

document.querySelectorAll(".tab").forEach(function (tab) {
  tab.addEventListener("click", function () {
    document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
    tab.classList.add("active");

    recordForm.classList.toggle("hidden", tab.dataset.tab !== "record-form");
    reminderForm.classList.toggle("hidden", tab.dataset.tab !== "reminder-form");
  });
});

/* ---------- 11. Drawing the page ---------- */

// Category label and icon for each activity (like "FILTERS" in the Figma).
function categoryOf(activity) {
  const a = activity.toLowerCase();
  if (a.includes("filter")) return "Filters";
  if (a.includes("brake")) return "Brakes";
  if (a.includes("battery")) return "Electrical";
  if (a.includes("tire") || a.includes("tyre")) return "Tires";
  return "Engine";
}

const ICONS = {
  Filters: '<path d="M4 7h10M4 12h16M10 17h10"/>',
  Brakes: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  Electrical: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 4v3M17 4v3M7 13h3M14 13h3M15.5 11.5v3"/>',
  Tires: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
  Engine: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>'
};

function iconSVG(category) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    ICONS[category] + "</svg>";
}

// Upcoming maintenance list (overdue first, then by date).
function renderUpcoming() {
  const reminders = currentReminders();
  upcomingList.innerHTML = "";

  if (reminders.length === 0) {
    upcomingList.innerHTML = '<p class="empty">No upcoming maintenance. Set a reminder to see it here.</p>';
    return;
  }

  reminders.sort(function (a, b) {
    if (isOverdue(a) !== isOverdue(b)) {
      return isOverdue(a) ? -1 : 1;
    }
    return (a.date || "9999") < (b.date || "9999") ? -1 : 1;
  });

  reminders.forEach(function (r) {
    const overdue = isOverdue(r);
    const category = categoryOf(r.activity);

    // build the "Due ..." text from whatever the reminder has
    let due = [];
    if (r.date !== "") due.push("Due " + formatDate(r.date));
    if (r.targetMileage !== null) due.push("at " + r.targetMileage.toLocaleString() + " km");

    const row = document.createElement("div");
    row.className = "row-item task-row" + (overdue ? " overdue" : "");
    row.innerHTML =
      '<span class="icon-box">' + iconSVG(category) + "</span>" +
      '<div class="grow">' +
        '<p class="eyebrow">' + category + (overdue ? ' <span class="badge red">Overdue</span>' : "") + "</p>" +
        "<h3>" + escapeHTML(r.activity) + "</h3>" +
        '<p class="task-due">' + due.join(" &middot; ") + "</p>" +
      "</div>" +
      '<button class="btn btn-ghost" data-done="' + r.id + '" title="Mark as done">&#10003; Done</button>';
    upcomingList.appendChild(row);
  });
}

// "Done" removes the reminder and opens the Add record form with its name.
upcomingList.addEventListener("click", function (event) {
  const button = event.target.closest("[data-done]");
  if (!button) return;

  const reminder = data.reminders.find(function (r) { return r.id === button.dataset.done; });
  data.reminders = data.reminders.filter(function (r) { return r.id !== button.dataset.done; });
  saveData();

  document.querySelector('[data-tab="record-form"]').click();
  document.getElementById("r-activity").value = reminder.activity;
  document.getElementById("r-date").value = TODAY;
  showMessage(recordMsg, "Reminder done. Add the mileage to save it as a record.", "success");
  renderAll();
});

// Maintenance history table, newest first.
function renderHistory() {
  const records = currentRecords();
  records.sort(function (a, b) { return a.date < b.date ? 1 : -1; });

  historyBody.innerHTML = "";
  historyEmpty.classList.toggle("hidden", records.length > 0);

  records.forEach(function (r) {
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + formatDate(r.date) + "</td>" +
      "<td>" + escapeHTML(r.activity) + "</td>" +
      "<td>" + r.mileage.toLocaleString() + " km</td>" +
      '<td><button class="remove-x" data-delete="' + r.id + '" title="Delete record">&times;</button></td>';
    historyBody.appendChild(tr);
  });
}

// Delete a record with the x button.
historyBody.addEventListener("click", function (event) {
  const button = event.target.closest("[data-delete]");
  if (!button) return;

  data.records = data.records.filter(function (r) { return r.id !== button.dataset.delete; });
  saveData();
  renderAll();
});

// The three counters at the top.
function renderCounters() {
  const reminders = currentReminders();
  const overdue = reminders.filter(isOverdue).length;

  document.getElementById("count-records").textContent = currentRecords().length;
  document.getElementById("count-upcoming").textContent = reminders.length - overdue;
  document.getElementById("count-overdue").textContent = overdue;
}

// Redraw everything after any change.
function renderAll() {
  renderVehicleSelect();
  renderCounters();
  renderUpcoming();
  renderHistory();
}

/* ---------- 12. Demo data for the first visit ---------- */

function createDemoData() {
  return {
    selectedId: "demo-car",
    vehicles: [{ id: "demo-car", make: "BMW", model: "340i", year: "2016" }],
    records: [
      { id: "r1", vehicleId: "demo-car", activity: "Oil change", date: dateFromToday(-120), mileage: 38500 },
      { id: "r2", vehicleId: "demo-car", activity: "Brake pads", date: dateFromToday(-60), mileage: 42000 },
      { id: "r3", vehicleId: "demo-car", activity: "Tire rotation", date: dateFromToday(-14), mileage: 45000 }
    ],
    reminders: [
      { id: "m1", vehicleId: "demo-car", activity: "Air filter", date: dateFromToday(21), targetMileage: 48000 },
      { id: "m2", vehicleId: "demo-car", activity: "Car battery", date: dateFromToday(60), targetMileage: null },
      { id: "m3", vehicleId: "demo-car", activity: "Oil change", date: "", targetMileage: 45000 }
    ]
  };
}

/* ---------- 13. Start ---------- */
saveData();
renderAll();
loadMakes();
