/* =====================================================================
   CarWise Egypt - shared script loaded on every page
   Author: Adam Hisham - 19002056 (Team Leader)
   Job: open/close the phone menu and highlight the current page link.
   ===================================================================== */

// 1. Phone menu: the hamburger button shows or hides the nav links.
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

navToggle.addEventListener("click", function () {
  navLinks.classList.toggle("open");
  // tell screen readers whether the menu is open
  navToggle.setAttribute("aria-expanded", navLinks.classList.contains("open"));
});

// 2. Active link: compare each link with the current file name
//    (e.g. "parts.html") and colour the matching one red.
let currentPage = window.location.pathname.split("/").pop();
if (currentPage === "") {
  currentPage = "index.html"; // the site root shows index.html
}

document.querySelectorAll(".nav-links a").forEach(function (link) {
  if (link.getAttribute("href") === currentPage) {
    link.classList.add("active");
  }
});
