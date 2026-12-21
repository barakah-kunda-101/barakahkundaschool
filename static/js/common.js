/* =========================================================
   BARAKAH KUNDA SCHOOL - BKS MIS
   CLEAN LIGHT PROFESSIONAL DESIGN
   ========================================================= */

/* 1. DESIGN TOKENS */
:root {
  --bg-main: #f7f9f7;
  --bg-card: #ffffff;
  --bg-soft: #f1f5f1;
  --bg-hover: #f5f8f5;

  --green: #285b49;
  --green-dark: #1d4638;
  --green-soft: #eaf2ed;

  --gold: #b99a59;
  --gold-soft: #f7f3e9;

  --text-main: #293630;
  --text-muted: #748078;
  --text-light: #ffffff;

  --border: #e3e9e4;
  --border-strong: #d5dfd7;

  --success: #397653;
  --success-bg: #edf6ef;
  --warning: #9b762d;
  --warning-bg: #faf5e9;
  --danger: #b64b4b;
  --danger-bg: #fbefef;
  --info: #49758a;
  --info-bg: #edf4f7;

  --shadow: 0 2px 10px rgba(30, 55, 42, .045);
  --shadow-hover: 0 5px 16px rgba(30, 55, 42, .08);

  --radius: 10px;
  --radius-small: 7px;
  --radius-large: 14px;
}

/* 2. RESET AND GLOBAL */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  font-family: "Segoe UI", Arial, sans-serif;
}

html {
  min-height: 100%;
  scroll-behavior: smooth;
}

body {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  height: 100vh;
  overflow: hidden;
  background: var(--bg-main);
  color: var(--text-main);
  font-size: 14px;
  line-height: 1.55;
}

button,
input,
select,
textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

a {
  color: var(--green);
  text-decoration: none;
  transition: color .18s ease;
}

a:hover {
  color: var(--green-dark);
}

h1, h2, h3, h4, h5 {
  color: var(--text-main);
  font-weight: 650;
  line-height: 1.3;
}

h1 { font-size: 26px; }
h2 { font-size: 23px; }
h3 { font-size: 18px; }
h4 { font-size: 15px; }

p {
  line-height: 1.65;
}

.role-desc {
  color: var(--text-muted);
  margin-bottom: 12px;
}

/* 3. TOP NAVIGATION */
.topbar {
  min-height: 64px;
  height: auto;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 9px 22px;
  background: #ffffff;
  color: var(--text-main);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 1px 4px rgba(0,0,0,.025);
  position: relative;
  z-index: 100;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.brand-logo {
  width: 43px;
  height: 43px;
  display: block;
  flex-shrink: 0;
  object-fit: cover;
  border-radius: 50%;
  background: #fff;
  border: 1px solid var(--border);
}

.topbar-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  color: var(--text-muted);
  font-size: 13px;
}

.topbar-right button {
  min-height: 35px;
  padding: 7px 12px;
  background: var(--bg-soft);
  color: var(--text-main);
  border: 1px solid var(--border);
  border-radius: var(--radius-small);
  font-size: 12px;
}

.topbar-right button:hover {
  background: var(--green-soft);
  border-color: var(--border-strong);
}

#current-username {
  color: var(--text-main);
  font-weight: 600;
  font-size: 13px;
}

/* 4. TOP NAVIGATION DROPDOWNS */
.nav-item {
  position: relative;
  display: inline-block;
  cursor: pointer;
  color: var(--text-muted);
  padding: 10px;
  border-radius: var(--radius-small);
  transition: background .18s ease, color .18s ease;
}

.nav-item:hover {
  background: var(--bg-soft);
  color: var(--green);
}

.dropdown-content {
  display: none;
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  min-width: 190px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: 0 8px 24px rgba(0,0,0,.09);
  overflow: hidden;
  z-index: 1000;
}

.nav-item:hover .dropdown-content,
.nav-item:focus-within .dropdown-content {
  display: block;
}

.dropdown-content a {
  display: block;
  padding: 10px 13px;
  color: var(--text-main);
  border-bottom: 1px solid var(--border);
  font-size: 13px;
}

.dropdown-content a:last-child {
  border-bottom: 0;
}

.dropdown-content a:hover {
  background: var(--bg-soft);
  color: var(--green);
}

/* 5. SEARCH */
.search-box {
  position: relative;
  width: 100%;
  max-width: 390px;
}

.search-box input {
  width: 100%;
  min-height: 39px;
  padding: 9px 13px;
  background: var(--bg-main);
  border: 1px solid var(--border);
  border-radius: 8px;
  outline: none;
}

.search-box input:focus {
  background: #fff;
}

.search-results {
  display: none;
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  max-height: 420px;
  overflow-y: auto;
  background: #fff;
  color: var(--text-main);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-hover);
  z-index: 1500;
}

.search-results.open {
  display: block;
}

.search-results .grp {
  padding: 8px 12px;
  background: var(--bg-soft);
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 700;
}

.search-results .hit {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  cursor: pointer;
  border-bottom: 1px solid var(--border);
}

.search-results .hit:hover {
  background: var(--bg-hover);
}

.search-results .none {
  padding: 13px;
  color: var(--text-muted);
}

.hit small {
  display: block;
  color: var(--text-muted);
  font-size: 11px;
}

/* 6. MAIN APPLICATION LAYOUT */
.app-container {
  display: flex;
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow: hidden;
}

/* 7. SIDEBAR */
.sidebar {
  width: 230px;
  min-width: 230px;
  min-height: 100%;
  padding: 20px 12px;
  overflow-y: auto;
  overflow-x: hidden;
  flex-shrink: 0;
  background: #ffffff;
  border-right: 1px solid var(--border);
}

.sidebar .nav-btn {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 41px;
  padding: 10px 13px;
  margin-bottom: 5px;
  text-align: left;
  color: #65736a;
  background: transparent;
  border: 0;
  border-radius: 8px;
  text-decoration: none;
  font-size: 13px;
  font-weight: 500;
  transition: background .18s ease, color .18s ease;
}

.sidebar .nav-btn:hover {
  background: var(--bg-soft);
  color: var(--green);
}

.sidebar .nav-btn.active {
  background: var(--green-soft);
  color: var(--green-dark);
  font-weight: 700;
  border-left: 3px solid var(--green);
  padding-left: 10px;
}

/* 8. MAIN CONTENT */
.main-content {
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: 25px;
  overflow-y: auto;
  background: var(--bg-main);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.role-section {
  width: 100%;
  max-width: 1600px;
  margin: 0 auto;
}

.role-section > h2 {
  margin-bottom: 15px;
  font-size: clamp(21px, 2vw, 27px);
  font-weight: 700;
  letter-spacing: -.4px;
}

/* 9. CARDS */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  margin-top: 14px;
}

.card,
.metric-card,
.child-card {
  min-width: 0;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.card {
  padding: 20px;
}

.card:hover,
.metric-card:hover,
.child-card:hover {
  box-shadow: var(--shadow-hover);
}

.card h3 {
  margin-bottom: 12px;
}

.card p {
  color: var(--text-muted);
}

.card button {
  margin-top: 10px;
  margin-right: 6px;
  padding: 8px 13px;
  background: var(--green);
  color: #fff;
  border: 1px solid var(--green);
  border-radius: 7px;
  font-weight: 600;
}

.card button:hover {
  background: var(--green-dark);
}

/* 10. DASHBOARD ANALYTICS */
.analytics-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: start;
  gap: 16px;
}

.analytics-column {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 16px;
}

.metric-card {
  overflow: hidden;
}

.metric-header {
  padding: 12px 15px;
  background: var(--bg-soft);
  color: #52645a;
  text-align: left;
  font-weight: 650;
  font-size: 13px;
  border-bottom: 1px solid var(--border);
}

.metric-body {
  padding: 17px;
}

.metric-number {
  margin: 5px 0 12px;
  color: var(--green);
  font-size: 30px;
  font-weight: 700;
}

.stat-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 11px;
  font-size: 12px;
  color: var(--text-muted);
}

.stat-row > span {
  min-width: 0;
}

.stat-row > div {
  flex-shrink: 0;
}

.progress-bar-bg {
  display: inline-block;
  width: 75px;
  height: 7px;
  overflow: hidden;
  background: #e9eeea;
  border-radius: 10px;
}

.progress-bar-fill {
  height: 100%;
  background: var(--green);
  border-radius: inherit;
}

.merit-badge {
  padding: 9px 12px;
  margin-bottom: 10px;
  background: var(--success-bg);
  color: var(--success);
  border: 1px solid #dcebdd;
  border-radius: 7px;
  text-align: center;
  font-weight: 650;
}

/* 11. FORMS */
form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 440px;
  margin-top: 10px;
}

label {
  color: var(--text-main);
  font-weight: 600;
  font-size: 13px;
}

input:not([type="checkbox"]):not([type="radio"]),
select,
textarea {
  width: 100%;
  max-width: 100%;
  min-height: 39px;
  padding: 9px 11px;
  color: var(--text-main);
  background: #fff;
  border: 1px solid var(--border-strong);
  border-radius: 7px;
  outline: none;
  font-size: 13px;
  transition: border-color .18s ease, box-shadow .18s ease;
}

textarea {
  min-height: 90px;
  resize: vertical;
}

input:focus,
select:focus,
textarea:focus {
  border-color: var(--green);
  box-shadow: 0 0 0 3px rgba(40,91,73,.09);
}

input::placeholder,
textarea::placeholder {
  color: #a0aaa3;
}

input[type="checkbox"],
input[type="radio"] {
  accent-color: var(--green);
}

/* 12. BUTTONS */
button,
.btn,
input[type="submit"] {
  border-radius: 7px;
  transition: background .18s ease, border-color .18s ease;
}

form button,
.btn-primary,
.btn-accent,
.inline-controls button,
.role-section > button {
  align-self: flex-start;
  padding: 9px 15px;
  background: var(--green);
  color: #fff;
  border: 1px solid var(--green);
  font-weight: 600;
}

form button:hover,
.btn-primary:hover,
.btn-accent:hover,
.inline-controls button:hover,
.role-section > button:hover {
  background: var(--green-dark);
  color: #fff;
}

.btn-secondary {
  padding: 8px 13px;
  background: #f0f3f0;
  color: var(--text-main);
  border: 1px solid var(--border);
}

.btn-secondary:hover {
  background: #e7ede8;
}

.btn-danger {
  padding: 5px 9px;
  background: var(--danger-bg) !important;
  color: var(--danger) !important;
  border: 1px solid #f0dada;
  border-radius: 6px;
  font-size: 11px;
}

.btn-danger:hover {
  background: #f5e1e1 !important;
}

/* 13. WIDE FORMS */
form.wide-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px;
  max-width: 760px;
}

form.wide-form .full {
  grid-column: 1 / -1;
}

form.wide-form label {
  display: block;
  margin-bottom: 5px;
  color: var(--text-muted);
  font-size: 12px;
}

form.wide-form input,
form.wide-form select,
form.wide-form textarea {
  width: 100%;
}

/* 14. INLINE CONTROLS */
.inline-controls {
  display: flex;
  align-items: end;
  flex-wrap: wrap;
  gap: 10px;
  margin: 12px 0;
}

.inline-controls label {
  display: block;
  margin-bottom: 4px;
  color: var(--text-muted);
  font-size: 12px;
}

.inline-controls select,
.inline-controls input {
  min-height: 37px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
}

/* 15. TABLES */
.table-wrap {
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

table,
.data-table {
  width: 100%;
  max-width: 100%;
  margin-top: 10px;
  border-collapse: collapse;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}

.data-table th,
table th {
  padding: 11px 12px;
  background: #f2f5f2;
  color: #52645a;
  text-align: left;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  border-bottom: 1px solid var(--border);
}

.data-table td,
table td {
  padding: 10px 12px;
  color: var(--text-main);
  border-bottom: 1px solid #edf0ed;
  vertical-align: middle;
  font-size: 13px;
}

.data-table tbody tr:hover,
table tbody tr:hover {
  background: #f8faf8;
}

.data-table tr:last-child td,
table tr:last-child td {
  border-bottom: 0;
}

.data-table tr.clickable {
  cursor: pointer;
}

.data-table tr.clickable:hover {
  background: var(--green-soft);
}

/* 16. BADGES AND STATUS */
.badge {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 650;
  white-space: nowrap;
}

.b-present,
.b-positive,
.b-on {
  background: var(--success-bg);
  color: var(--success);
}

.b-late,
.b-authorized_absent {
  background: var(--warning-bg);
  color: var(--warning);
}

.b-unauthorized_absent,
.b-negative,
.b-off {
  background: var(--danger-bg);
  color: var(--danger);
}

.b-na {
  background: #f0f2f0;
  color: #727b74;
}

/* 17. TABS */
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 14px 0;
  border-bottom: 1px solid var(--border);
}

.tab-btn {
  padding: 10px 14px;
  margin-bottom: -1px;
  background: transparent;
  color: var(--text-muted);
  border: 0;
  border-bottom: 2px solid transparent;
  border-radius: 0;
  cursor: pointer;
  font-size: 13px;
}

.tab-btn:hover {
  color: var(--green);
  background: var(--bg-soft);
}

.tab-btn.active {
  color: var(--green);
  border-bottom-color: var(--green);
  font-weight: 700;
}

.tab-panel {
  display: none;
}

.tab-panel.active {
  display: block;
}

/* 18. MODALS */
.modal {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 2000;
  width: 100%;
  height: 100%;
  padding: 15px;
  background: rgba(22, 37, 29, .38);
  justify-content: center;
  align-items: center;
}

.modal.open {
  display: flex;
}

.modal-content {
  width: 450px;
  max-width: 96%;
  max-height: 90vh;
  overflow-y: auto;
  padding: 22px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius-large);
  box-shadow: 0 15px 45px rgba(0,0,0,.15);
}

.modal-content.wide {
  width: 700px;
}

.modal-content h3 {
  margin-bottom: 15px;
}

.form-group {
  margin-bottom: 13px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 16px;
}

.btn {
  padding: 8px 13px;
  border: 1px solid transparent;
}

/* 19. LOGIN PAGE */
.login-page-body {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  height: 100vh;
  padding: 20px;
  overflow-y: auto;
  background: #f2f5f2;
}

.login-box {
  width: 380px;
  max-width: 100%;
  padding: 30px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 13px;
  box-shadow: 0 8px 30px rgba(30,55,42,.07);
}

.login-box h2 {
  margin-bottom: 17px;
  text-align: center;
  color: var(--green-dark);
}

.login-logo {
  display: block;
  width: 160px;
  height: 165px;
  margin: 0 auto 18px;
  object-fit: contain;
}

.login-box form {
  max-width: none;
}

.login-box form button {
  width: 100%;
  justify-content: center;
}

.login-toggle {
  margin-top: 13px;
  color: var(--text-muted);
  text-align: center;
  font-size: 12px;
  cursor: pointer;
}

.login-toggle:hover {
  color: var(--green);
}

.login-error {
  min-height: 16px;
  color: var(--danger);
  font-size: 12px;
}

/* 20. AVATARS AND IMAGES */
.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  object-fit: cover;
  background: var(--bg-soft);
  border-radius: 50%;
  color: var(--green);
  font-weight: 700;
}

.avatar.lg {
  width: 96px;
  height: 96px;
  border-radius: 9px;
  font-size: 30px;
}

.thumb {
  width: 34px;
  height: 34px;
  object-fit: cover;
  vertical-align: middle;
  background: var(--bg-soft);
  border-radius: 6px;
}

.photo-preview {
  display: none;
  width: 96px;
  height: 110px;
  margin-top: 7px;
  object-fit: cover;
  border: 1px dashed var(--border-strong);
  border-radius: 7px;
}

/* 21. CLOCK WIDGET */
.clock-widget {
  display: flex;
  align-items: center;
  gap: 7px;
}

.clock-widget .clock-state {
  margin-right: 4px;
  color: var(--text-muted);
  font-size: 11px;
}

.topbar-right .btn-clock-in {
  background: var(--success-bg);
  color: var(--success);
  border-color: #d8e9dc;
}

.topbar-right .btn-clock-out {
  background: var(--warning-bg);
  color: var(--warning);
  border-color: #eee3c9;
}

.topbar-right .btn-clock-in:disabled,
.topbar-right .btn-clock-out:disabled {
  opacity: .45;
  cursor: not-allowed;
}

#clock-msg {
  display: none;
  position: fixed;
  top: 75px;
  right: 15px;
  z-index: 3000;
  max-width: 340px;
  padding: 11px 15px;
  color: #fff;
  border-radius: 8px;
  box-shadow: var(--shadow-hover);
  font-size: 12px;
}

#clock-msg.ok {
  display: block;
  background: var(--success);
}

#clock-msg.err {
  display: block;
  background: var(--danger);
}

/* 22. MESSAGES AND FEEDBACK */
.msg {
  min-height: 16px;
  margin-top: 8px;
  font-size: 12px;
}

.msg.ok { color: var(--success); }
.msg.err { color: var(--danger); }

.unread-dot {
  margin-left: 6px;
  padding: 2px 6px;
  background: var(--danger);
  color: #fff;
  border-radius: 20px;
  font-size: 11px;
}

/* 23. STUDENT SEARCH */
.overview-search {
  position: relative;
  width: 100%;
  max-width: 520px;
  margin: 12px 0 18px;
}

.overview-search input {
  width: 100%;
  min-height: 42px;
  padding: 10px 14px;
}

.overview-search .search-results {
  top: 100%;
  width: 100%;
}

#student-analysis-card {
  margin: 16px 0 20px;
}

#student-analysis-results .hit {
  width: 100%;
  background: #fff;
  border: 0;
  text-align: left;
}

#student-analysis-output h4 {
  margin: 15px 0 8px;
}

/* 24. PARENT PORTAL */
.child-card {
  padding: 18px;
  margin-bottom: 16px;
}

.stat-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 10px;
  margin: 12px 0;
}

.tile {
  padding: 12px;
  background: var(--bg-soft);
  border: 1px solid var(--border);
  border-radius: 8px;
  text-align: center;
}

.tile b {
  display: block;
  color: var(--green);
  font-size: 22px;
}

/* 25. DETAIL MODAL */
.detail-head {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 14px;
}

.detail-grid {
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 8px 13px;
  margin-bottom: 13px;
}

.detail-grid dt {
  color: var(--text-muted);
  font-weight: 650;
}

/* 26. REPORT CARDS AND PRINTING */
.report-card {
  margin: 18px 0;
  padding: 24px;
  background: #fff;
  color: var(--text-main);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.report-card header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--gold);
  text-align: center;
}

.report-card header img {
  width: 68px;
  height: 68px;
  object-fit: contain;
}

.report-card header h2,
.report-card header h3 {
  margin: 4px 0;
}

.report-student-meta,
.report-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
  margin: 17px 0;
}

.report-student-meta > div,
.report-summary > div {
  padding: 10px;
  background: var(--bg-soft);
  border-radius: 6px;
}

.report-student-meta b,
.report-summary b {
  display: block;
  margin-bottom: 5px;
  color: var(--green);
}

.report-subject-table {
  margin-top: 15px;
}

.report-student-picker {
  padding: 12px;
  margin: 14px 0;
  border: 1px solid var(--border);
  border-radius: 7px;
}

.report-student-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 7px 12px;
  max-height: 260px;
  overflow: auto;
}

.report-student-options label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px;
  background: var(--bg-soft);
  border-radius: 5px;
}

.report-term-gpas {
  padding: 10px;
  background: var(--bg-soft);
}

.report-comment {
  margin-top: 17px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 7px;
}

.report-comment textarea {
  width: 100%;
  min-height: 76px;
  margin: 5px 0 8px;
}

.report-comment-text,
.report-comment-print {
  min-height: 52px;
  white-space: pre-wrap;
}

.report-comment-print {
  display: none;
}

.report-signatures {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
  margin: 34px 10px 12px;
}

.report-signatures label {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.signature-input {
  width: 100%;
  min-height: 34px;
  background: #fff;
}

.signature-line {
  display: block;
  width: 100%;
  height: 1px;
  border-top: 1px solid #555;
}

.report-exam-marks {
  margin-bottom: 14px;
}

.exam-subject-list {
  display: grid;
  gap: 6px;
}

.exam-mark-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  background: var(--bg-soft);
  border-radius: 5px;
}

.exam-score-cell {
  min-width: 105px;
  text-align: center;
}

.mark-score-input {
  width: 74px;
  min-height: 32px;
  padding: 4px;
  background: #fff;
  border: 1px solid var(--border-strong);
  border-radius: 5px;
  color: var(--text-main);
  font-weight: 650;
  text-align: center;
}

.exam-score-cell small {
  display: block;
  min-height: 16px;
  color: var(--text-muted);
}

.exam-mark-actions {
  display: flex;
  justify-content: center;
  gap: 5px;
  margin-top: 5px;
}

.exam-mark-actions button {
  padding: 4px 8px;
}
.mark-record-edit-row { display: grid; justify-items: center; gap: 3px; min-width: 135px; padding: 5px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-card); }
.mark-record-edit-row .exam-mark-actions { flex-wrap: wrap; }
.attendance-confirm-options { display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px; min-width: 340px; margin-top: 8px; }
.attendance-confirm-option { display: grid; align-content: start; gap: 5px; min-width: 160px; max-width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: 7px; background: var(--bg-card); }
.attendance-confirm-option > b { color: var(--green-dark); }
.attendance-confirm-option select { max-width: 100%; }
.attendance-confirm-option > span { display: flex; flex-wrap: wrap; gap: 5px; }

.report-card footer {
  margin-top: 18px;
  padding-top: 9px;
  border-top: 1px solid var(--border);
  color: var(--text-muted);
  text-align: center;
  font-size: 12px;
}

/* 27. TABLET */
@media (max-width: 1100px) {
  .topbar {
    gap: 12px;
    padding: 9px 15px;
  }

  .sidebar {
    width: 205px;
    min-width: 205px;
  }

  .main-content {
    padding: 19px;
  }

  .analytics-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* 28. MOBILE */
@media (max-width: 760px) {
  body {
    height: auto;
    min-height: 100vh;
    overflow-x: hidden;
    overflow-y: auto;
  }

  .topbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 9px;
    padding: 10px 12px;
  }

  .topbar-left {
    flex: 1 1 130px;
  }

  .topbar-right {
    flex: 1 1 100%;
    justify-content: space-between;
    gap: 7px;
  }

  .topbar .search-box {
    order: 3;
    flex: 1 1 100%;
    max-width: none;
  }

  .app-container {
    display: flex;
    flex-direction: column;
    min-height: calc(100vh - 100px);
    overflow: visible;
  }

  .sidebar {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
    width: 100%;
    min-width: 0;
    height: auto;
    min-height: 0;
    padding: 9px 11px;
    overflow-x: auto;
    overflow-y: hidden;
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }

  .sidebar .nav-btn {
    flex: 0 0 auto;
    width: auto;
    min-height: 37px;
    margin: 0;
    padding: 8px 12px;
    white-space: nowrap;
    font-size: 12px;
  }

  .sidebar .nav-btn.active {
    border-left: 0;
    padding-left: 12px;
  }

  .main-content {
    width: 100%;
    min-height: 0;
    padding: 15px 13px;
    overflow: visible;
  }

  .analytics-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 13px;
  }

  .analytics-column {
    gap: 13px;
  }

  .card-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  form.wide-form {
    grid-template-columns: 1fr;
  }

  form.wide-form .full {
    grid-column: auto;
  }

  .table-wrap {
    overflow-x: auto;
  }

  .data-table {
    min-width: 600px;
  }

  .modal-content {
    width: 96%;
    padding: 16px;
  }

  .detail-grid {
    grid-template-columns: 1fr;
    gap: 4px;
  }

  .report-signatures {
    gap: 20px;
  }
}

/* 29. SMALL PHONES */
@media (max-width: 420px) {
  body {
    font-size: 13px;
  }

  .topbar {
    padding: 9px;
  }

  .brand-logo {
    width: 37px;
    height: 37px;
  }

  .main-content {
    padding: 12px 10px;
  }

  .role-section > h2 {
    font-size: 21px;
  }

  .card {
    padding: 15px;
  }

  .metric-body {
    padding: 14px;
  }

  .metric-number {
    font-size: 27px;
  }

  .stat-row {
    font-size: 11px;
  }

  .progress-bar-bg {
    width: 60px;
  }

  .login-box {
    padding: 21px;
  }

  .report-card {
    padding: 13px;
  }

  .report-card header {
    flex-direction: column;
  }

  .report-signatures {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}

/* 30. ACCESSIBILITY */
button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--green);
  outline-offset: 2px;
}

button:disabled {
  opacity: .55;
  cursor: not-allowed;
}

/* 31. PRINT */
@media print {
  body {
    display: block;
    height: auto;
    min-height: 0;
    overflow: visible;
    background: #fff;
  }

  .topbar,
  .sidebar,
  .role-section > h2,
  .role-section > .role-desc,
  .role-section > .tabs,
  #report-card-controls,
  #report-card-message,
  .report-student-picker {
    display: none !important;
  }

  .app-container,
  .main-content {
    display: block;
    overflow: visible;
    padding: 0;
  }

  #tab-report-cards {
    display: block !important;
  }

  #tab-report-cards > h3,
  #tab-report-cards > p {
    display: none;
  }

  .report-card {
    page-break-after: always;
    break-after: page;
    min-height: 94vh;
    margin: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .report-card:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  .exam-mark-actions,
  .report-actions,
  .report-comment button {
    display: none !important;
  }

  .report-comment textarea {
    display: none !important;
  }

  .report-comment-print {
    display: block;
  }

  .signature-input {
    padding: 4px 0;
    background: transparent;
    border: 0;
    border-radius: 0;
  }

  .signature-line {
    border-top: 1px solid #333;
  }
}


/* =========================================================
   BKS MIS — PAGE-SPECIFIC ENTERPRISE STYLING
   ADDITIONAL STYLES FOR REDESIGNED TEMPLATES
   ========================================================= */

/* 1. SHARED PAGE HEADERS */

.office-page-header,
.academics-header,
.hr-page-header,
.management-page-header,
.messages-page-header,
.parent-page-header,
.allocations-page-header,
.teacher-page-header,
.overview-premium-header,
.payslips-page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 23px 25px;
  margin-bottom: 20px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius-large);
  box-shadow: var(--shadow);
}

.office-eyebrow,
.academics-eyebrow,
.hr-eyebrow,
.management-eyebrow,
.messages-eyebrow,
.parent-eyebrow,
.allocations-eyebrow,
.teacher-eyebrow,
.overview-eyebrow,
.payslips-eyebrow,
.password-eyebrow {
  display: block;
  margin-bottom: 7px;
  color: var(--green);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 1.2px;
}

.office-page-header h2,
.academics-header h2,
.hr-page-header h2,
.management-page-header h2,
.messages-page-header h2,
.parent-page-header h2,
.allocations-page-header h2,
.teacher-page-header h2,
.overview-premium-header h2,
.payslips-page-header h2 {
  margin: 0 0 7px;
  color: var(--green-dark);
}

.office-page-header .role-desc,
.academics-header .role-desc,
.hr-page-header .role-desc,
.management-page-header .role-desc,
.messages-page-header .role-desc,
.parent-page-header .role-desc,
.allocations-page-header .role-desc,
.teacher-page-header .role-desc {
  max-width: 760px;
  margin: 0;
}

.office-header-icon,
.academics-header-icon,
.hr-header-icon,
.management-header-icon,
.messages-header-icon,
.parent-header-icon,
.allocations-header-icon,
.teacher-header-icon,
.overview-header-icon,
.payslips-header-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 55px;
  height: 55px;
  flex-shrink: 0;
  color: var(--green);
  background: var(--green-soft);
  border: 1px solid #dce9df;
  border-radius: 12px;
  font-size: 25px;
}

/* 2. SHARED SECTION HEADINGS */

.office-section-header,
.academic-section-heading,
.hr-section-heading,
.management-section-heading,
.messages-section-heading,
.parent-section-heading,
.allocations-section-heading,
.teacher-section-heading,
.payslips-section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin: 24px 0 14px;
}

.office-section-header h3,
.academic-section-heading h3,
.hr-section-heading h3,
.management-section-heading h3,
.messages-section-heading h3,
.parent-section-heading h3,
.allocations-section-heading h3,
.teacher-section-heading h3,
.payslips-section-heading h3 {
  margin: 0 0 5px;
  color: var(--green-dark);
}

.office-section-header p,
.academic-section-heading p,
.hr-section-heading p,
.management-section-heading p,
.messages-section-heading p,
.parent-section-heading p,
.allocations-section-heading p,
.teacher-section-heading p,
.payslips-section-heading p {
  color: var(--text-muted);
  font-size: 12px;
}

.office-section-label,
.academic-section-label,
.hr-section-label,
.management-section-label,
.messages-section-label,
.parent-section-label,
.allocations-section-label,
.teacher-section-label,
.payslips-section-label {
  display: block;
  margin-bottom: 5px;
  color: var(--green);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: .9px;
  text-transform: uppercase;
}

.office-section-icon,
.academic-section-icon,
.hr-section-icon,
.management-card-icon,
.messages-section-icon,
.parent-section-icon,
.allocations-section-icon,
.teacher-section-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 39px;
  height: 39px;
  flex-shrink: 0;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 9px;
  font-size: 18px;
}

/* 3. SHARED FORM AND RECORD CARDS */

.office-form-section,
.academic-form-card,
.academic-record-section,
.hr-filter-card,
.hr-form-card,
.hr-record-section,
.management-feature-card,
.management-overview-section,
.management-records-section,
.messages-compose-card,
.messages-broadcast-card,
.messages-folders-section,
.allocations-form-card,
.allocations-record-card,
.teacher-tool-card,
.teacher-record-card,
.parent-welcome-card,
.payslips-information-card,
.payslips-record-section,
.overview-premium-card,
.overview-merit-card {
  min-width: 0;
  margin-bottom: 17px;
  padding: 21px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.office-form-section-heading,
.academic-card-heading,
.hr-form-heading,
.allocations-card-heading,
.teacher-card-heading,
.teacher-record-heading,
.allocations-record-intro,
.messages-folder-heading,
.management-card-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.office-form-section-heading h3,
.academic-card-heading h4,
.hr-form-heading h4,
.allocations-card-heading h4,
.teacher-card-heading h4,
.teacher-record-heading h4,
.allocations-record-intro h4,
.messages-folder-heading h4 {
  margin: 0 0 4px;
}

.office-form-section-heading p,
.academic-card-heading p,
.hr-form-heading p,
.allocations-card-heading p,
.teacher-card-heading p,
.teacher-record-heading p,
.allocations-record-intro p {
  color: var(--text-muted);
  font-size: 12px;
}

.office-form-number,
.academic-form-step,
.hr-form-number,
.allocations-step-number {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 33px;
  height: 33px;
  flex-shrink: 0;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 8px;
  font-size: 12px;
  font-weight: 750;
}

.office-form-actions,
.academic-form-actions,
.hr-form-actions,
.allocations-form-actions,
.teacher-form-actions,
.teacher-record-actions,
.management-form-actions,
.messages-form-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 8px;
}

.office-form-actions button,
.academic-form-actions button,
.hr-form-actions button,
.allocations-form-actions button,
.teacher-form-actions button,
.teacher-record-actions button,
.management-form-actions button,
.messages-form-actions button {
  margin-top: 0;
}

.office-field-help,
.hr-field-help {
  display: block;
  margin-top: 5px;
  color: var(--text-muted);
  font-size: 11px;
}

/* 4. OFFICE / STUDENT RECORDS */

.office-page,
.academics-page,
.hr-page,
.management-page,
.messages-page,
.parent-page,
.allocations-page,
.teacher-page,
.overview-page,
.my-payslips-page {
  width: 100%;
}

.office-tabs,
.academics-tabs,
.hr-tabs,
.management-tabs,
.teacher-tabs {
  gap: 5px;
  margin: 15px 0 20px;
}

.office-tabs .tab-btn,
.academics-tabs .tab-btn,
.hr-tabs .tab-btn,
.management-tabs .tab-btn,
.teacher-tabs .tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.office-tab-icon,
.hr-tab-icon,
.teacher-tab-icon {
  color: var(--green);
  font-size: 14px;
}

.office-photo-upload {
  padding: 15px;
  background: var(--bg-soft);
  border: 1px dashed var(--border-strong);
  border-radius: 8px;
}

.office-photo-upload-inner {
  display: flex;
  align-items: center;
  gap: 12px;
}

.office-photo-icon,
.office-record-icon,
.office-notice-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 8px;
}

.office-records-section,
.office-table-wrap {
  min-width: 0;
}

.office-table-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.office-notice,
.hr-directory-notice,
.hr-document-notice,
.teacher-allocation-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 15px;
  margin-bottom: 15px;
  background: var(--info-bg);
  color: var(--info);
  border: 1px solid #dce9ee;
  border-radius: 8px;
}

.office-pending-label {
  color: var(--warning);
  font-size: 11px;
  font-weight: 700;
}

/* 5. ACADEMICS AND TIMETABLE */

.academic-form-card form,
.academic-setup-card form {
  max-width: none;
}

.academic-setup-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.academic-setup-card {
  min-width: 0;
  padding: 19px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.academic-calendar-form {
  max-width: 100%;
}

.academic-checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.academic-checkbox-label input {
  width: auto;
}

.academic-info-notice {
  padding: 13px 15px;
  margin: 12px 0;
  color: var(--info);
  background: var(--info-bg);
  border: 1px solid #dce9ee;
  border-radius: 8px;
  font-size: 12px;
}

.academic-toolbar {
  display: flex;
  align-items: end;
  flex-wrap: wrap;
  gap: 10px;
  margin: 12px 0;
}

.academic-secondary-button,
.hr-secondary-button,
.management-secondary-button,
.teacher-secondary-button {
  padding: 9px 13px;
  color: var(--green-dark);
  background: var(--green-soft);
  border: 1px solid #dce9df;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 650;
}

.academic-secondary-button:hover,
.hr-secondary-button:hover,
.management-secondary-button:hover,
.teacher-secondary-button:hover {
  background: #dfece3;
}

/* 6. HR MANAGEMENT */

.hr-filter-heading {
  margin-bottom: 12px;
}

.hr-attendance-filters {
  display: flex;
  align-items: end;
  flex-wrap: wrap;
  gap: 12px;
}

.hr-attendance-filters > div {
  min-width: 160px;
}

.hr-form-card form,
.hr-filter-card form {
  max-width: none;
}

.hr-payslip-form {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.hr-form-section {
  grid-column: 1 / -1;
  padding: 15px;
  background: #fafbfa;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.hr-document-form {
  max-width: 100%;
}

/* 7. MANAGEMENT */

.management-feature-card form {
  max-width: none;
}

.management-feature-card > h3 {
  margin-bottom: 12px;
}

.management-form {
  max-width: 100%;
}

.management-action-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 12px;
}

.management-settings-list {
  display: grid;
  gap: 10px;
}

.management-setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 12px 14px;
  background: #fafbfa;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.management-setting input {
  flex-shrink: 0;
}

.management-gps-toggle {
  display: flex;
  align-items: center;
  gap: 9px;
}

.management-gps-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.management-table-heading,
.management-subtable-heading {
  margin: 17px 0 10px;
}

.management-filter-card {
  padding: 15px;
  margin-bottom: 15px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 8px;
}

/* 8. MESSAGES */

.messages-compose-form {
  max-width: 100%;
}

.messages-form-field {
  min-width: 0;
}

.messages-folders-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px;
}

.messages-folder-card {
  min-width: 0;
  padding: 17px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 9px;
}

.messages-folder-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 37px;
  height: 37px;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 8px;
}

.messages-list {
  min-width: 0;
}

.messages-list > * {
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}

/* 9. PARENT PORTAL */

.parent-welcome-card {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  padding: 22px;
  background: #fff;
}

.parent-welcome-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 10px;
  font-size: 21px;
}

.parent-welcome-card h3 {
  margin-bottom: 5px;
}

.parent-welcome-card p {
  color: var(--text-muted);
  font-size: 13px;
}

.parent-children-section,
.parent-calendar-section {
  margin-top: 25px;
}

.parent-children-container,
.parent-calendar-list {
  min-width: 0;
}

.parent-children-container .child-card {
  margin-bottom: 15px;
}

/* 10. TEACHER ALLOCATIONS */

.allocations-form-card form {
  max-width: 100%;
}

.allocations-form {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.allocations-form .full {
  grid-column: 1 / -1;
}

.allocations-dynamic-list {
  min-width: 0;
  width: 100%;
}

.allocations-dynamic-list > * {
  min-width: 0;
}

.allocations-record-intro {
  align-items: flex-start;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border);
}

.allocations-record-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 8px;
}

/* 11. TEACHER PORTAL */

.teacher-duty-card {
  padding: 17px 20px;
  margin-bottom: 18px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.teacher-duty-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.teacher-duty-heading h3 {
  margin: 0;
}

.teacher-duty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 39px;
  height: 39px;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 8px;
  font-size: 18px;
}

.teacher-tool-card form {
  max-width: 100%;
}

.teacher-report-controls,
.teacher-attendance-controls {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: end;
}

.teacher-report-controls > div,
.teacher-attendance-controls > div {
  min-width: 0;
}

.teacher-action-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin: 15px 0;
  padding-top: 13px;
  border-top: 1px solid var(--border);
}

.teacher-toolbar-label {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 650;
}

.teacher-button-group {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.teacher-button-group button {
  margin: 0;
}

.teacher-record-heading {
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.teacher-record-heading h4 {
  margin-bottom: 4px;
}

.teacher-record-actions {
  padding-top: 13px;
  border-top: 1px solid var(--border);
}

.teacher-misconduct-fields {
  padding: 16px;
  background: #fafbfa;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.teacher-report-heading {
  margin: 12px 0;
}

/* 12. OVERVIEW DASHBOARD */

.overview-premium-header {
  align-items: flex-start;
}

.overview-premium-card {
  padding: 19px;
}

.overview-section-label {
  display: block;
  margin-bottom: 6px;
  color: var(--green);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: .9px;
  text-transform: uppercase;
}

.overview-panel-icon,
.overview-metric-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 9px;
}

.overview-analysis-search {
  position: relative;
  max-width: 600px;
  margin: 12px 0;
}

.overview-analysis-output {
  min-width: 0;
  margin-top: 14px;
}

.overview-metric-card {
  min-width: 0;
  padding: 17px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.overview-metric-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.overview-metric-caption {
  color: var(--text-muted);
  font-size: 11px;
}

.overview-behaviour-item {
  padding: 11px 13px;
  margin-bottom: 8px;
  background: var(--bg-soft);
  border: 1px solid var(--border);
  border-radius: 7px;
}

.overview-merit-card {
  background: #fff;
}

.overview-merit-description {
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.6;
}

/* 13. MY PAYSLIPS */

.payslips-information-card {
  display: flex;
  align-items: flex-start;
  gap: 13px;
}

.payslips-information-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 9px;
}

.payslips-record-section {
  min-width: 0;
}

.my-payslips-page .table-wrap {
  margin-top: 12px;
}

/* 14. LOGIN PAGE */

.bks-login-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 30px 16px;
  background: #f3f6f3;
}

.bks-login-box,
.password-box {
  width: 100%;
  max-width: 440px;
  padding: 32px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: 0 8px 30px rgba(30,55,42,.07);
}

.login-branding,
.password-branding {
  text-align: center;
  margin-bottom: 22px;
}

.login-brand-label,
.password-brand-label {
  display: block;
  color: var(--green-dark);
  font-size: 17px;
  font-weight: 750;
}

.login-brand-subtitle,
.password-brand-subtitle {
  color: var(--text-muted);
  font-size: 11px;
}

.login-heading,
.password-heading {
  margin-bottom: 18px;
  text-align: center;
}

.login-heading h2,
.password-heading h2 {
  color: var(--green-dark);
}

.login-information,
.password-notice {
  padding: 12px 14px;
  margin-bottom: 17px;
  background: var(--info-bg);
  color: var(--info);
  border: 1px solid #dce9ee;
  border-radius: 8px;
  font-size: 12px;
}

.bks-login-form,
.bks-register-form,
.password-form {
  max-width: none;
}

.login-field-group,
.password-field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bks-login-button,
.password-submit-button {
  width: 100%;
  justify-content: center;
  margin-top: 7px;
}

.login-field-help {
  color: var(--text-muted);
  font-size: 11px;
}

.login-security-note,
.password-security-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 18px;
  color: var(--text-muted);
  font-size: 11px;
  text-align: center;
}

.login-security-icon,
.password-heading-icon {
  color: var(--green);
}

.login-page-footer,
.password-page-footer {
  margin-top: 20px;
  color: var(--text-muted);
  text-align: center;
  font-size: 11px;
}

.login-box .login-page-footer {
  margin-top: 20px;
}

/* 15. PASSWORD PAGE */

.password-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 25px 15px;
  background: #f3f6f3;
}

.password-box {
  max-width: 460px;
}

.password-heading-icon {
  display: block;
  margin-bottom: 9px;
  font-size: 25px;
}

.password-notice {
  background: var(--warning-bg);
  color: var(--warning);
  border-color: #eee3c9;
}

.password-message {
  min-height: 18px;
  margin-top: 10px;
}

/* 16. BASE TEMPLATE ADDITIONS */

.main-content-inner {
  width: 100%;
  max-width: 1700px;
  margin: 0 auto;
}

.brand-text {
  min-width: 0;
  color: var(--green-dark);
  font-weight: 700;
}

.reporting-trigger {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dropdown-arrow {
  font-size: 10px;
}

.global-search-icon {
  color: var(--text-muted);
}

.sidebar-heading,
.sidebar-group-label {
  display: block;
  padding: 13px 12px 6px;
  color: #9aa49d;
  font-size: 10px;
  font-weight: 750;
  letter-spacing: .8px;
  text-transform: uppercase;
}

.sidebar-group-label {
  padding-top: 9px;
}

.nav-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 23px;
  flex-shrink: 0;
  margin-right: 7px;
  color: inherit;
}

.sidebar-footer {
  margin-top: 20px;
  padding: 13px 10px;
  border-top: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 11px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 15px;
}

.modal-eyebrow {
  display: block;
  margin-bottom: 4px;
  color: var(--green);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .8px;
}

.modal-close-button {
  width: 32px;
  height: 32px;
  background: var(--bg-soft);
  color: var(--text-main);
  border: 1px solid var(--border);
  border-radius: 7px;
}

/* 17. RESPONSIVE PAGE-SPECIFIC STYLING */

@media (max-width: 900px) {
  .academic-setup-grid,
  .messages-folders-grid {
    grid-template-columns: 1fr;
  }

  .allocations-form {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .management-gps-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .office-page-header,
  .academics-header,
  .hr-page-header,
  .management-page-header,
  .messages-page-header,
  .parent-page-header,
  .allocations-page-header,
  .teacher-page-header,
  .overview-premium-header,
  .payslips-page-header {
    padding: 17px;
    gap: 12px;
  }

  .office-header-icon,
  .academics-header-icon,
  .hr-header-icon,
  .management-header-icon,
  .messages-header-icon,
  .parent-header-icon,
  .allocations-header-icon,
  .teacher-header-icon,
  .overview-header-icon,
  .payslips-header-icon {
    width: 43px;
    height: 43px;
    font-size: 19px;
  }

  .office-form-section,
  .academic-form-card,
  .academic-record-section,
  .hr-filter-card,
  .hr-form-card,
  .hr-record-section,
  .management-feature-card,
  .management-overview-section,
  .management-records-section,
  .messages-compose-card,
  .messages-broadcast-card,
  .messages-folders-section,
  .allocations-form-card,
  .allocations-record-card,
  .teacher-tool-card,
  .teacher-record-card,
  .parent-welcome-card,
  .payslips-information-card,
  .payslips-record-section,
  .overview-premium-card,
  .overview-merit-card {
    padding: 15px;
  }

  .allocations-form,
  .teacher-report-controls,
  .teacher-attendance-controls {
    grid-template-columns: 1fr;
  }

  .allocations-form .full {
    grid-column: auto;
  }

  .management-gps-fields {
    grid-template-columns: 1fr;
  }

  .hr-attendance-filters {
    align-items: stretch;
    flex-direction: column;
  }

  .hr-attendance-filters > div {
    width: 100%;
  }

  .office-section-header,
  .academic-section-heading,
  .hr-section-heading,
  .management-section-heading,
  .messages-section-heading,
  .parent-section-heading,
  .allocations-section-heading,
  .teacher-section-heading,
  .payslips-section-heading {
    align-items: flex-start;
  }

  .teacher-action-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .teacher-button-group {
    width: 100%;
  }

  .teacher-button-group button {
    flex: 1 1 auto;
  }

  .management-setting {
    align-items: flex-start;
  }

  .bks-login-box,
  .password-box {
    padding: 23px 19px;
  }
}

@media (max-width: 420px) {
  .office-page-header,
  .academics-header,
  .hr-page-header,
  .management-page-header,
  .messages-page-header,
  .parent-page-header,
  .allocations-page-header,
  .teacher-page-header,
  .overview-premium-header,
  .payslips-page-header {
    padding: 14px;
  }

  .office-header-icon,
  .academics-header-icon,
  .hr-header-icon,
  .management-header-icon,
  .messages-header-icon,
  .parent-header-icon,
  .allocations-header-icon,
  .teacher-header-icon,
  .overview-header-icon,
  .payslips-header-icon {
    width: 36px;
    height: 36px;
    font-size: 16px;
  }

  .teacher-button-group button {
    padding: 8px 9px;
    font-size: 11px;
  }

  .parent-welcome-card {
    gap: 10px;
  }
}


/* BKS PREMIUM RESPONSIVE NAVIGATION - 2026-11-07
   Desktop: permanent sidebar
   Tablet/mobile: accessible slide-out sidebar
*/

/* ---------- TOP NAVIGATION ---------- */

.topbar {
  min-height: 70px;
  padding: 10px 22px;
  gap: 18px;
  background: #ffffff;
  border-bottom: 1px solid #e4eaf1;
  box-shadow: 0 3px 12px rgba(27, 48, 72, 0.045);
  position: relative;
  z-index: 140;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 15px;
  min-width: 0;
  flex: 0 1 auto;
}

.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  text-decoration: none;
}

.brand-logo {
  width: 44px;
  height: 44px;
  border: 2px solid #e5edf6;
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.brand-text strong {
  color: #183653;
  font-size: 14px;
  letter-spacing: .45px;
  white-space: nowrap;
}

.brand-text span {
  color: #718399;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: .75px;
  white-space: nowrap;
}

.topbar .search-box {
  flex: 1 1 220px;
  width: auto;
  max-width: 420px;
  min-width: 150px;
  margin: 0 auto;
}

.topbar .search-box input {
  min-height: 40px;
  border: 1px solid #e1e8f0;
  border-radius: 11px;
  background: #f7f9fc;
}

.topbar .search-box input:focus {
  background: #ffffff;
  border-color: #78a9d6;
  box-shadow: 0 0 0 3px rgba(76, 145, 205, .12);
  outline: none;
}

.topbar-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex: 0 0 auto;
  flex-wrap: nowrap;
  gap: 10px;
}

.user-account-area {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.user-account-avatar {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #e7f1fb;
  color: #245d91;
  font-weight: 800;
}

.user-account-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.user-account-details strong {
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #233c56;
}

.user-account-details span {
  color: #8493a5;
  font-size: 11px;
}

.topbar-right .logout-button {
  min-height: 37px;
  border: 1px solid #e2e9f0;
  background: #ffffff;
  color: #52677d;
  border-radius: 9px;
  font-weight: 650;
}

.topbar-right .logout-button:hover {
  background: #fff3f1;
  color: #b54b43;
  border-color: #f1d5d1;
}

.reporting-trigger {
  min-height: 38px;
  padding: 8px 12px;
  border-radius: 9px;
  color: #38536e;
  background: #f5f8fc;
  border: 1px solid #e5ebf2;
  font-weight: 650;
}

.reporting-trigger:hover {
  background: #eaf3fc;
  border-color: #cbdff1;
}

/* ---------- MENU TOGGLE ---------- */

.sidebar-toggle {
  display: none;
  width: 41px;
  height: 41px;
  flex: 0 0 41px;
  padding: 10px;
  border: 1px solid #dce7f1;
  border-radius: 10px;
  background: #f2f7fc;
  cursor: pointer;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 4px;
}

.sidebar-toggle span {
  display: block;
  width: 18px;
  height: 2px;
  border-radius: 2px;
  background: #285b86;
  transition: transform .2s ease, opacity .2s ease;
}

.sidebar-toggle:hover {
  background: #e5f0fa;
  border-color: #bdd5eb;
}

.sidebar-toggle:focus-visible,
.sidebar .nav-btn:focus-visible,
.reporting-trigger:focus-visible,
.topbar button:focus-visible {
  outline: 3px solid rgba(48, 125, 190, .35);
  outline-offset: 2px;
}

/* ---------- LIGHT BLUE SIDEBAR ---------- */

.app-container {
  display: flex;
  flex-direction: row;
  align-items: stretch;
  min-height: calc(100vh - 70px);
  overflow: visible;
}

.sidebar {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: 258px;
  min-width: 258px;
  min-height: calc(100vh - 70px);
  height: auto;
  padding: 22px 14px 16px;
  overflow-x: hidden;
  overflow-y: auto;
  flex-shrink: 0;
  background: #eaf3fc;
  border-right: 1px solid #d8e6f4;
}

.sidebar-heading {
  padding: 2px 11px 13px;
  color: #7891aa;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.2px;
}

.sidebar-group-label {
  margin: 19px 10px 8px;
  color: #8197ad;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.sidebar .nav-btn {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 44px;
  padding: 10px 12px;
  margin: 2px 0;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: #385570;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: background .18s ease, color .18s ease, border-color .18s ease, transform .18s ease;
}

.sidebar .nav-btn:hover {
  background: #dceafa;
  border-color: #d1e3f4;
  color: #1d578b;
  transform: translateX(2px);
}

.sidebar .nav-btn.active {
  background: #d4e7f9;
  border-color: #c5ddf2;
  border-left: 3px solid #347eb8;
  padding-left: 10px;
  color: #174f80;
  font-weight: 800;
  box-shadow: 0 2px 5px rgba(42, 99, 149, .055);
}

.sidebar .nav-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 23px;
  min-width: 23px;
  height: 23px;
  border-radius: 7px;
  background: rgba(255,255,255,.66);
  color: #477ba8;
  font-size: 15px;
}

.sidebar .nav-btn.active .nav-icon {
  background: #ffffff;
  color: #286da6;
}

.sidebar-footer {
  margin-top: auto;
  padding: 18px 8px 4px;
  border-top: 1px solid #d5e3f0;
  color: #46617a;
}

.sidebar-footer-mark {
  background: #d3e6f7;
  color: #245d8e;
}

.sidebar-footer strong {
  color: #294c6c;
}

.sidebar-footer span {
  color: #7a91a7;
}

/* ---------- MAIN CONTENT ---------- */

.main-content {
  flex: 1 1 auto;
  min-width: 0;
  width: auto;
}

.main-content-inner {
  width: 100%;
  min-width: 0;
}

/* ---------- MOBILE BACKDROP ---------- */

.sidebar-backdrop {
  display: none;
}

/* ---------- TABLETS AND MOBILE ---------- */

@media (max-width: 900px) {
  .topbar {
    min-height: 64px;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 9px 12px;
    padding: 10px 14px;
  }

  .topbar-left {
    flex: 1 1 auto;
    gap: 10px;
  }

  .sidebar-toggle {
    display: inline-flex;
  }

  .topbar .search-box {
    order: 3;
    flex: 1 1 100%;
    width: 100%;
    max-width: none;
    min-width: 0;
    margin: 0;
  }

  .topbar-right {
    flex: 0 1 auto;
    gap: 7px;
  }

  .app-container {
    min-height: calc(100vh - 64px);
    flex-direction: row;
  }

  .sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 130;
    width: min(290px, 86vw);
    min-width: 0;
    height: 100vh;
    min-height: 100vh;
    padding: 25px 15px 20px;
    overflow-y: auto;
    overflow-x: hidden;
    border-right: 1px solid #d3e2f0;
    box-shadow: 12px 0 35px rgba(21, 48, 75, .13);
    transform: translateX(-105%);
    visibility: hidden;
    transition: transform .25s ease, visibility .25s ease;
  }

  .sidebar.is-open {
    transform: translateX(0);
    visibility: visible;
  }

  .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 120;
    background: rgba(18, 35, 54, .42);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity .22s ease, visibility .22s ease;
  }

  .sidebar-backdrop.is-visible {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  body.sidebar-open {
    overflow: hidden;
  }

  .main-content {
    width: 100%;
    min-width: 0;
    padding: 20px 16px;
  }
}

/* ---------- SMALL PHONES ---------- */

@media (max-width: 600px) {
  .topbar {
    padding: 9px 11px;
    gap: 9px;
  }

  .brand-logo {
    width: 38px;
    height: 38px;
  }

  .brand-text strong {
    font-size: 12px;
  }

  .brand-text span {
    font-size: 8px;
    letter-spacing: .45px;
  }

  .topbar-right {
    flex: 1 1 100%;
    width: 100%;
    justify-content: space-between;
    flex-wrap: wrap;
  }

  .user-account-area {
    flex: 1 1 auto;
  }

  .user-account-details strong {
    max-width: 125px;
  }

  .topbar-right .logout-button {
    min-height: 35px;
    padding: 7px 10px;
  }

  .clock-widget {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    max-width: 100%;
  }

  .main-content {
    padding: 15px 11px;
  }

  .sidebar {
    width: min(285px, 88vw);
  }
}

/* ---------- REDUCED MOTION ---------- */

@media (prefers-reduced-motion: reduce) {
  .sidebar,
  .sidebar-backdrop,
  .sidebar .nav-btn,
  .sidebar-toggle span {
    transition: none !important;
  }
}

/* BKS update: green navigation, Vice Principal grade scale, and report-only printing */
.sidebar { background: #e8f3ec !important; border-right-color: #c9dfd0 !important; }
.sidebar-heading { color: #47765a !important; }
.sidebar-group-label { color: #5b856a !important; }
.sidebar .nav-btn { color: #315b40 !important; }
.sidebar .nav-btn:hover { background: #d5eadc !important; border-color: #c4dfcd !important; color: #174b2b !important; }
.sidebar .nav-btn.active { background: #c9e5d1 !important; border-color: #b5d8c0 !important; border-left-color: #258044 !important; color: #174b2b !important; }
.sidebar .nav-icon { color: #34764a !important; }
.sidebar .nav-btn.active .nav-icon { color: #176332 !important; }
.sidebar-footer { border-top-color: #c9dfd0 !important; color: #315b40 !important; }
.sidebar-footer-mark { background: #c9e5d1 !important; color: #176332 !important; }
.sidebar-footer strong { color: #174b2b !important; }
.sidebar-footer span { color: #5b856a !important; }
.sidebar-toggle { background: #e8f3ec !important; border-color: #b9d8c2 !important; }
.sidebar-toggle span { background: #258044 !important; }
.sidebar-toggle:hover { background: #d5eadc !important; border-color: #8fbea0 !important; }
.sidebar-toggle:focus-visible, .sidebar .nav-btn:focus-visible { outline-color: rgba(37, 128, 68, .4) !important; }
.grade-scale-settings { margin: 12px 0 18px; padding: 16px; }
.grade-scale-editor { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin: 12px 0; }
.grade-scale-editor label { display: grid; gap: 5px; font-weight: 650; }
.grade-scale-editor input { width: 100%; min-width: 0; padding: 8px; border: 1px solid var(--border-strong); border-radius: 6px; }
.report-comment-print { display: none; white-space: pre-wrap; min-height: 28px; }
@media print {
  body.print-report-cards * { visibility: hidden !important; }
  body.print-report-cards #report-cards-list,
  body.print-report-cards #report-cards-list * { visibility: visible !important; }
  body.print-report-cards #report-cards-list {
    position: absolute !important; left: 0 !important; top: 0 !important;
    width: 100% !important; margin: 0 !important; padding: 0 !important;
  }
  body.print-report-cards .report-card {
    display: block !important; width: 100% !important; min-height: 0 !important;
    margin: 0 !important; padding: 12mm !important; border: 0 !important;
    border-radius: 0 !important; box-shadow: none !important;
    page-break-after: always; break-after: page;
  }
  body.print-report-cards .report-card:last-child { page-break-after: auto; break-after: auto; }
}


/* ==========================================================================
   BKS update 2026-11-11: DARK GREEN theme (top bar + sidebar + accents),
   Marks Records page, report-card category remarks
   ========================================================================== */
:root {
  --green: #0f4a33;
  --green-dark: #0a3324;
  --green-soft: #e1eee6;
  --dark-green: #0b3a28;
  --dark-green-2: #0f4630;
  --dark-green-line: #1d6a4b;
}

/* ---- top bar ---- */
.topbar { background: var(--dark-green) !important; border-bottom: 1px solid #082b1e !important; box-shadow: 0 3px 14px rgba(5, 30, 20, .35) !important; }
.topbar .brand-text strong { color: #ffffff !important; }
.topbar .brand-text span { color: #b7d6c4 !important; }
.topbar .brand-logo { border-color: #2f7a58 !important; background: #fff; }
.topbar .reporting-trigger { background: rgba(255, 255, 255, .10) !important; border-color: rgba(255, 255, 255, .22) !important; color: #ffffff !important; }
.topbar .reporting-trigger:hover { background: rgba(255, 255, 255, .20) !important; }
.topbar .search-box input { background: #ffffff !important; border-color: #2f7a58 !important; color: #25362e; }
.topbar .global-search-icon { color: #4d6b5b !important; }
.topbar .user-account-avatar { background: #cfe8d9 !important; color: #0b3a28 !important; }
.topbar .user-account-details strong { color: #ffffff !important; }
.topbar .user-account-details span { color: #b7d6c4 !important; }
.topbar-right .logout-button { background: rgba(255, 255, 255, .10) !important; border-color: rgba(255, 255, 255, .28) !important; color: #ffffff !important; }
.topbar-right .logout-button:hover { background: #fff3f1 !important; color: #b54b43 !important; }
.topbar .clock-widget { color: #ffffff !important; }
.topbar .clock-state, .topbar .clock-widget span, .topbar .clock-widget small, .topbar .clock-widget label { color: #d9ecdf !important; }
.sidebar-toggle { background: var(--dark-green-2) !important; border-color: #2f7a58 !important; }
.sidebar-toggle span { background: #ffffff !important; }
.sidebar-toggle:hover { background: #17583e !important; }

/* ---- sidebar ---- */
.sidebar { background: var(--dark-green-2) !important; border-right-color: #082b1e !important; }
.sidebar-heading { color: #8fc0a5 !important; }
.sidebar-group-label { color: #8fc0a5 !important; }
.sidebar .nav-btn { color: #e3f1e8 !important; }
.sidebar .nav-btn:hover { background: #17583e !important; border-color: #2a7a57 !important; color: #ffffff !important; }
.sidebar .nav-btn.active { background: #1d6a4b !important; border-color: #2f8a63 !important; border-left-color: #e0bd62 !important; color: #ffffff !important; }
.sidebar .nav-icon { color: #9bd2b3 !important; }
.sidebar .nav-btn.active .nav-icon { color: #ffffff !important; }
.sidebar-footer { border-top-color: #1d6a4b !important; color: #d9ecdf !important; }
.sidebar-footer-mark { background: #1d6a4b !important; color: #ffffff !important; }
.sidebar-footer strong { color: #ffffff !important; }
.sidebar-footer span { color: #9bd2b3 !important; }
.sidebar .nav-btn:focus-visible { outline-color: rgba(224, 189, 98, .7) !important; }

/* ---- accents used across the pages: darker green buttons, tabs, table headers ---- */
.btn-clock-in, .card button, form button, .btn-primary, .btn-accent, .inline-controls button,
.role-section > button, .card button.btn-accent { background-color: var(--green) !important; color: #ffffff !important; }
.card button:hover, form button:hover, .btn-primary:hover, .btn-accent:hover, .inline-controls button:hover { background-color: var(--green-dark) !important; }
.card button.btn-secondary, form button.btn-secondary, button.btn-secondary, button.academic-secondary-button,
.card button.academic-secondary-button { background-color: #ffffff !important; color: var(--green) !important; border: 1px solid var(--green) !important; }
.card button.btn-danger, form button.btn-danger, button.btn-danger { background-color: #b64b4b !important; color: #ffffff !important; border: none !important; }
.tab-btn.active { background: var(--green) !important; color: #ffffff !important; border-color: var(--green) !important; }
.data-table thead th { background: var(--green-dark) !important; color: #ffffff !important; }
a { color: var(--green); }

/* ---- Marks Records page ---- */
.marks-kind { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin: 14px 0; }
.marks-kind-btn { display: flex; flex-direction: column; gap: 4px; padding: 16px 18px; border: 2px solid var(--green); border-radius: 10px;
  background: #ffffff; color: var(--green-dark); text-decoration: none; }
.marks-kind-btn strong { font-size: 16px; }
.marks-kind-btn span { font-size: 12px; color: var(--text-muted); }
.marks-kind-btn.active { background: var(--green); color: #ffffff; }
.marks-kind-btn.active span { color: #cfe8d9; }
.term-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.card button.term-pill, button.term-pill { padding: 9px 18px; border-radius: 999px; border: 1px solid var(--green) !important; background: #ffffff !important; color: var(--green) !important; font-weight: 700; cursor: pointer; }
.card button.term-pill.active, button.term-pill.active { background: var(--green) !important; color: #ffffff !important; }
.marks-sheet-header { margin: 1rem 0; padding: .7rem 1rem; color: #17241c; background: #fff; border: 1px solid var(--border); text-align: center; }
.marks-sheet-header h3, .marks-sheet-header h4 { margin: .1rem 0 .45rem; color: #111; font-size: 1.35rem; font-weight: 850; letter-spacing: .035em; }
.marks-sheet-header p { display: flex; justify-content: center; flex-wrap: wrap; gap: .35rem 1.2rem; margin: .2rem 0; }
.result-sheet-table { min-width: max-content; width: 100%; border-collapse: collapse; }
.result-sheet-table thead th, #vp-marks-table thead th { border: 1px solid #315b37; text-align: center; vertical-align: middle; }
.result-sheet-table thead th small, #vp-marks-table thead th small { display: block; margin-top: 2px; color: #e3f1e5; font-size: .78em; }
.result-sheet-table tbody td, #vp-marks-table tbody td { border: 1px solid var(--border-strong); }
.result-sheet-table td:first-child, .result-sheet-table td:nth-child(2), .result-sheet-table td:nth-child(n+4), #vp-marks-table td:first-child, #vp-marks-table td:nth-child(2), #vp-marks-table td:nth-child(n+4) { text-align: center; }
.result-total, .result-percent { font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; }
.result-cell-average { display: block; margin-top: .3rem; color: var(--green-dark); font-weight: 700; }
.marks-table td { vertical-align: top; }
.marks-table .cell-avg { margin-top: 3px; font-size: 11px; color: var(--green); font-weight: 700; }
.marks-table .muted, .muted { color: var(--text-muted); }
.report-category { margin-top: 18px; }
.report-category h4 { color: var(--green-dark); border-bottom: 2px solid var(--green); padding-bottom: 4px; margin-bottom: 8px; }
.report-remark { margin-top: 8px; }

@page marksSheet { size: A4 landscape; margin: 8mm; }
@media print {
  body.print-marks { page: marksSheet; }
  body.print-marks * { visibility: hidden !important; }
  body.print-marks #mr_output, body.print-marks #mr_output * { visibility: visible !important; }
  body.print-marks #mr_output { position: absolute; left: 0; top: 0; width: 100%; }
  body.print-marks .no-print { display: none !important; }
  body.print-marks .exam-mark-actions { display: none !important; }
  body.print-marks .marks-sheet-header { padding: 0 0 3mm; margin: 0 0 3mm; border: 0; }
  body.print-marks .marks-sheet-header h3 { font-size: 15pt; }
  body.print-marks .result-sheet-table { min-width: 0; font-size: 7pt; }
  body.print-marks .result-sheet-table th, body.print-marks .result-sheet-table td { padding: 1.2mm; }
  body.print-marks .mark-score-input { min-height: 0; width: 12mm; padding: 0; border: 0; background: transparent; }
  .topbar { background: #ffffff !important; }
}
.kunda-groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 430px), 1fr));
  gap: 1rem;
}
.kunda-card {
  min-width: 0;
  padding: 1.25rem;
  border: 1px solid var(--border-color, #dce5df);
  border-radius: 14px;
  background: var(--surface, #fff);
}
.kunda-card h3 { margin-top: 0; }
.kunda-card h3 small { color: var(--text-muted, #64748b); font-size: .85rem; font-weight: 500; }
.kunda-card { border-top: 5px solid var(--kunda-color); }
.kunda-color-chip { display: inline-block; padding: .22rem .6rem; border-radius: 999px; background: var(--kunda-color); color: #fff; font-size: .88rem; font-weight: 700; }
.kunda-fort-bullen { --kunda-color: #795548; }
.kunda-kachikally { --kunda-color: #2e7d32; }
.kunda-sannementereng { --kunda-color: #ef6c00; }
.kunda-folonko { --kunda-color: #7b1fa2; }
.kunda-chip-fort-bullen { --kunda-color: #795548; }
.kunda-chip-kachikally { --kunda-color: #2e7d32; }
.kunda-chip-sannementereng { --kunda-color: #ef6c00; }
.kunda-chip-folonko { --kunda-color: #7b1fa2; }
.weekly-attendance-wrap { overflow-x: auto; }
.weekly-attendance-table { min-width: 1120px; }
.weekly-attendance-table th, .weekly-attendance-table td { text-align: center; padding: 7px 8px; }
.weekly-attendance-table th:nth-child(2), .weekly-attendance-table td:nth-child(2) { min-width: 190px; text-align: left; }
.weekly-attendance-table select { min-width: 54px; padding: 5px; }
.weekly-sheet-legend { color: var(--text-muted); font-size: .88rem; }
@page weeklyAttendance { size: A4 landscape; margin: 9mm; }
.attendance-reminder { margin: 1rem 0; padding: 1rem 1.2rem; border: 1px solid #e6c77b; border-left: 5px solid #d49a24; border-radius: 10px; background: #fff8e6; color: var(--text-main); }
.attendance-reminder .teacher-notice-icon { color: #9b6800; font-weight: 800; }
.attendance-reminder p { margin: .35rem 0; }
.attendance-reminder ul { margin: .5rem 0 0; padding-left: 1.25rem; }
.attendance-reminder li { margin: .35rem 0; }
.attendance-reminder .reminder-action { margin: .15rem .25rem; padding: 5px 10px; }
.attendance-reminder-complete { border-color: #9cc8a9; border-left-color: #397653; background: #eff8f0; }
.attendance-reminder-complete .teacher-notice-icon { color: #397653; }
@media print {
  body.print-weekly-attendance { page: weeklyAttendance; }
  body.print-weekly-attendance * { visibility: hidden !important; }
  body.print-weekly-attendance #weekly-attendance-sheet,
  body.print-weekly-attendance #weekly-attendance-sheet * { visibility: visible !important; }
  body.print-weekly-attendance #weekly-attendance-sheet { position: absolute; inset: 0; width: 100%; padding: 0; }
  body.print-weekly-attendance #weekly-attendance-sheet .no-print,
  body.print-weekly-attendance #weekly-attendance-message { display: none !important; }
  body.print-weekly-attendance #weekly-attendance-table { min-width: 0; font-size: 9pt; }
  body.print-weekly-attendance #weekly-attendance-table select { appearance: none; border: 0; background: transparent; color: #111; }
  body.print-weekly-attendance .kunda-color-chip { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}
.parent-contact-section { margin-top: 1.5rem; padding: 1.25rem; border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card); }
.parent-contact-form { margin: 1rem 0; }
.parent-message-thread { display: grid; gap: .75rem; }
.parent-message-card { padding: 1rem; border: 1px solid var(--border); border-radius: 10px; background: var(--bg-soft); }
.parent-message-card.unread { border-left: 4px solid var(--gold); }
.parent-message-card h5 { margin: .45rem 0; font-size: 1rem; }
.parent-message-card p { white-space: pre-wrap; margin: .35rem 0 .75rem; }
.parent-message-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; color: var(--text-muted); font-size: .83rem; }
.parent-reply-box { margin-top: .75rem; padding: .75rem; border: 1px solid var(--border); border-radius: 8px; }
.parent-reply-box summary { cursor: pointer; font-weight: 700; color: var(--green); }
.parent-reply-box form { display: grid; gap: .65rem; margin-top: .65rem; }
.parent-reply-box input, .parent-reply-box textarea { display: block; width: 100%; margin-top: .3rem; }
.vp-mark-entry-card { margin: 1.25rem 0; border-top: 4px solid var(--green); }
.vp-mark-entry-card > p { color: var(--text-muted); }
.vp-mark-entry-card .academic-toolbar { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); align-items: end; gap: 1rem; }
.vp-mark-entry-card label { display: grid; gap: .35rem; }
.vp-mark-entry-card input, .vp-mark-entry-card select, .vp-mark-entry-card textarea,
#vp-marks-table textarea { width: 100%; }
.vp-mark-entry-card .vp-entry-remarks { grid-column: 1 / -1; }
#vp-marks-table textarea { display: block; min-width: 150px; margin-top: .35rem; }
#vp-marks-table .exam-mark-actions { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .4rem; }
#vp-marks-table .exam-mark-actions button { padding: .4rem .55rem; font-size: .82rem; }
.report-mark-remark-input { width: 100%; min-width: 130px; }
.report-mark-remark-print { display: none; white-space: pre-wrap; }
@media print {
  body.print-report-cards .report-mark-remark-input { display: none !important; }
  body.print-report-cards .report-mark-remark-print { display: block !important; }
}
.vp-report-controls { margin: 1rem 0 1.25rem; border-top: 4px solid var(--green); }
.vp-report-controls .academic-toolbar { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); align-items: end; gap: 1rem; }
.vp-report-controls label { display: grid; gap: .35rem; }
.vp-report-controls select { width: 100%; }
.vp-student-report { margin: 1rem 0; padding: 1.1rem; color: #111; background: #fff; border: 1px solid var(--border); border-radius: 8px; }
.vp-report-paper-header { display: flex; align-items: center; justify-content: flex-start; gap: 1.1rem; padding-bottom: .8rem; border-bottom: 0; text-align: left; }
.vp-report-paper-header img { flex: 0 0 auto; width: 118px; max-width: 24%; max-height: 120px; object-fit: contain; }
.vp-report-paper-header h2, .vp-report-paper-header h3 { margin: .1rem 0; color: #050505; font-weight: 900; line-height: 1.05; }
.vp-report-paper-header h2 { font-size: clamp(1.5rem, 4vw, 2.6rem); letter-spacing: .015em; }
.vp-report-paper-header h3 { margin-top: .35rem; font-size: clamp(1.1rem, 2.8vw, 1.8rem); }
.vp-report-student-details { display: grid; grid-template-columns: minmax(0, 1fr) 112px; align-items: start; gap: .9rem; margin: .5rem 0 1.3rem; }
.vp-report-meta-stack { display: grid; gap: .72rem; min-width: 0; }
.vp-report-photo-placeholder { position: relative; display: block; width: 104px; height: 126px; overflow: hidden; color: #31513c; background: #f1f5f2; border: 1px solid #839487; }
.vp-report-photo-placeholder img, .vp-report-photo-placeholder span { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.vp-report-photo-placeholder span { display: grid; place-items: center; color: #fff; background: linear-gradient(145deg, #285c3a, #73957b); font-size: 2rem; font-weight: 800; letter-spacing: .08em; }
.vp-report-photo-placeholder small { position: absolute; right: 0; bottom: 2px; left: 0; padding: 1px 4px; color: #27392c; background: #ffffffd9; font-size: .62rem; text-align: center; }
.vp-report-photo-placeholder [hidden] { display: none !important; }
.vp-report-meta-row { display: grid; gap: .9rem; }
.vp-report-meta-student { grid-template-columns: minmax(100px, .7fr) minmax(0, 2fr); }
.vp-report-meta-class { grid-template-columns: minmax(0, 1fr) minmax(0, .9fr) minmax(0, 1.2fr); }
.vp-report-meta-summary { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.vp-report-meta-field { display: flex; align-items: baseline; gap: .4rem; min-width: 0; padding: .3rem 0; border-bottom: 2px dotted #555; }
.vp-report-meta-field b { flex: 0 0 auto; color: #111; font-size: .94rem; }
.vp-report-meta-field span { min-width: 0; overflow: hidden; color: #111; font-size: .96rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.vp-report-table-wrap { overflow-x: auto; }
.vp-report-table { min-width: 0; width: 100%; table-layout: fixed; font-size: .9rem; border: 1.5px solid #244b73; border-collapse: collapse; }
.vp-report-table th:nth-child(1) { width: 32%; }
.vp-report-table th:nth-child(2) { width: 21%; }
.vp-report-table th:nth-child(3) { width: 20%; }
.vp-report-table th:nth-child(4) { width: 27%; }
.vp-report-table thead th { padding: .7rem .65rem; color: #fff; background: #06420b; border: 1px solid #244b73; text-align: left; letter-spacing: .02em; }
.vp-report-table tbody th, .vp-report-table tbody td { padding: .55rem .65rem; vertical-align: middle; border: 1px solid #365b82; }
.vp-report-table tbody tr:nth-child(even) { background: #f7faf7; }
.vp-report-table tbody tr:hover { background: var(--green-soft); }
.vp-report-table tbody tr:last-child th, .vp-report-table tbody tr:last-child td { border-bottom: 1px solid #365b82; }
.vp-report-table tfoot th, .vp-report-table tfoot td { padding: .55rem .65rem; border: 1px solid #365b82; font-weight: 800; }
.vp-report-table tfoot th { text-align: left; }
.vp-report-table tfoot td { font-variant-numeric: tabular-nums; }
.vp-report-subject { color: var(--green-dark); font-weight: 750; text-align: left; }
.vp-report-score { display: inline-grid; min-width: 3rem; min-height: 2.1rem; place-items: center; padding: .3rem .65rem; color: var(--green-dark); background: #fff; border: 1px solid var(--border-strong); border-radius: 7px; font-size: 1rem; font-weight: 800; font-variant-numeric: tabular-nums; }
.vp-report-table .vp-report-grade { display: inline-block; min-width: 2.8rem; padding: .32rem .55rem; color: var(--green-dark); background: var(--green-soft); border: 1px solid #b8d1c0; border-radius: 999px; text-align: center; font-weight: 800; }
.vp-report-grade-remark { color: var(--text-main); font-weight: 600; }
.vp-report-mark-list { margin: 0; padding-left: 1rem; }
.vp-report-mark-list li { margin: 0 0 .25rem; }
.vp-report-mark-list small, .vp-report-mark-list em { display: block; color: #46534a; }
.vp-report-grade { color: var(--green-dark); font-weight: 800; }
.vp-report-comments { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem; margin-top: .85rem; }
.vp-report-comments label { display: grid; gap: .3rem; padding: .55rem; background: #f4f7f5; }
.vp-report-comments textarea, .vp-report-signatures input { width: 100%; }
.vp-report-print-note { display: none; white-space: pre-wrap; }
.vp-report-save-button { margin-top: .75rem; }
.vp-report-exam-remark { min-height: 18mm; margin-top: .8rem; padding: .45rem 0; }
.vp-report-exam-remark > div { min-height: 10mm; margin-top: .35rem; padding: .45rem 0; color: #111; font-weight: 600; }
.vp-report-exam-score { white-space: nowrap; }
.vp-report-signatures { display: flex; justify-content: space-between; gap: 2rem; margin: 1.5rem .25rem .25rem; font-size: .82rem; }
.grading-scale-editor { display: grid; gap: .5rem; max-width: 760px; margin: 1rem auto; }
.grading-band-row { display: grid; grid-template-columns: 70px minmax(110px, 1fr) minmax(110px, .8fr) minmax(180px, 230px); align-items: center; gap: 1rem; padding: .7rem .85rem; border: 1px solid var(--border); border-radius: 9px; background: var(--bg-card); }
.grading-band-letter { display: inline-grid; place-items: center; width: 52px; height: 42px; color: #fff; background: var(--green); border-radius: 8px; font-size: 1.1rem; font-weight: 800; }
.grading-band-explainer { color: var(--text-muted); }
.grading-band-range { color: var(--green); font-size: .9rem; font-weight: 700; }
.grading-band-input-wrap { display: grid; gap: .25rem; color: var(--text-muted); font-size: .82rem; }
.grading-band-input-wrap input { width: 100%; padding: .55rem; border: 1px solid var(--border-strong); border-radius: 6px; color: var(--text-main); background: #fff; }
.academic-action-row { display: flex; justify-content: center; margin: 1rem 0; }
.student-grade-folders { display: grid; gap: .85rem; }
.student-grade-folder, .student-class-folder { overflow: hidden; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-card); }
.student-grade-folder > summary, .student-class-folder > summary { display: flex; align-items: center; justify-content: space-between; gap: 1rem; cursor: pointer; list-style: none; font-weight: 800; }
.student-grade-folder > summary { padding: 1rem 1.15rem; color: var(--green-dark); background: var(--green-soft); }
.student-class-folder > summary { padding: .8rem 1rem; color: var(--text-main); background: #fff; }
.student-grade-folder > summary::-webkit-details-marker, .student-class-folder > summary::-webkit-details-marker { display: none; }
.student-grade-folder > summary::before, .student-class-folder > summary::before { content: '▸'; margin-right: .55rem; transition: transform .15s ease; }
.student-grade-folder[open] > summary::before, .student-class-folder[open] > summary::before { transform: rotate(90deg); }
.student-grade-folder > summary span, .student-class-folder > summary span { margin-left: auto; color: var(--text-muted); font-size: .85rem; font-weight: 650; }
.student-class-folders { display: grid; gap: .6rem; padding: .75rem; }
.student-class-folder .table-wrap { margin: 0; }
@media (max-width: 700px) {
  .vp-report-student-details { grid-template-columns: minmax(0, 1fr) 88px; gap: .5rem; }
  .vp-report-photo-placeholder { width: 84px; height: 104px; }
  .vp-report-meta-row { grid-template-columns: 1fr; gap: .4rem; }
  .vp-report-comments { grid-template-columns: 1fr; }
  .grading-band-row { grid-template-columns: 56px 1fr; }
  .grading-band-range, .grading-band-input-wrap { grid-column: 1 / -1; }
}
@page vpStudentReport { size: A4 portrait; margin: 6mm; }
@media print {
  body.print-vp-student-report { page: vpStudentReport; }
  body.print-vp-student-report * { visibility: hidden !important; }
  body.print-vp-student-report #vp-student-report,
  body.print-vp-student-report #vp-student-report * { visibility: visible !important; }
  body.print-vp-student-report #vp-student-report { position: absolute; inset: 0; width: 100%; margin: 0; padding: 0; border: 0; border-radius: 0; font-size: 7pt; }
  body.print-vp-student-report #vp-student-report { box-sizing: border-box; break-inside: avoid; page-break-inside: avoid; }
  body.print-vp-student-report .vp-report-paper-header { gap: 4mm; padding: 0 0 2mm; }
  body.print-vp-student-report .vp-report-paper-header img { width: 27mm; max-width: 27mm; max-height: 27mm; }
  body.print-vp-student-report .vp-report-paper-header h2 { font-size: 19pt; }
  body.print-vp-student-report .vp-report-paper-header h3 { margin-top: 1mm; font-size: 14pt; }
  body.print-vp-student-report .vp-report-student-details { gap: 2.5mm; margin: 4mm 0 6mm; }
  body.print-vp-student-report .vp-report-student-details { grid-template-columns: minmax(0, 1fr) 28mm; gap: 3mm; }
  body.print-vp-student-report .vp-report-photo-placeholder { width: 26mm; height: 31mm; font-size: 15pt; }
  body.print-vp-student-report .vp-report-photo-placeholder span { font-size: 17pt; }
  body.print-vp-student-report .vp-report-photo-placeholder small { font-size: 5.5pt; }
  body.print-vp-student-report .vp-report-meta-row { gap: 4mm; }
  body.print-vp-student-report .vp-report-meta-field { gap: 1mm; padding: 1.2mm 0; border-bottom-width: .5pt; }
  body.print-vp-student-report .vp-report-meta-field b, body.print-vp-student-report .vp-report-meta-field span { font-size: 8.5pt; }
  body.print-vp-student-report .vp-report-meta-field span { overflow: visible; text-overflow: clip; }
  body.print-vp-student-report .vp-report-table { min-width: 0; width: 100%; font-size: 8pt; }
  body.print-vp-student-report .vp-report-table th, body.print-vp-student-report .vp-report-table td { padding: 1.5mm; }
  body.print-vp-student-report .vp-report-mark-list { padding-left: 3mm; }
  body.print-vp-student-report .vp-report-mark-list li { margin-bottom: .5mm; }
  body.print-vp-student-report .vp-report-exam-remark { min-height: 15mm; margin-top: 4mm; }
  body.print-vp-student-report .vp-report-exam-remark > div { min-height: 8mm; padding: 1.5mm 0; }
  body.print-vp-student-report .vp-report-signatures { margin-top: 7mm; }
}

.mark-entry-roster {
  margin: 1rem 0;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--bg-soft);
}
.mark-entry-roster ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: .5rem;
  list-style: none;
  margin: .6rem 0 0;
  padding: 0;
}
.mark-entry-roster button {
  width: 100%;
  min-height: 44px;
  text-align: left;
  overflow-wrap: anywhere;
  background: white !important;
  color: var(--green-dark) !important;
  border: 1px solid var(--border-strong);
}
.mark-entry-roster button[aria-pressed="true"] {
  background: var(--green) !important;
  color: white !important;
}

/* Phone usability: allow the whole page to scroll and keep controls reachable. */
@media (max-width: 900px) {
  html {
    min-height: 100%;
    scroll-padding-top: 12px;
  }

  body {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    overflow-x: hidden;
    overflow-y: auto;
  }

  .app-container {
    flex: 1 0 auto;
    min-height: calc(100vh - 64px);
    min-height: calc(100dvh - 64px);
    overflow: visible;
  }

  .main-content {
    min-height: 0;
    overflow: visible;
  }

  .main-content-inner,
  .role-section,
  .card,
  .metric-card {
    min-width: 0;
    max-width: 100%;
  }

  .table-wrap,
  .office-table-wrap,
  .weekly-attendance-wrap,
  .vp-report-table-wrap {
    max-width: 100%;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
  }

  .topbar,
  .topbar-right,
  .clock-widget,
  .inline-controls,
  .office-form-actions,
  .academic-form-actions,
  .management-form-actions,
  .teacher-form-actions,
  .teacher-action-toolbar,
  .exam-mark-actions {
    min-width: 0;
    flex-wrap: wrap;
  }

  button,
  .btn,
  .nav-btn,
  .tab-btn,
  input,
  select,
  textarea {
    touch-action: manipulation;
  }

  input,
  select,
  textarea {
    max-width: 100%;
  }
}

@media (max-width: 600px) {
  .topbar {
    position: relative;
    gap: 8px;
  }

  .topbar-left {
    flex: 1 1 100%;
    min-width: 0;
  }

  .brand-link {
    min-width: 0;
  }

  .brand-text {
    min-width: 0;
  }

  .brand-text strong,
  .brand-text span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .topbar-right {
    justify-content: flex-start;
    gap: 8px;
  }

  .user-account-area {
    min-width: 0;
  }

  .user-account-details strong {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .main-content {
    padding: 12px;
    gap: 12px;
  }

  .card,
  .office-form-section,
  .academic-form-card,
  .academic-record-section,
  .management-feature-card,
  .management-overview-section,
  .management-records-section,
  .messages-compose-card,
  .parent-contact-section {
    padding: 14px;
  }

  .card-grid,
  .analytics-grid,
  .academic-setup-grid,
  .allocations-form,
  .management-gps-fields,
  .vp-mark-entry-card .academic-toolbar,
  .vp-report-controls .academic-toolbar {
    grid-template-columns: minmax(0, 1fr);
  }

  form.wide-form,
  .office-form,
  .academic-form,
  .management-form,
  .teacher-form {
    grid-template-columns: minmax(0, 1fr);
  }

  form.wide-form .full {
    grid-column: auto;
  }

  .tabs,
  .office-tabs,
  .academics-tabs,
  .hr-tabs,
  .management-tabs,
  .teacher-tabs {
    display: flex;
    flex-wrap: nowrap;
    max-width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
  }

  .tabs > *,
  .office-tabs > *,
  .academics-tabs > *,
  .hr-tabs > *,
  .management-tabs > *,
  .teacher-tabs > * {
    flex: 0 0 auto;
  }

  .office-form-actions button,
  .academic-form-actions button,
  .hr-form-actions button,
  .allocations-form-actions button,
  .teacher-form-actions button,
  .teacher-record-actions button,
  .management-form-actions button,
  .messages-form-actions button,
  .inline-controls button,
  .card button,
  form button {
    min-height: 44px;
  }

  .modal {
    align-items: flex-end;
    padding: 8px;
  }

  .modal-content,
  .modal-content.wide {
    width: 100%;
    max-width: 100%;
    max-height: calc(100dvh - 16px);
    margin: 0;
    padding: 16px;
    border-radius: 14px 14px 8px 8px;
  }

  .vp-report-student-details {
    grid-template-columns: minmax(0, 1fr) 76px;
  }

  .vp-report-photo-placeholder {
    width: 72px;
    height: 92px;
  }
}

@media (max-width: 380px) {
  .main-content {
    padding: 9px;
  }

  .topbar-right .logout-button {
    padding-inline: 8px;
  }

  .sidebar {
    width: min(280px, 90vw);
  }

  .card,
  .office-form-section,
  .academic-form-card,
  .academic-record-section {
    padding: 11px;
  }
}
