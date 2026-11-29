# FlowGuard

**FlowGuard** is a drainage monitoring and flood-risk awareness web app. An ESP32-based sensor network measures water level and flow in the drainage pipes, and the website shows the readings live.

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

Each sensor reads from the drain assigned to its pipe, so add one drain per pipe in **Drain Monitoring**.

---

## Pages

| File | Purpose |
|---|---|
| `index.html` | Public dashboard |
| `login.html` / `register.html` | Staff sign-in and account requests |
| `portal.html` | Admin and staff workspace |
| `css/admin.css` | Workspace layout (one screen, no page scrolling on desktop) |
| `js/portal.js` | Workspace logic: control center, map, CRUD |
| `js/public-session.js` | Keeps signed-in users recognised on the public page |
| `js/dashboard.js`, `js/pipe3d*.js` | Public dashboard and pipe viewer |
| `js/supabase.js` | Supabase client, thresholds, status rules |
| `supabase/schema.sql` | Full database schema, policies and seed data |
| `supabase/migrations/` | Upgrade scripts for existing databases |

---

## Run it locally

1. Install **VS Code** and the **Live Server** extension.
2. Copy `config.example.js` to `config.js` and fill in your Supabase values (see below).
3. Right-click `index.html`, choose **Open with Live Server**, and open `http://localhost:5500`.

ES modules do not work from `file://`, so always use a local server.

---

## Set up Supabase

1. Create a Supabase project.
2. Open **SQL Editor** and run `supabase/schema.sql`.
   - If you already have an older database, run the files in `supabase/migrations/` in date order instead. `20261130_main_pipe.sql` adds the Main pipe.
3. Open **Project Settings, then API**, and copy the **Project URL** and the **anon / publishable key** into `config.js`:

   ```js
   window.FLOWGUARD_CONFIG = {
     supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
     supabaseAnonKey: 'YOUR-ANON-KEY',
     weatherLatitude: 14.5995,
     weatherLongitude: 120.9842,
     weatherLocation: 'Manila, Philippines'
   };
   ```

   Use only the anon key in the browser. **Never** put the `service_role` key in `config.js` or in GitHub.
4. Open **Authentication, then URL Configuration**. Set the **Site URL** and add your allowed redirect URLs (for example `http://localhost:5500/**` and your GitHub Pages address).

### Create the first admin

1. Register an account on `register.html` and confirm the email.
2. In the SQL Editor, find your user ID and promote it:

   ```sql
   select id, email from auth.users;

   update public.profiles
   set role = 'admin', status = 'approved'
   where id = 'PASTE-YOUR-USER-ID-HERE';
   ```

Every new registration is created as a **pending staff** account. An admin approves it in the **Users** tab before it can see anything in the workspace.

### Add the three drains

Sign in as admin, open **Drain Monitoring**, and add one drain for each pipe: **PIPE-A**, **PIPE-B** and **PIPE-MAIN**. The sensors on the map read from these drains.

---

## How the data and status work

- `water_level` and `flow_rate` are percentages from 0 to 100.
- High water with low flow is **critical**. A debris detection with a warning-level reading is also critical. Single abnormal readings are **warning** or **high risk**.
- A reading older than the offline setting makes the drain **offline**.
- Thresholds live in the `system_settings` table and are editable by an admin in **Settings**.
- The status rules are for display and awareness. They are not a validated flood prediction.

Sensor devices should write current readings to `drains` and add history rows to `sensor_readings` from a trusted device or server. Do not put a service key in the ESP32 firmware or in any browser.

---

## Security notes

- The anon key in `config.js` is public by design. Data is protected by **Row Level Security** policies in the database, not by hiding buttons in the interface.
- Anonymous visitors can only read the public drain view, public alerts and the threshold settings.
- A new sign-up cannot choose its own role or approval status.
- The workspace escapes user-supplied text before showing it on the page.
- Set a minimum password length in Supabase (Authentication, Providers, Email) and approve only people you know.

---

## Deploy with GitHub Pages

1. Push the project to GitHub, including `config.js` (anon key only).
2. In the repo, open **Settings, then Pages**.
3. Choose **Deploy from a branch**, pick your branch and the `/ (root)` folder, and save.
4. Your site appears at `https://<username>.github.io/<repo-name>/` after a minute or two.
5. Add that address to **Authentication, then URL Configuration** in Supabase (Site URL and Redirect URLs).

Free Supabase projects pause after about a week of no activity. If data stops loading, open the Supabase dashboard and click **Restore project**.

---

## Customising the confirmation email

Supabase requires a custom SMTP sender before the sign-up email template can be edited. Set one up under **Authentication, then Emails, then SMTP Settings**, then edit **Confirm sign up** under the **Templates** tab.

---

## Tech stack

HTML, CSS, JavaScript (ES modules) · Bootstrap 5.3 and Bootstrap Icons · Chart.js 4 · Three.js · Open-Meteo (weather) · Supabase (Postgres, Auth, RLS) · ESP32 with ultrasonic ToF and flow sensors

## Credits

FlowGuard is a school project by the FlowGuard team (Computer Engineering).
