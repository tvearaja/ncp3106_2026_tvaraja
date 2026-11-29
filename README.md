# FlowGuard
 
**FlowGuard** is a drainage monitoring and flood-risk awareness web app. A network of sensors measures water level and flow in the drainage pipes, and the website shows the readings live.
 
**Live site:** https://tvearaja.github.io/ncp3106_2026_tvaraja/
 
- **Public dashboard** (no login): drain status, a 2D/3D pipe map, weather, public alerts and emergency contacts.
- **Staff and admin workspace** (login required): a one-screen control center with the live sensor map, sensor health, alerts, drain and pipe management, maintenance logs, analytics, users and settings.
Built with plain HTML, CSS and JavaScript, Bootstrap 5, Chart.js, Three.js, and Supabase (Postgres, Auth and Row Level Security). There is no build step.
 
---
 
## The sensor network
 
The monitored network is a cross-shaped pipe layout with three pipes and three sensors:
 
| Pipe | Position | Sensor | What it reports |
|---|---|---|---|
| **Pipe A** | Bottom left | Ultrasonic Time-of-Flight (ToF), mounted in the middle of the pipe | Water level (height) |
| **Pipe B** | Top right | Ultrasonic Time-of-Flight (ToF), mounted in the middle of the pipe | Water level (height) |
| **Main pipe** | Right, after the Pipe A and Pipe B junction | Flow sensor | Flow rate |
 
For each sensor the workspace shows whether it is **LIVE** or **OFFLINE**, the detected level or flow, and when it last reported. A sensor counts as offline when it has not reported within the **Offline after (minutes)** setting. This sensor view is for approved staff and admins only.
 
---
 
## Features
 
- Live sensor map of the three pipes with level and flow readouts
- Per-sensor health: live or offline, last seen, detected level
- Active alerts with acknowledge and clear actions
- Drain and pipe management (admin)
- Maintenance log and analytics
- User approval: new sign-ups stay pending until an admin approves them
- Live weather from Open-Meteo
- Light and dark mode
- Public dashboard that never exposes private data
---
 
## Pages
 
| File | Purpose |
|---|---|
| `index.html` | Public dashboard |
| `login.html` / `register.html` | Staff sign-in and account requests |
| `portal.html` | Admin and staff workspace |
| `css/admin.css` | Workspace layout (one screen, no page scrolling on desktop) |
| `js/portal.js` | Workspace logic: control center, map, management tabs |
| `js/public-session.js` | Keeps signed-in users recognised on the public page |
| `js/dashboard.js`, `js/pipe3d*.js` | Public dashboard and pipe viewer |
| `js/supabase.js` | Supabase client, thresholds and status rules |
| `supabase/schema.sql` | Database schema, policies and seed data |
| `supabase/migrations/` | Database upgrade scripts |
 
---
 
## How the status works
 
- `water_level` and `flow_rate` are percentages from 0 to 100.
- High water with low flow is **critical**. A debris detection with a warning-level reading is also critical. Single abnormal readings are **warning** or **high risk**.
- A reading older than the offline setting makes the sensor **offline**.
- Thresholds are stored in the `system_settings` table and can be changed by an admin in **Settings**.
- The status rules are for display and awareness. They are not a validated flood prediction.
---
 
## Security
 
- The key in `config.js` is Supabase's public anon key and is safe to publish. Data is protected by **Row Level Security** in the database, not by hiding buttons in the interface.
- Visitors who are not signed in can only read the public drain view, public alerts and the threshold settings.
- A new sign-up cannot choose its own role or approval status.
- User-supplied text is escaped before it is shown on the page.
- The Supabase `service_role` key is never used in this site.
---
 
## Deployment
 
FlowGuard is hosted as a static site on **GitHub Pages**, with **Supabase** as the backend.
 
| Part | Host |
|---|---|
| Website (HTML, CSS, JS) | GitHub Pages |
| Database, authentication, access rules | Supabase |
| Weather | Open-Meteo (public API) |
 
**Hosting the site**
1. Push the project to GitHub.
2. Open **Settings, then Pages** in the repository.
3. Under **Source**, choose **Deploy from a branch**, select the branch and the `/ (root)` folder, and save.
4. The site is published at `https://<username>.github.io/<repository>/` within a couple of minutes. Every push to that branch redeploys it.
**Connecting it to Supabase**
1. In `config.js`, set `supabaseUrl` and `supabaseAnonKey` to the project's URL and anon key.
2. In Supabase, open **Authentication, then URL Configuration**. Set the **Site URL** to the published address and add it, ending in `/**`, to **Redirect URLs**.
**Notes**
- Free Supabase projects pause after about a week of no activity. If data stops loading, open the Supabase dashboard and click **Restore project**.
- Sensor devices should write readings to Supabase from a trusted device or server. Never put a `service_role` key in firmware or in the browser.
---
 
## Tech stack
 
HTML, CSS, JavaScript (ES modules) · Bootstrap 5.3 and Bootstrap Icons · Chart.js 4 · Three.js · Open-Meteo · Supabase (Postgres, Auth, RLS) · ESP32 with ultrasonic ToF and flow sensors · GitHub Pages
 
## Credits
 
FlowGuard is a school project by the FlowGuard team (Computer Engineering).
 