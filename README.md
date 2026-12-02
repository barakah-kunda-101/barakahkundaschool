# School Management System (v3)

Flask + SQLAlchemy. Runs on PostgreSQL when hosted online (set `DATABASE_URL`); SQL Server Express or SQLite still work locally. Role permissions are checked on server routes as well as in the
page navigation.

## Who can do what

| Role | Responsibilities | Pages |
|------|------------------|-------|
| **Class Teacher** | Enter present or absent Monday–Friday, morning and afternoon; record behaviour and student grades | Teacher Portal |
| **School Admin** | Register students; review absences and decide whether each student was late or absent, recording the reason and authorization | School Office |
| **Principal** | Answer to management; prepare the academic calendar; add grades, classes and subjects; assign class teachers; allocate teacher subjects and oversee staff | Classes & Timetable, Management, Messages |
| **Vice Principal** | Manage school day operations; create class timetables and exam schedules; assign weekly assembly and campus duties; review and print student exam marks | Classes & Timetable, Teacher Portal, Messages |
| **Parent** | See only their child's grades, attendance, timetable and exams. Parents sign up and log in with the phone number recorded on the student profile. Behaviour records are private to school staff. | My Child |
| **HR** | Register staff and maintain private staff documents; record staff GPS attendance; issue monthly payslips | HR & Staffing |
| **Administrator / IT** | Monitor the system, review weekly attendance / marks / staff clock-in data, and manage parent access to attendance and results | Management, Classes & Timetable (view) |
| **Management** | Monitor day-to-day school activity, create the HR account, review school data and message/comment to the Principal | Management, Classes & Timetable (view), Messages |
| **Staff (except Management)** | Clock In / Clock Out buttons (GPS) · own payslips · messages | top bar, My Payslips |

For grades **7–9**, mark exactly four subjects as core when the Principal adds them. Report
cards sum those four subject averages and the two highest averages from other subjects.
Grades 10–12 keep the regular flexible mark and average view.

**Overview search:** Admin, Management and HR can search **students and staff** by name /
email / position / class; Teachers can search students in their own classes. Click a
result for the full profile (photo, class, health, parent contact, attendance, behaviour,
marks — or, for staff, contact details, recent attendance, payslip count).

## GPS staff attendance
* Every staff member (Admin, Management, Teacher, HR) has **Clock In** and **Clock Out**
  buttons in the top bar. Pressing one reads the device's GPS and saves the position.
* HR and Management see each record with **On site / Off site** and a **map link**.
* To make clock-in work **only at school**, set the school's coordinates before starting:
  ```
  set SCHOOL_LAT=13.276625
  set SCHOOL_LNG=-16.651875
  set SCHOOL_RADIUS_M=200     (metres, default 200)
  ```
  If these are not set, the GPS position is still recorded but not enforced.
* **Browsers only give GPS to secure pages:** it works on `http://localhost:5000` and on
  `https://` sites. It will NOT work on `http://192.168.x.x` — for a phone demo use an
  HTTPS tunnel such as ngrok. Users must click "Allow" when the browser asks for location.

## Requested school workflows
* The School Admin registration form collects gender and registration year, then assigns a
  unique student code in the format `BKS` + the selected year's final two digits + continuous
  number (for example, `BKS26001`). The numeric sequence continues across years.
* Admins can edit or delete student records and place students in classes. Existing students
  receive a code based on their registration year and internal record number during upgrade.
* Teachers can print attendance summaries by week, month, term date range or year. The term
  shortcut divides the year into three periods; dates can be adjusted to match the school's term.
* The Vice Principal can correct or delete submitted exam marks and print junior or senior exam results in a class matrix with student number, student name, and a separate column for each Principal-listed subject.
  Exam marks can be corrected directly in the Marks Records table by changing the score box and choosing Save, or removed with Delete.
* The Admin's pending attendance table shows clear separate actions to confirm an entry as late or as an authorized/unauthorized absence.
* IT Admins can print results, reset staff passwords and manage GPS registration settings.
* School Admins can publish school events with an uploaded image from Classes & Timetable.
* Management can review student, staff, attendance, behaviour, marks, exam, timetable and
  teacher allocation records, and can send a direct comment to the Principal. Principals can
  broadcast inbox notifications to all other staff accounts.
* The Vice Principal can select a class, specific students and a term under Classes & Timetable → Class Report Cards
  to prepare and print cards for the selected active students. Junior cards show aggregate, average and
  class position. Senior cards show term GPA; Grade 12 Term 3 also shows CGPA as the average of
  the three term GPAs once all three terms are complete.
* The Vice Principal's individual exam report follows the school report template, prints on portrait A4,
  includes the student's saved photo or a name-initials photo placeholder, and selects the overall exam
  remark from the junior aggregate or senior GPA bands. Senior GPA uses
  the standard formula: total quality points divided by total course credits. Since subject credit
  hours are not configured, each subject currently counts as one equal credit. Term 3 CGPA is
  calculated from the quality points and credits across all three terms.

## Moving the database online (SQL Server -> PostgreSQL)
1. Create an empty PostgreSQL database (Neon, Supabase, Render ...) and copy its connection URL.
2. On the Windows PC that has SQL Server: `pip install -r requirements-sqlserver.txt`
3. Copy the data (the old database is only read):
   `python migrate_data.py --source "<old URL>" --target "postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"`
4. Check every table says `OK` in the row-count comparison.
5. Set `DATABASE_URL` (and `SECRET_KEY`) as secrets on the host, then deploy.
Run step 3 *before* the hosted app starts for the first time (start-up adds default classes,
which would make the new database non-empty). Photos in `static/uploads` and staff files in
`instance/private_staff_documents` are files, not database rows: copy them separately.

## Setup
1. Install the [ODBC Driver 18 for SQL Server](https://learn.microsoft.com/en-us/sql/connect/odbc/download-odbc-driver-for-sql-server).
2. `pip install -r requirements.txt`
3. Make sure the database exists: `CREATE DATABASE school_system_db;`
   (server name defaults to `DESKTOP-Q0J5U81\SQLEXPRESS`; override with `DB_SERVER`,
   `DB_NAME`, `DB_USER`, `DB_PASSWORD`).
4. For the included demo database, double-click `run_demo.bat` → open http://localhost:5000.
   This selects the bundled SQLite file containing the sample accounts and students. To use your
   configured SQL Server instead, start with `python app.py` from Command Prompt.
5. **Upgrading from the previous version?** Nothing to do. On start-up the app creates the
   new tables and **adds the new columns** to your existing tables (you'll see
   `[upgrade] added column ...` in the console). Your data is kept.
6. **Optional demo data:** `python seed.py --demo-data` creates role accounts plus sample classes,
   students, marks, timetable, exam, event and payslip. Password for all: `School123!`
   — logins `admin`, `hr`, `management`, `principal`, `viceprincipal`, `itadmin`, `teacher1`, `teacher2`, `parent1`, `parent2`.
   If the database already contains an `admin` account, run `python seed.py --demo-accounts`
   to add `demo_admin`, `demo_hr`, `demo_management`, `demo_principal`,
   `demo_viceprincipal`, `demo_itadmin`, `demo_teacher1`, `demo_teacher2`,
   `demo_parent1` and `demo_parent2`. Their password is also `School123!`.
7. **Demo rosters for every class:** after starting the app once so the requested classes exist,
   run `python seed.py --demo-class-rosters`. This adds ten clearly named demo students per class,
   demo exam marks, ten recent school days of morning and afternoon attendance, and two positive
   behaviour entries per student. It also creates demo accounts for Admin, HR, Management,
   Principal, Vice Principal, IT Admin, two teachers and two parents (password: `School123!`).
   The demo usernames are `demo_admin`, `demo_hr`, `demo_management`, `demo_principal`,
   `demo_viceprincipal`, `demo_itadmin`, `demo_teacher1`, `demo_teacher2`, `demo_parent1`
   and `demo_parent2`. It does not overwrite existing student or attendance records; rerunning the
   command skips records already seeded. The downloadable project includes a preloaded SQLite
   demo database at `instance/school.db`. To use it instead of SQL Server, run `set DATABASE_URL=sqlite:///school.db`
   in Command Prompt, then start the app with `python app.py`. If you use your existing SQL Server,
   run the seed command from the project folder with your normal database configuration so the
   sample records are added to that database.

No SQL Server handy? `set DATABASE_URL=sqlite:///school.db` runs everything on a local file.

## Attendance and privacy
* Teachers submit only present or absent status. Absences wait for School Admin confirmation; the Admin records whether the student was late or absent and adds a reason.
* The Admin records authorized reasons (sick, funeral, other) or unauthorized reasons (left school early, stayed home without notifying the school, other). Late arrivals are confirmed with a reason.
* The IT Admin can generate a rolling seven-day data summary and turn parent access to attendance and academic results on or off. Parent access is on by default.
* The Teacher Portal can read the loaded class roster aloud using browser speech support.
* Negative behaviour entries require a discipline level, misconduct category, and selected sanction. The school office can review those records in the Teacher / Management behaviour tables.
* Startup adds the requested classes if missing: Grade 7 (Sofanyama, Bintang, Sandugu, Miniminiyang), Grade 8 (Sofanyama, Bintang, Sandugu), Grade 9 (Sofanyama, Bintang), and Grade 10 Science.
* The Principal can open a student's profile to review marks and use **Promote / move** to change the student's class or grade based on performance.
* Principal class-teacher and subject-teacher assignment menus use teacher accounts in HR's staff register.
* Staff with student access can search a student from Overview for the most recent seven days of behaviour and attendance and a six-month monthly attendance summary. Teachers only see students in their assigned classes.

## Accounts
* When no staff accounts exist, the **first account** created becomes the School Admin. It needs an email for initial setup. Existing parent accounts do not prevent Admin setup.
* Management sets up the HR account; HR registers other staff.
* Parents self-register using the phone number recorded in the student's parent contact field.
  Only matching students are linked to that parent account. Existing records can continue to
  use an email contact, but phone contacts are recommended for new registrations.

## Recommended first-use order
1. Management creates HR; HR registers the Principal, Vice Principal, teachers and other staff.
2. Principal sets up grades, classes and subjects and allocates class teachers.
3. Vice Principal builds timetables and exams, and assigns weekly teacher duties.
4. School Admin registers students with parent phone numbers; parents create accounts with that number.
5. Class teachers submit both daily registers; School Admin confirms each absence and late arrival.
6. Teachers record behaviour and marks; HR manages staff records and payslips.

## Clearing staff and student data
On the school server, stop Flask, run `python reset_school_data.py` in the same project folder and CMD environment, and type `DELETE STAFF AND STUDENTS` when prompted. This removes staff and students, related attendance/behaviour/marks/payroll/duty/teacher-assignment/timetable records, student photos and private staff documents. It preserves parent accounts and grade/class/subject setup. The first staff account registered afterward becomes the new Admin. Demo records are no longer seeded by plain `python seed.py`.

Marks Records keeps Assessment and Exam in separate result sheets. Each sheet shows one student per row, subject scores out of 100, total marks and percentage; the Vice Principal's edit table uses the same layout with score boxes and Save/Delete actions. Marks are filtered by their saved category, and editing cannot move a result between the Assessment and Exam sheets. Admin, Management, Principal, Teacher, Vice Principal and IT Admin can view marks. Teachers are limited to their allocated classes.

## Project layout
```
app.py                  application factory + automatic column upgrade
config.py               DB, upload and GPS settings
models.py               tables
seed.py                 demo data
routes/
  helpers.py            role guards (api_roles), teacher/parent scoping, photo + GPS helpers
  services.py           report card / attendance / behaviour builders
  auth.py  students.py  staff.py  academics.py  api.py  parent.py
  staff_attendance.py   GPS clock in/out + HR view
  payroll.py            payslips
  search.py  messaging.py  pages.py
templates/              one page per role + payslip print view
static/js/              common.js (shared) + one script per page
static/uploads/students passport photos
```
# Kunda administration

Student registration assigns each student to Fort Bullen, Kachikally,
Sannementereng, or Folonko. New registrations are assigned at random unless an
administrator chooses a Kunda. On startup, existing students without a Kunda
are randomly distributed across the four groups; existing assignments are
preserved. The startup upgrade adds the student field and teacher assignment
table automatically, so no separate migration command is required.

Admins can assign teachers to one or more Kundas from **Kunda Groups**. Teachers
can view the student lists only for their assigned Kundas on that page. Run the
application using the same database settings already configured for the school;
the supplied configuration defaults to SQL Server and can use SQLite with
`DATABASE_URL` for local development.

Kunda groups use brown for Fort Bullen, green for Kachikally, orange for
Sannementereng, and purple for Folonko. The Teacher Portal includes a weekly
Monday-to-Friday sheet with separate morning and afternoon marks. Both sessions
save into the same daily records used by the class register and reports. A
teacher checklist shows which session is still missing for each class and
refreshes while the portal remains open. Absences continue through the existing
Admin confirmation workflow.

## Attendance export and parent messaging

Teachers can download the currently generated attendance report as a CSV file
from the Teacher Portal and open it in spreadsheet software. Parents can send a
message to the school office from their portal and read replies there. Admins,
Principals, and Vice Principals can reply from the staff Messages page. Replies
are only enabled for a parent who has already contacted the office, and parents
can only view their own conversation.

IT Admins can reset parent account passwords from Management; the parent must
set a new password at their next sign-in. Parent report access is disabled by
default. When term reports are ready, IT can enable **Release student reports
to parents** in Management; this release switch applies to all linked parent
accounts. The Vice Principal Academic Portal supports new mark entry, mark and
remark corrections, grading scale management, report card comments, and printing.

The Vice Principal also has separate **Student Report Builder** and **Grading
System** pages. The report builder requires grade, class, student ID, and term.
It collects exam marks by the selected student ID across subject teachers and
shows the latest saved exam score for each subject as one bare number, with a
grade remark and an overall Exam Remark selected from the student's junior aggregate or senior GPA.
Scores are limited to 0–100. Junior
reports (Grades 7–9) calculate total, average, position, and an
aggregate from four core subject marks plus the two highest other subject
marks. Grade remarks are Excellent (A1), Very good (B2), Good (B3), Credit
(C4–C6), Pass (D7–E8), and Required improvement (F9). Senior reports calculate a term GPA for Terms 1 and 2 and a
CGPA from the quality points and course credits across all three terms for Term 3. Senior GPA uses
the configured grade letter's 4.0 quality points divided by total subject credits; each subject counts
as one credit until course credit hours are added to the system. The nine fixed grades are A1, B2, B3, C4, C5, C6, D7, E8
and F9. Initial minimum marks are 75, 70, 65, 60, 55, 50, 45, 40 and 0; the
Vice Principal can change these thresholds. On startup the app upgrades the
earlier grading scale and recalculates stored mark letters. No separate
migration command is needed.

Staff GPS requires browser location permission and a secure HTTPS connection
(localhost is allowed for development). IT Admins can set the school's GPS
point with **Use this device's current location** in GPS Registration Controls,
then save a suitable radius. Clock-in and clock-out explain when the device's
position falls outside that saved radius.

## Messaging recycle bin

Staff can delete a message from their own Inbox or Sent folder. This hides only
that user's copy; it does not delete the other person's copy. IT Admin can open
Messages → IT Recycle Bin to review and restore deleted messages. Restoring a
message returns it to the sender's Sent folder and recipient's Inbox. Existing
message data is retained when the two deletion timestamp columns are added at
startup.

## Hosting the application

The project includes `wsgi.py` and a Windows-friendly Waitress runner. For a
production server, install dependencies, configure the database and secret,
then start `python start_server.py` (default port 8000; set `PORT` if needed).
Set `APP_ENV=production` and a long, random `SECRET_KEY`; startup intentionally
fails if the development secret is still in use. The session cookie is marked
Secure in production, so serve the site over HTTPS. Use a production database
with persistent backups and persistent storage for `instance/` and uploaded
files. Do not use the bundled demo SQLite database for real school records.
Configure `DATABASE_URL` or the `DB_*` SQL Server settings, plus the SQL Server
ODBC driver where applicable. Put a reverse proxy or hosting service with HTTPS
in front of the app; do not expose Flask's development server publicly. The
hosting provider, domain, TLS, database provisioning, and production secrets
still need to be configured for the actual deployment.

## Downloadable Windows app

The app can be packaged as a Windows folder containing `BKS-MIS.exe`. Install
the requirements and PyInstaller with `python -m pip install -r requirements.txt pyinstaller`, then double-click `build_windows_app.bat`.
Share the entire `dist/BKS-MIS` folder as a ZIP; do not share only the EXE. The
recipient extracts the ZIP and runs `BKS-MIS.exe`; it opens the local app in a
browser. The app stores its working database and uploads under the user's
`%LOCALAPPDATA%/Barakah Kunda School/BKS MIS` folder, separate from the program.
This is a local Windows app; it does not publish the school system on the
internet or synchronize data between computers. The initial database contains
demo accounts and records, so replace/clear them before using it for real
school data.

## Android and Apple devices / public hosting

The site includes a Progressive Web App manifest and school-logo icons for
Android and iOS home screens. On Android, open the HTTPS school site in Chrome
and choose **Install app** or **Add to Home screen**. On iPhone/iPad, open it in
Safari, tap **Share**, then **Add to Home Screen**. Student and staff records
remain online-only; the phone shortcut needs an internet connection to reach
the hosted system.

For a self-managed Linux VPS with Docker, copy `.env.production.example` to
`.env`, enter a real domain name and strong unique passwords, point that domain's
DNS A record at the VPS, open incoming ports 80 and 443, and run:

```sh
docker compose up -d --build
```

The included Caddy reverse proxy obtains HTTPS for the configured public domain.
The VPS must be publicly reachable on ports 80/443 for this automatic TLS setup.
Docker volumes preserve the PostgreSQL database, uploads, staff documents, and
TLS certificates when containers restart. Keep `.env` private and configure
regular off-server backups. The included Windows executable is for a single
computer and does not synchronize with this hosted website. The project is
prepared for deployment, but it is not yet public; you still need a VPS, domain,
DNS access, and production secrets.

## Cloudflare Workers Containers deployment

The project includes a Cloudflare Workers Container entry point (`wrangler.jsonc`,
`cloudflare/worker.js`, and `Dockerfile.cloudflare`). Use a **Workers Builds** project
connected to this repository, not a static Pages build: the Flask app must run as a
server. Cloudflare Containers require the Workers Paid plan. The container image
uses the existing Flask app and Waitress server; a Worker routes browser requests to
the app container. Cloudflare provisions HTTPS for a custom domain attached to that
Worker.

The school database and uploads must use durable storage because container disks are
ephemeral. Before the first deploy, create a reachable PostgreSQL database (the
connection URL is stored as a Worker secret) and an R2 bucket for student photos and
event images. Create R2 S3 credentials with read/write access scoped to that bucket.
The container mounts the bucket at `static/uploads` using TigrisFS. R2 FUSE behaves
like a filesystem for this app but does not provide full POSIX filesystem semantics;
keep database records in PostgreSQL, not in the container filesystem. Set up regular
database backups.

In Workers Builds, use the repository root, install command `npm install`, and deploy
command `npx wrangler deploy`. Add these Worker secrets before exposing the school
site: `DATABASE_URL`, `SECRET_KEY`, `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`,
`AWS_ACCESS_KEY_ID`, and `AWS_SECRET_ACCESS_KEY`. `DATABASE_URL` should be a
PostgreSQL SQLAlchemy URL such as
`postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require`; URL-encode
special characters in its username and password. Set optional Worker variables
`SCHOOL_LAT`, `SCHOOL_LNG`, and `SCHOOL_RADIUS_M` to the school's actual location.
The first request starts the container; the first Cloudflare deploy can take several
minutes to provision it. Check Workers & Pages → Containers logs if startup fails.

After deployment, attach a custom domain such as `mis.example.org.uk` under the
Worker's Domains & Routes settings. The domain's DNS zone must be active in
Cloudflare. Add secrets through Cloudflare's Worker secrets interface; never put
real secrets in GitHub, `wrangler.jsonc`, or the checked-in `.dev.vars.example`.
