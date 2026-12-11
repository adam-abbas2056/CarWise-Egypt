# CarWise Egypt

**BINF 301 – Information & Communication Architecture · German International University · Team 23**

CarWise Egypt is a web app for car enthusiasts and vehicle owners in Egypt. It brings modification planning, build sharing, parts, garages, maintenance tracking and car meets together in one place, instead of scattered social-media groups and workshops.

## Team and features

| Member | Student ID | Feature | Page | Script |
|---|---|---|---|---|
| Yousef Hisham | 16005022 | Modification Planner | `planner.html` | `js/planner.js` |
| Daniel Hisham | 19001778 | Build Gallery | `gallery.html` | `js/gallery.js` |
| Ibrahim Yasser | 16001033 | Parts Finder | `parts.html` | `js/parts.js` |
| Ali Abaza | 19003384 | Garage Finder | `garages.html` | `js/garages.js` |
| Adam Hisham (Team Leader) | 19002056 | Maintenance Tracker | `maintenance.html` | `js/maintenance.js` |
| Jonathan Morad | 19002195 | Car Community & Meets | `community.html` | `js/community.js` |

The shared files, `index.html` (Home), `css/style.css`, `js/main.js` and `js/home.js`, were set up by the team leader. Every feature has its own labelled section in `css/style.css`.

## Project structure

```
index.html          Home dashboard (links to every feature)
planner.html        Modification Planner
gallery.html        Build Gallery
parts.html          Parts Finder
garages.html        Garage Finder
maintenance.html    Maintenance Tracker
community.html      Car Community & Meets
css/style.css       One shared stylesheet (palette from the PD2 Figma)
js/main.js          Shared: phone menu + active link
js/<feature>.js     One script per feature
img/scene.svg       Shared illustration (car at sunset, as in the Figma)
```

## Live APIs (all free, no API key)

| Feature | API | Endpoint | What the page shows |
|---|---|---|---|
| Maintenance Tracker, Modification Planner | NHTSA vPIC | `https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/car?format=json` and `.../GetModelsForMakeYear/make/{make}/modelyear/{year}?format=json` | Car makes and models in the "Add vehicle" / "Select vehicle" forms |
| Parts Finder | ExchangeRate-API (open access) | `https://open.er-api.com/v6/latest/EGP` | Live USD/EUR rate and every part's price in USD and EUR |
| Garage Finder | OpenStreetMap Nominatim + OSM map embed | `https://nominatim.openstreetmap.org/search?format=json&q={area}` | Finds the searched area and shows it and each garage on a map |
| Community & Meets | Open-Meteo | `https://api.open-meteo.com/v1/forecast?latitude=..&longitude=..&daily=weather_code,temperature_2m_max,...` | Weather forecast for the day and place of each meet |

## JavaScript interactions (PD3)

- **Planner:** pick make/year/model from the API, choose a category, add or remove mods, see the live total, and get an error for a missing field or an empty plan.
- **Gallery:** search as you type, filter by make, like with the heart, open the build details, and upload with image-type and required-field checks.
- **Parts:** search (an empty search shows a message), category chips, "No parts found", part details, and Add to Garage.
- **Garages:** area search (empty shows a message), service filter, details with "Information unavailable", and a map.
- **Maintenance:** add a vehicle, add a record or set a reminder (validates empty fields, invalid dates and negative mileage), overdue tasks turn red, and the counters update live.
- **Community:** Posts/Meets tabs, new post, likes, comments, meet details, and Join meet with a confirmation and a block on joining twice.

Data is saved in the browser's `localStorage`, so it stays after a refresh.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 5500
```

then go to http://localhost:5500.

## References

- NHTSA vPIC API – https://vpic.nhtsa.dot.gov/api/
- ExchangeRate-API open access – https://www.exchangerate-api.com/docs/free
- OpenStreetMap / Nominatim – https://nominatim.org/release-docs/latest/api/Search/ (© OpenStreetMap contributors)
- Open-Meteo – https://open-meteo.com/en/docs
- Inter font – Google Fonts, https://fonts.google.com/specimen/Inter
