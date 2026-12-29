# Mutiara Community Connect — Enhanced Edition (v2.2)

CMT322 Web Engineering & Technologies (USM 2026/2027 Semester 1) · Project Part B Full-Stack Platform

## Opening the site

The [main address](http://127.0.0.1:3229/) shows a single introduction on the first visit in a browser. Choose **Enter platform** at any time. Later visits, the site logo and sign-out lead to the [overview](http://127.0.0.1:3229/portal.html). Direct links to other pages still open their destinations.

For a presentation, choose **Replay intro** beside the Penang clock on the overview or use the [intro link](http://127.0.0.1:3229/index.html?intro=1). The intro and overview share language and theme preferences. Reduced motion settings keep the line still. The visit marker uses local storage with a session fallback. Clearing site data resets the introduction.

## Mutiara Line coverage · 2026 revised scheme

The [MRT Corp station directory](https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/) and [public inspection notice](https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf) describe 29.67 km of viaduct with 20 planned stations and two provisional sites, A01 PSR-A and S30 Jalan Bagan Luar. See the [mainland site index](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/02/02-PML-Table-Document_Site-Context-Plan_watermark-1.pdf#page=3) for S30 and S31 and the [MRT Corp FAQ](https://laluanmutiara.mymrt.com.my/faqs/) for the Macallum interchange.

In [Station information](http://127.0.0.1:3229/portal.html?lang=zh&station=fiz-south#stations), search the 22 sites by code, Chinese name or official name. Use the page buttons or arrow keys to browse. On a phone, tap the chevron to open the list. Amber dots identify active example notices for the selected simulation time. Adjacent stations follow the branch at S19. The inset shows an approximate station site, not an entrance.

The [interactive map](http://127.0.0.1:3229/portal.html#line-map) opens in geographic view. Point at a location and scroll the mouse wheel up to zoom in or down to zoom out. Move the pointer outside the map to scroll the page. You can also pinch to zoom, drag to pan, use the zoom controls or select a station and press Locate. Keyboard users can focus the map and use arrows, +, − and 0. Switch to Line diagram for a schematic. The trip checker can highlight a route on the map. The briefing inset marks the associated station only. Use the listed venue address to find the actual room.

The map is an offline snapshot. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) mapped the [island alignment](https://www.openstreetmap.org/way/1409225088), [cross-sea branch](https://www.openstreetmap.org/way/1482584315) and 22 station nodes. The WGS84 positions and node IDs in `public/geography.js` come from the 26 December 2026 Geofabrik extract. The line is divided at the station nodes. The SVG background is drawn from OpenFreeMap tiles using the OpenMapTiles schema in Web Mercator at zoom 12 (columns 3187–3191, rows 1985–1988). Attribution and licensing appear in `public/credits.txt`. For the proposed mainland section, see the [MRT Corp EIA overview maps](https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf#page=5). Sites and alignment are approximate. Use official plans for precise locations.

 The construction checker counts every site on the selected path, including provisional sites, and flags the change at S19 between KOMTAR and the mainland. Travelling from the airport to Penang Sentral bypasses KOMTAR. This project does not provide train service or live traffic data. Chinese names are search aids. Local road and work-area associations, notice examples, walking routes and businesses are for coursework only. The map simulator and trip presets use 2 November 2026, Malaysian time. Use the schedule filters for other dates.

The shared catalog in `public/network.js` supplies the animation, routes and reference records. Startup updates local SQLite and the Worker initializes D1 at bootstrap, preserving the six original IDs for linked records. Legacy keys `usm`, `bayan-baru` and `jelutong` refer to S13 Jalan Universiti, S07 Jalan Tengah and S16 East Jelutong. S14 Gelugor and S17 Sungai Pinang are independent of S13 and S18 respectively. When revising the network, update the reference version in `server/seed.js` and run `npm run verify`.

## Run the local edition

1. Install Node.js 22.11 or later. Extract the whole ZIP into a new folder.
2. On macOS open `START.command`. On Windows open `START.cmd`. From a terminal in the project folder, `npm start` also works. The ZIP includes the runtime QR libraries. Both launchers can install missing libraries using npm.
3. Open [Briefings](http://127.0.0.1:3229/events.html) or the [home page](http://127.0.0.1:3229/). Keep the terminal open and press Ctrl+C to stop. This server listens on the local computer only. Review may keep running on port 3228.
4. Use [Sign in](http://127.0.0.1:3229/login.html) or [Create a citizen account](http://127.0.0.1:3229/login.html?mode=register) in the running site. Opening a file under `public/` directly cannot connect to SQLite. If you see the local-site prompt, start the server and follow its link. The rehearsal on port 3230 has separate accounts.
5. On first launch, open `.data/local-accounts.txt` locally for the generated administrator and reviewer passwords. Use Command+Shift+. in Finder to show hidden files. Register a citizen in a separate browser profile. Keep the credentials private.

### Rehearsal with fictional data

Open `DEMO.command` on macOS or `DEMO.cmd` on Windows, or run `npm run demo` for a separate rehearsal at [port 3230](http://127.0.0.1:3230/events.html). It creates its own database and local sign-ins under `.data/rehearsal/`. Use `local-accounts.txt` there for staff and `attendee.txt` for a checked-in attendee. These local files must remain private. This data is for practice and is not a user acceptance test.

- In a fresh rehearsal, the completed briefing has 50 confirmed seats and 46 check-ins (92.0%). The 45 sample scores total 205 points (4.6 out of 5 rounded). Sign in as the attendee after checking the initial figures. Submit a rating, then edit it. Only the first submission increases the count.
- For the one-seat event, register two citizens in separate browser profiles. Cancel the first booking and wait for the second attendee's notification and QR pass. The terminal prints a direct link to a one-seat practice briefing. It starts immediately and lasts two hours. Restarting reuses the slot while at least 15 minutes remain and nobody has checked in. Otherwise it creates another slot and retains previous records.
- Staff can compare the dashboard, CSV totals and print-to-PDF breakdown. Participant categories count confirmed bookings only. A missing category is counted as unspecified. Average ratings use all eligible responses. Personal answers, names, comments, emails and pass codes are excluded from exports.

### Attendance and access requests in v2.2

- Check-in opens 30 minutes before the scheduled start in Penang time (UTC+8) and closes at the end. Registration is independent of the check-in window. Staff can see the opening time on each future booking. The first check-in locks both schedule fields to protect attendance and ratings.
- The headline attendance rate uses completed briefings only. Divide their total checked-in count by their total confirmed seats. Ongoing sessions show a provisional rate and upcoming sessions have no rate. Other totals include all briefings. The final two CSV columns provide the completed-seat denominator and checked-in numerator.
- An administrator can open **Accessibility requests** on a briefing with confirmed requests, choose **Mark arranged**, or reopen an entry. The participant sees the status on their booking. A waitlisted request enters this list when the seat is confirmed. The organiser's list includes only the name, request and status, with an internal registration ID. Request text stays out of the schedule, reviewer view and exports.
- Use `GET /api/events/{eventId}/requests` for the administrator list and `POST /api/events/{eventId}/requests/{registrationId}` with `{"handled":true}` or `{"handled":false}` to change the status. Writes require an authenticated administrator session and the current CSRF token.

### Configure a briefing

From Briefings, choose Add briefing or Edit. Set each of participant category, neighbourhood and accessibility requests to off, optional or required. The server enforces the same settings. Add a speaker profile and an FAQ pair. For the agenda, use one line per session in Penang time, ordered within the briefing window. Add details after a vertical bar to make the entry expandable.

```text
10:00 Welcome | Meet the organisers
10:15 Access routes | Compare bus stops and pedestrian crossings
10:45 Questions
```

For sessions on later dates use a local timestamp such as `2027-01-10T09:00 Welcome`. Visible event pages check for updates every eight seconds and resume after closing forms or switching back to the page. These background reads do not extend the 15-minute idle timeout. A citizen sees their latest 100 notifications. The system does not send email.

### Verify a briefing

- As administrator, add a briefing with a future end time, room address and nearest station. For an off-route venue select the address-only option. Open the area link from Briefings and verify the address and the station marker. The marker indicates the nearby station and does not claim an exact room location.
- As a citizen, reserve a seat and download the QR pass. As a reviewer, upload the PNG during the check-in window and check in. Refresh the administrator view, check the attendance total and export CSV or print to PDF. Restart the server to verify the records persist.

### Local database and recovery

The default database is `.data/community.sqlite`. The local adapter in `scripts/db.mjs` upgrades the original, Review and Enhanced layouts when opened. It saves a consistent SQLite snapshot named `community.sqlite.before-upgrade-<time>.sqlite` before schema changes. Review speaker and station fields are imported along with registration-linked reviews. Existing Enhanced scores take priority for duplicate participant and event pairs. Original Review tables are retained.

For a rehearsal, use a **copy** of the database and its matching local credentials in a separate private directory. Use SQLite backup for an active database so WAL changes are included. Set `MCC_DATA` to that directory and choose a spare `PORT`. Keep the original directory untouched. To roll back, stop the rehearsal server and open a copy of the snapshot as `community.sqlite` in a fresh directory with the matching credentials and matching previous source version. Do not mix WAL or SHM files from different databases. Never share a data directory between the running versions.

### Tests and packaging

Run `npm test` for the local test suite. For a clean build and migration check run `npm ci` then `npm run verify`. This runs the local tests, builds the Worker and runs it on fresh, original and enhanced SQLite fixtures using only the migration journal. Migration 0003 restores a missing feedback table and replaces the notification trigger. New speaker edits use `details.speaker` with the older column as a fallback. This supports both versions of the original schema.

Local checks do not establish the migration history or configuration of any hosted database. Before any later deployment, confirm the actual D1 schema and applied migrations, back up the database, and test pending changes on a copy. Check both `/api/bootstrap` and `/api/events` plus authenticated workflows and existing bookings. These commands do not publish the site. Do not apply these local upgrade instructions to a live D1 database.

Run `python3 scripts/package-local.py` to create a new portable ZIP in the parent folder. An optional output path must be unused. The script omits credentials, databases, backup files, environment files, generated builds and the live project identifier. Share only the generated ZIP.

## Earlier features retained from v2.1

Built on top of the verified Part B full-stack core (Node.js 22 + SQLite / Cloudflare Workers + D1, RBAC, PBKDF2-SHA256, HttpOnly/Secure Sessions, CSRF+Origin checks, Rate Limiting, Parameterized SQL, CSP/HSTS), this enhanced edition adds major visual upgrades and innovative rubric-aligned features:

1. **Concept illustrations and interface design**
   - The homepage shows the proposed Mutiara Line viaduct in daylight and at twilight. The sign-in page features an illustration of an elevated station.
   - Glassmorphic sticky navigation bar, an interactive 22-site schematic, refined card hierarchy, and full **Dark / Light Mode Toggle** persisted in `localStorage`.
2. **Live Role Badge & Session Countdown Pill (`public/core.js`)**
   - Signed-in users immediately see their RBAC role (`ADMIN` / `REVIEWER` / `CITIZEN`) and a live ticking `15:00` session idle countdown timer in the header, resetting on authenticated activity and turning amber in the final 2 minutes.
3. **Smart Commute Impact Planner (`public/portal.html`, `public/app.js`)**
   - Interactive origin-to-destination corridor checker: select any two Mutiara Line stations and travel window (Morning / Evening / Overnight / All) to inspect every affected stop, risk severity, diversion steps, pedestrian detours, and shop access along your route.
4. **Live Camera QR Scanner + Boarding-Pass E-Pass + Calendar Export (`public/events.js`)**
   - Staff check-in supports **Live Camera QR Scanning** (`getUserMedia` + local `jsQR` frame decoding) alongside image upload and manual code entry.
   - Attendee QR passes feature a boarding-pass layout with one-click **Copy Code**, **Save QR PNG**, and **Add to Calendar (`.ics`)** download.
5. **Interactive SVG Analytics Dashboards + Post-Briefing Feedback Ratings (`server/events.js`, `public/events.js`, `public/app.js`)**
   - Staff views in **Briefings** and **Review Cases** render live zero-dependency SVG analytics: KPI tiles, attendance funnel bars, task-readiness / case-resolution SVG donut rings, and category/urgency distributions.
   - Checked-in citizens can submit and update after the briefing ends. The system supports **1–5 star briefing feedback ratings & comments** (`POST /api/events/:id/rate`), automatically aggregated in the staff dashboard and exported CSV/PDF reports.
6. **Code Audit Fixes**
   - Fixed language-preservation bug on the Briefings sign-in link, unified frontend HTML escaping & JPEG data-URI checks, added optional custom `speaker` support for new briefings, and upgraded `scripts/local.mjs` multi-cookie forwarding.

