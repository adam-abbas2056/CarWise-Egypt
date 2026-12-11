/* =====================================================================
   CarWise Egypt - Build Gallery
   Author: Daniel Hisham - 19001778

   What this file does (PD1 user stories):
   - Browse published builds (image, vehicle name, short description)
   - Search builds by name and filter them by make
   - Like a build (the heart turns red and the count goes up)
   - Open a build to see its full details and modifications
   - Upload a build: checks the image type and the required fields
   ===================================================================== */

/* ---------- 1. Builds data ---------- */
// "hue" just tints the shared illustration so each card looks different.
const DEFAULT_BUILDS = [
  { id: 1, name: "BMW M4", make: "BMW", owner: "Omar K.", likes: 382, hue: 0,
    desc: "Track-focused M4 with a lowered stance.", mods: ["Coilovers", "Carbon front lip", "Stage 2 tune", "Akrapovic exhaust"] },
  { id: 2, name: "Mercedes C63", make: "Mercedes", owner: "Nour A.", likes: 206, hue: 200,
    desc: "Daily-driven C63 with a deep V8 sound.", mods: ["Downpipes", "Black badges", "20\" wheels"] },
  { id: 3, name: "Audi RS6", make: "Audi", owner: "Karim S.", likes: 195, hue: 120,
    desc: "Family wagon that hides 600 hp.", mods: ["ECU tune", "Ceramic coating", "Window tint"] },
  { id: 4, name: "BMW 320i", make: "BMW", owner: "Youssef M.", likes: 88, hue: 300,
    desc: "Clean M-Sport look on a budget.", mods: ["M-Sport bumpers", "Ambient lighting"] },
  { id: 5, name: "Toyota Supra", make: "Other", owner: "Hana T.", likes: 241, hue: 40,
    desc: "Widebody Supra built for weekend meets.", mods: ["Widebody kit", "Big turbo", "Bucket seats"] },
  { id: 6, name: "Mercedes A45", make: "Mercedes", owner: "Ali R.", likes: 134, hue: 260,
    desc: "Hot hatch with a full Pirelli wrap.", mods: ["Satin wrap", "Cold air intake"] }
];

const STORAGE_KEY = "carwise-gallery";
let saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { builds: DEFAULT_BUILDS, liked: [] };
let currentMake = "All";

function saveGallery() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch (error) {
    // a very big uploaded picture can be too large for localStorage;
    // the build still shows until the page is refreshed
    console.warn("Could not save the gallery:", error);
  }
}

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/* ---------- 2. Page elements ---------- */
const grid = document.getElementById("builds-grid");
const noBuilds = document.getElementById("no-builds");
const searchInput = document.getElementById("gallery-search");
const uploadModal = document.getElementById("upload-modal");
const detailsModal = document.getElementById("details-modal");

/* ---------- 3. Showing the builds ---------- */

// The picture for a build: the uploaded image, or the tinted illustration.
function imageHTML(build) {
  if (build.image) {
    return '<img src="' + build.image + '" alt="' + escapeHTML(build.name) + '">';
  }
  return '<img src="img/scene.svg" alt="' + escapeHTML(build.name) + '" style="filter:hue-rotate(' + build.hue + 'deg)">';
}

function heartSVG() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/></svg>';
}

function renderBuilds() {
  const query = searchInput.value.trim().toLowerCase();

  // keep builds that match both the search text and the chosen make
  const results = saved.builds.filter(function (b) {
    const matchesText = b.name.toLowerCase().includes(query) || b.desc.toLowerCase().includes(query);
    const matchesMake = currentMake === "All" || b.make === currentMake;
    return matchesText && matchesMake;
  });

  grid.innerHTML = "";
  noBuilds.classList.toggle("hidden", results.length > 0); // "No builds found"

  results.forEach(function (b) {
    const liked = saved.liked.includes(b.id);
    const card = document.createElement("article");
    card.className = "card card-hover build-card";
    card.dataset.id = b.id;
    card.innerHTML =
      '<div class="scene">' + imageHTML(b) + "</div>" +
      '<div class="body">' +
        "<h3>" + escapeHTML(b.name) + "</h3>" +
        '<p class="muted small">' + escapeHTML(b.desc) + "</p>" +
        '<div class="foot">' +
          '<button class="like-btn' + (liked ? " liked" : "") + '" data-like="' + b.id + '">' + heartSVG() + b.likes + "</button>" +
          '<span class="muted small">by ' + escapeHTML(b.owner) + "</span>" +
        "</div>" +
      "</div>";
    grid.appendChild(card);
  });
}

// typing in the search box filters straight away
searchInput.addEventListener("input", renderBuilds);

// make chips
document.querySelectorAll("#make-chips .chip").forEach(function (chip) {
  chip.addEventListener("click", function () {
    document.querySelectorAll("#make-chips .chip").forEach(function (c) { c.classList.remove("active"); });
    chip.classList.add("active");
    currentMake = chip.dataset.make;
    renderBuilds();
  });
});

/* ---------- 4. Likes and details ---------- */

grid.addEventListener("click", function (event) {
  const likeButton = event.target.closest("[data-like]");
  if (likeButton) {
    toggleLike(Number(likeButton.dataset.like));
    return; // a like click should not also open the details
  }
  const card = event.target.closest(".build-card");
  if (card) {
    openDetails(Number(card.dataset.id));
  }
});

function toggleLike(id) {
  const build = saved.builds.find(function (b) { return b.id === id; });
  if (saved.liked.includes(id)) {
    saved.liked = saved.liked.filter(function (x) { return x !== id; });
    build.likes--;
  } else {
    saved.liked.push(id);
    build.likes++;
  }
  saveGallery();
  renderBuilds();
}

function openDetails(id) {
  const b = saved.builds.find(function (build) { return build.id === id; });
  const modsHTML = b.mods.length > 0
    ? b.mods.map(function (m) { return '<span class="badge blue">' + escapeHTML(m) + "</span>"; }).join(" ")
    : '<span class="muted">No modifications listed</span>';

  document.getElementById("details-content").innerHTML =
    '<p class="eyebrow">' + escapeHTML(b.make) + "</p>" +
    '<h2 style="margin-bottom:12px">' + escapeHTML(b.name) + "</h2>" +
    '<div class="scene">' + imageHTML(b) + "</div>" +
    '<p style="margin:14px 0">' + escapeHTML(b.desc) + "</p>" +
    '<div class="kv">' +
      "<div><span>Owner</span><span>" + escapeHTML(b.owner) + "</span></div>" +
      "<div><span>Likes</span><span>" + b.likes + "</span></div>" +
    "</div>" +
    '<p class="eyebrow" style="margin-bottom:8px">Modifications</p>' +
    '<div class="services">' + modsHTML + "</div>";
  detailsModal.classList.remove("hidden");
}

/* ---------- 5. Upload a build ---------- */

const uploadForm = document.getElementById("upload-form");
const uploadMsg = document.getElementById("upload-msg");
const imageInput = document.getElementById("u-image");
const preview = document.getElementById("u-preview");
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
let uploadedImage = ""; // the picture as a data URL

document.getElementById("open-upload").addEventListener("click", function () {
  uploadModal.classList.remove("hidden");
});

// When a file is chosen: check its type, then show a preview.
imageInput.addEventListener("change", function () {
  const file = imageInput.files[0];
  uploadedImage = "";
  preview.classList.add("hidden");
  if (!file) return;

  if (!ALLOWED_TYPES.includes(file.type)) {
    showError("Unsupported image format. Please choose a JPG, PNG or WEBP file.");
    return;
  }

  // FileReader turns the picture into text we can use as an <img> src
  const reader = new FileReader();
  reader.onload = function () {
    uploadedImage = reader.result;
    preview.src = uploadedImage;
    preview.classList.remove("hidden");
    uploadMsg.textContent = "";
  };
  reader.readAsDataURL(file);
});

function showError(text) {
  uploadMsg.textContent = text;
  uploadMsg.className = "msg error";
}

// Acceptance criteria: missing details or a bad image -> error, not published.
uploadForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = document.getElementById("u-name").value.trim();
  const desc = document.getElementById("u-desc").value.trim();
  const mods = document.getElementById("u-mods").value
    .split(",")
    .map(function (m) { return m.trim(); })
    .filter(function (m) { return m !== ""; });

  const file = imageInput.files[0];
  if (!file) {
    showError("Please choose a picture of your car.");
    return;
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    showError("Unsupported image format. Please choose a JPG, PNG or WEBP file.");
    return;
  }
  if (name === "" || desc === "") {
    showError("Please enter the vehicle name and a build description.");
    return;
  }

  saved.builds.unshift({
    id: Date.now(),
    name: name,
    make: document.getElementById("u-make").value,
    owner: "You",
    likes: 0,
    hue: 0,
    desc: desc,
    mods: mods,
    image: uploadedImage
  });
  saveGallery();

  uploadForm.reset();
  preview.classList.add("hidden");
  uploadMsg.textContent = "";
  uploadModal.classList.add("hidden");

  // show the new build at the top of the gallery
  searchInput.value = "";
  document.querySelector('#make-chips [data-make="All"]').click();
});

/* ---------- 6. Closing the pop-ups ---------- */
document.querySelectorAll(".modal").forEach(function (modal) {
  modal.addEventListener("click", function (event) {
    // close on the x button or on the dark background
    if (event.target === modal || event.target.closest("[data-close]")) {
      modal.classList.add("hidden");
    }
  });
});

/* ---------- 7. Start ---------- */
renderBuilds();
