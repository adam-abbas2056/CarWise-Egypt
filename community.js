/* =====================================================================
   CarWise Egypt - Car Community & Meets
   Author: Jonathan Morad - 19002195

   What this file does (PD1 user stories):
   - Browse community posts, like them, read and add comments, write a post
   - Browse upcoming car meets (name, date, location) and open their details
   - Register interest ("Join meet") with a confirmation message,
     and block a second registration for the same meet
   - "No upcoming events" when there are none

   Live API: Open-Meteo (free, no key) - https://open-meteo.com
   Shows the weather forecast for the day and place of each meet.
   ===================================================================== */

/* ---------- 1. Helpers ---------- */

function pad(n) {
  return n < 10 ? "0" + n : "" + n;
}

// A date "days" from today as "YYYY-MM-DD"
function dateFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

// How many days until the next given weekday (0 = Sunday ... 5 = Friday)
function daysUntil(weekday) {
  const diff = (weekday - new Date().getDay() + 7) % 7;
  return diff === 0 ? 7 : diff;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// "2026-12-11" -> { month: "Dec", day: 11, weekday: "Friday" }
function dateParts(iso) {
  const d = new Date(iso + "T12:00:00");
  return { month: MONTHS[d.getMonth()], day: d.getDate(), weekday: DAYS[d.getDay()] };
}

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showMessage(element, text, type) {
  element.textContent = text;
  element.className = "msg " + type;
}

/* ---------- 2. Data ---------- */

const DEFAULT_POSTS = [
  { id: 1, user: "Youssef M.", time: "2h ago", text: "My BMW at the meet!", image: true, likes: 42,
    comments: ["Clean build!", "What wheels are those?", "See you Friday", "Looks mean", "That color though", "Need a ride in it"] },
  { id: 2, user: "Nour A.", time: "5h ago", text: "Anyone know a good detailing place in New Cairo? Looking for ceramic coating.", image: false, likes: 12,
    comments: ["Try the Garage Finder, there's one in Fifth Settlement"] },
  { id: 3, user: "Karim S.", time: "1d ago", text: "Just finished my Stage 1 tune, the car feels like a different machine.", image: true, likes: 87,
    comments: [] }
];

// Meet dates are worked out from today so they are always upcoming.
const MEETS = [
  { id: 1, name: "Friday Night Meet", date: dateFromToday(daysUntil(5)), time: "8:00 PM", location: "New Cairo",
    lat: 30.03, lon: 31.47, going: 38, hue: 0,
    about: "Meet local enthusiasts and enjoy a relaxed Friday night drive together." },
  { id: 2, name: "Coffee & Cars", date: dateFromToday(daysUntil(6)), time: "10:00 AM", location: "Sheikh Zayed",
    lat: 30.04, lon: 30.98, going: 24, hue: 200,
    about: "A morning coffee meet. Bring your car, grab a coffee and talk builds." },
  { id: 3, name: "Sunset Cruise to Ain Sokhna", date: dateFromToday(daysUntil(5) + 7), time: "3:00 PM", location: "Ain Sokhna",
    lat: 29.6, lon: 32.32, going: 51, hue: 300,
    about: "Group cruise down the Galala road, ending with sunset by the sea." }
];

const STORAGE_KEY = "carwise-community";
let saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { posts: DEFAULT_POSTS, likedPosts: [], joined: [] };

function saveCommunity() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
}

/* ---------- 3. Tabs: Posts / Meets ---------- */

document.querySelectorAll(".tab").forEach(function (tab) {
  tab.addEventListener("click", function () {
    document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
    tab.classList.add("active");
    document.getElementById("posts-view").classList.toggle("hidden", tab.dataset.view !== "posts-view");
    document.getElementById("meets-view").classList.toggle("hidden", tab.dataset.view !== "meets-view");
  });
});

/* ---------- 4. Posts ---------- */

const postsList = document.getElementById("posts-list");
const postForm = document.getElementById("post-form");
const postMsg = document.getElementById("post-msg");

const HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/></svg>';
const BUBBLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>';
const USER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="18" height="18"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>';

function renderPosts() {
  postsList.innerHTML = "";

  saved.posts.forEach(function (p) {
    const liked = saved.likedPosts.includes(p.id);
    const commentsHTML = p.comments.map(function (c) {
      return "<p>&bull; " + escapeHTML(c) + "</p>";
    }).join("");

    const card = document.createElement("article");
    card.className = "card post";
    card.innerHTML =
      '<div class="post-head"><span class="avatar">' + USER + "</span>" +
        "<div><strong>" + escapeHTML(p.user) + '</strong><p class="muted small">' + p.time + "</p></div></div>" +
      "<p>" + escapeHTML(p.text) + "</p>" +
      (p.image ? '<div class="scene"><img src="img/scene.svg" alt="Post picture"></div>' : "") +
      '<div class="post-actions">' +
        '<button class="like-btn' + (liked ? " liked" : "") + '" data-like="' + p.id + '">' + HEART + p.likes + "</button>" +
        '<button class="comment-btn" data-comments="' + p.id + '">' + BUBBLE + p.comments.length + "</button>" +
      "</div>" +
      '<div class="comments hidden" id="comments-' + p.id + '">' +
        (commentsHTML || '<p class="muted">No comments yet.</p>') +
        '<form class="search" data-comment-form="' + p.id + '" style="margin-top:6px">' +
          '<input placeholder="Write a comment..."><button class="btn" style="padding:6px 14px">Send</button>' +
        "</form>" +
      "</div>" +
      '<a href="#" class="muted small" data-comments="' + p.id + '">View all comments</a>';
    postsList.appendChild(card);
  });
}

// One click listener for all posts: likes and showing comments.
postsList.addEventListener("click", function (event) {
  const likeBtn = event.target.closest("[data-like]");
  if (likeBtn) {
    const id = Number(likeBtn.dataset.like);
    const post = saved.posts.find(function (p) { return p.id === id; });
    if (saved.likedPosts.includes(id)) {
      saved.likedPosts = saved.likedPosts.filter(function (x) { return x !== id; });
      post.likes--;
    } else {
      saved.likedPosts.push(id);
      post.likes++;
    }
    saveCommunity();
    renderPosts();
    return;
  }

  const commentsBtn = event.target.closest("[data-comments]");
  if (commentsBtn) {
    event.preventDefault(); // the "View all comments" link should not jump
    document.getElementById("comments-" + commentsBtn.dataset.comments).classList.toggle("hidden");
  }
});

// Adding a comment (empty comments are ignored)
postsList.addEventListener("submit", function (event) {
  event.preventDefault();
  const form = event.target;
  const input = form.querySelector("input");
  const text = input.value.trim();
  if (text === "") {
    input.placeholder = "Comment can't be empty";
    return;
  }
  const id = Number(form.dataset.commentForm);
  saved.posts.find(function (p) { return p.id === id; }).comments.push(text);
  saveCommunity();
  renderPosts();
  document.getElementById("comments-" + id).classList.remove("hidden"); // keep them open
});

// "+" opens the new post form
document.getElementById("new-post-btn").addEventListener("click", function () {
  document.querySelector('[data-view="posts-view"]').click();
  postForm.classList.toggle("hidden");
  document.getElementById("post-text").focus();
});

postForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const text = document.getElementById("post-text").value.trim();
  if (text === "") {
    showMessage(postMsg, "Please write something before posting.", "error");
    return;
  }
  saved.posts.unshift({ id: Date.now(), user: "You", time: "Just now", text: text, image: false, likes: 0, comments: [] });
  saveCommunity();
  postForm.reset();
  postMsg.textContent = "";
  postForm.classList.add("hidden");
  renderPosts();
});

/* ---------- 5. Live API: Open-Meteo weather for each meet ---------- */

const weatherCache = {}; // meet id -> { text, icon, max, min, rain }

// Open-Meteo gives a number (WMO weather code); turn it into words.
function describeWeather(code) {
  if (code === 0) return { text: "Clear sky", icon: "&#9728;&#65039;" };
  if (code <= 3) return { text: "Partly cloudy", icon: "&#9925;" };
  if (code <= 48) return { text: "Foggy", icon: "&#127787;&#65039;" };
  if (code <= 67) return { text: "Rain", icon: "&#127783;&#65039;" };
  if (code <= 77) return { text: "Snow", icon: "&#10052;&#65039;" };
  if (code <= 82) return { text: "Showers", icon: "&#127782;&#65039;" };
  return { text: "Thunderstorm", icon: "&#9928;&#65039;" };
}

// JSON returned (shortened):
// { "daily": { "time": ["2026-12-11"], "weather_code": [1],
//   "temperature_2m_max": [22.4], "temperature_2m_min": [13.1],
//   "precipitation_probability_max": [0] } }
function loadWeather(meet) {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + meet.lat + "&longitude=" + meet.lon +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&timezone=Africa%2FCairo&start_date=" + meet.date + "&end_date=" + meet.date;

  return fetch(url)
    .then(function (response) { return response.json(); })
    .then(function (json) {
      const daily = json.daily;
      const look = describeWeather(daily.weather_code[0]);
      weatherCache[meet.id] = {
        text: look.text,
        icon: look.icon,
        max: Math.round(daily.temperature_2m_max[0]),
        min: Math.round(daily.temperature_2m_min[0]),
        rain: daily.precipitation_probability_max[0]
      };
    })
    .catch(function () {
      weatherCache[meet.id] = null; // forecast not available
    });
}

function weatherBadge(meetId) {
  const w = weatherCache[meetId];
  if (w === undefined) return '<span class="badge">Loading forecast...</span>';
  if (w === null) return '<span class="badge">Forecast unavailable</span>';
  return '<span class="badge">' + w.icon + " " + w.max + "&deg;C &middot; " + w.text + "</span>";
}

/* ---------- 6. Meets ---------- */

const meetsList = document.getElementById("meets-list");
const alsoList = document.getElementById("also-list");
const meetMsg = document.getElementById("meet-msg");
const modal = document.getElementById("meet-modal");

function goingCount(meet) {
  return meet.going + (saved.joined.includes(meet.id) ? 1 : 0);
}

function joinButton(meet) {
  const joined = saved.joined.includes(meet.id);
  return '<button class="btn btn-blue btn-block" data-join="' + meet.id + '">' +
    (joined ? "&#10003; You're going" : "Join meet") + "</button>";
}

function renderMeets() {
  // only meets from today onwards
  const upcoming = MEETS.filter(function (m) { return m.date >= dateFromToday(0); })
    .sort(function (a, b) { return a.date < b.date ? -1 : 1; });

  meetsList.innerHTML = "";
  alsoList.innerHTML = "";

  if (upcoming.length === 0) {
    meetsList.innerHTML = '<p class="empty">No upcoming events</p>';
    return;
  }

  // the first meet is the big featured card (like the Figma)
  const first = upcoming[0];
  const d = dateParts(first.date);
  meetsList.innerHTML =
    '<article class="card meet-card' + (saved.joined.includes(first.id) ? " joined" : "") + '">' +
      '<div class="scene" style="cursor:pointer" data-open="' + first.id + '">' +
        '<img src="img/scene.svg" alt="' + first.name + '" style="filter:hue-rotate(' + first.hue + 'deg)">' +
        '<div class="date-badge"><div class="m">' + d.month + '</div><div class="d">' + d.day + "</div></div>" +
      "</div>" +
      '<div class="body">' +
        '<h3 style="cursor:pointer" data-open="' + first.id + '">' + first.name + "</h3>" +
        '<p class="muted small">&#9679; ' + first.location + " &middot; " + first.time + "</p>" +
        '<p class="muted small">&#128101; ' + goingCount(first) + " going</p>" +
        "<div>" + weatherBadge(first.id) + "</div>" +
        joinButton(first) +
      "</div>" +
    "</article>";

  // the rest go in the small list
  upcoming.slice(1).forEach(function (m) {
    const p = dateParts(m.date);
    const row = document.createElement("div");
    row.className = "card card-hover meet-mini" + (saved.joined.includes(m.id) ? " joined" : "");
    row.dataset.open = m.id;
    row.innerHTML =
      '<div class="scene"><img src="img/scene.svg" alt="" style="filter:hue-rotate(' + m.hue + 'deg)"></div>' +
      '<div class="grow"><h3>' + m.name + "</h3>" +
        '<p class="muted small">' + p.month + " " + pad(p.day) + " &middot; " + m.time + "</p>" +
        '<p class="muted small">' + m.location + "</p></div>" +
      "<div>" + weatherBadge(m.id) + "</div>";
    alsoList.appendChild(row);
  });
}

// Open details or join, from either list.
[meetsList, alsoList].forEach(function (container) {
  container.addEventListener("click", function (event) {
    const joinBtn = event.target.closest("[data-join]");
    if (joinBtn) {
      joinMeet(Number(joinBtn.dataset.join), false);
      return;
    }
    const opener = event.target.closest("[data-open]");
    if (opener) openMeet(Number(opener.dataset.open));
  });
});

// Acceptance criteria: confirmation on success, message on a duplicate.
// inModal = true when the button was clicked inside the details pop-up.
function joinMeet(id, inModal) {
  const meet = MEETS.find(function (m) { return m.id === id; });
  let text, type;

  if (saved.joined.includes(id)) {
    text = "You're already registered for " + meet.name + ". You can't join the same meet twice.";
    type = "error";
  } else {
    saved.joined.push(id);
    saveCommunity();
    text = "You're in! You joined " + meet.name + " on " + dateParts(meet.date).weekday + " at " + meet.time + ".";
    type = "success";
    renderMeets(); // marks the card as joined and adds 1 to "going"
  }

  if (inModal) {
    openMeet(id); // redraw the pop-up first, then put the message in it
    showMessage(document.getElementById("modal-msg"), text, type);
  } else {
    showMessage(meetMsg, text, type);
  }
}

/* ---------- 7. Meet details pop-up ---------- */

function openMeet(id) {
  const m = MEETS.find(function (meet) { return meet.id === id; });
  const d = dateParts(m.date);
  const w = weatherCache[m.id];

  // coloured dots for "Who's going" (like the Figma)
  const colors = ["#8b8f99", "#c9a27a", "#6d8fd6", "#9a7bd1", "#c96b6b"];
  const dots = colors.map(function (c) { return '<span style="background:' + c + '"></span>'; }).join("") +
    '<span style="background:var(--surface-2)">+' + (goingCount(m) - colors.length) + "</span>";

  let weatherHTML = '<div class="weather"><span class="muted small">Forecast unavailable for this date.</span></div>';
  if (w) {
    weatherHTML =
      '<div class="weather"><span style="font-size:1.8rem">' + w.icon + "</span>" +
        '<div><span class="temp">' + w.max + '&deg;</span> <span class="muted">/ ' + w.min + "&deg;C</span>" +
        '<p class="muted small">' + w.text + " &middot; " + w.rain + "% chance of rain &middot; live from Open-Meteo</p></div></div>";
  }

  document.getElementById("meet-details").innerHTML =
    '<h2 style="margin-bottom:12px">Meet details</h2>' +
    '<div class="scene"><img src="img/scene.svg" alt="" style="filter:hue-rotate(' + m.hue + 'deg)"></div>' +
    '<h3 style="margin-top:14px; font-size:1.15rem">' + m.name + "</h3>" +
    '<p class="muted small">' + d.weekday + ", " + d.month + " " + d.day + " &middot; " + m.location + "</p>" +
    '<div class="info-split">' +
      "<div><strong>" + m.time + '</strong><p class="muted small">Meetup time</p></div>' +
      "<div><strong>" + m.location + '</strong><p class="muted small">Meet location</p></div>' +
    "</div>" +
    '<div style="display:flex; justify-content:space-between"><strong>Who\'s going</strong><span class="muted small">' + goingCount(m) + " people</span></div>" +
    '<div class="dots">' + dots + "</div>" +
    "<strong>Weather on the day</strong>" + weatherHTML +
    "<strong>About this meet</strong>" +
    '<p class="muted" style="margin:6px 0 16px">' + m.about + "</p>" +
    '<div class="msg" id="modal-msg" style="margin-bottom:10px"></div>' +
    joinButton(m);

  modal.classList.remove("hidden");
}

modal.addEventListener("click", function (event) {
  if (event.target === modal || event.target.closest("[data-close]")) {
    modal.classList.add("hidden");
    return;
  }
  const joinBtn = event.target.closest("[data-join]");
  if (joinBtn) {
    joinMeet(Number(joinBtn.dataset.join), true);
  }
});

/* ---------- 8. Start ---------- */
renderPosts();
renderMeets();

// community.html#meets opens the Meets tab straight away
if (window.location.hash === "#meets") {
  document.querySelector('[data-view="meets-view"]').click();
}

// load every meet's forecast, then redraw the cards with the weather
Promise.all(MEETS.map(loadWeather)).then(renderMeets);
