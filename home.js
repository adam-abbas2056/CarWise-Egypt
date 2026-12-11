/* =====================================================================
   CarWise Egypt - Home page script
   Author: Adam Hisham - 19002056 (Team Leader)
   Job: if the user has added a car in the Maintenance Tracker, show it
   in the "Your Vehicle" card instead of the default BMW 340i.
   ===================================================================== */

// The Maintenance Tracker saves its data under this localStorage key.
const saved = JSON.parse(localStorage.getItem("carwise-maintenance"));

if (saved && saved.vehicles && saved.vehicles.length > 0) {
  // use the car selected in the tracker, or the first one
  let car = saved.vehicles.find(function (v) { return v.id === saved.selectedId; });
  if (!car) {
    car = saved.vehicles[0];
  }

  // latest mileage = the highest mileage among this car's records
  let latestKm = 0;
  saved.records.forEach(function (r) {
    if (r.vehicleId === car.id && r.mileage > latestKm) {
      latestKm = r.mileage;
    }
  });

  document.getElementById("home-car-name").textContent = car.make + " " + car.model;
  document.getElementById("home-car-sub").textContent = car.year;
  document.getElementById("home-car-km").textContent =
    latestKm > 0 ? latestKm.toLocaleString() + " Km" : "No mileage recorded yet";
  document.getElementById("home-car-note").textContent = "Open the Maintenance Tracker";
}
