# BKS MIS update notes

## Changes
- Updated the sidebar, active navigation links, icons, footer, and mobile menu toggle to use the school's green colour palette.
- Changed report-card printing to print only the prepared report card(s), excluding the rest of the application page and controls.
- Added a Vice Principal-only grading-scale editor on the Class Report Cards tab. The default bands are A+ (90), A (80), B (70), C (60), D (50), and F (0); the Vice Principal can change the minimum mark for each band.
- New and corrected marks automatically receive a grade using the saved scale. Saving a revised scale recalculates grades on existing marks as well.
- Added a `grade_band` database table. The app's existing `db.create_all()` startup process creates this table automatically without deleting existing school data.

## Notes
- The project keeps its existing Flask/SQLAlchemy architecture and existing SQLite database file.
- The Python source files passed `py_compile`, and the JavaScript file passed `node --check`.
- Full application/database tests could not be run in this environment because Flask/Flask-SQLAlchemy and `pyodbc` are not installed here. Install the packages in `requirements.txt` before running the application.


## Update 2026-11-11
- **Dark green theme**: the top bar and sidebar are now dark green with white text; buttons, tabs and table headings use a darker green.
- **Report card**: the marks are now split into two categories, **Assessment Marks** and **Exam Marks**. The Vice Principal can write a remark
  under each category (plus the existing overall comment). Remarks print with the report card. Stored in `report_card_note.assessment_remark` / `exam_remark`
  (the app adds the two new columns automatically on start-up).
- **Marks Records** (sidebar: *Assessment Marks* and *Exam Marks*): the two kinds of marks are kept in separate tables, each by **First Term / Second Term / Third Term**,
  year and class (one row per student, one column per subject). The Vice Principal can correct a mark there (pencil icon). Print button included.
- **Terms**: everywhere a term was typed by hand (teacher mark entry, report cards, exam marks, edit marks) it is now a drop-down: First, Second or Third Term.
  Internally it is still saved as `Term 1 2026` etc., so existing marks and the Grade 12 CGPA calculation keep working. Older term names that already have marks stay selectable.
- Not run against the database here (no Flask/SQLAlchemy in the build environment): files pass `py_compile`, template parsing and `node --check`.
- **Same Marks Records layout everywhere**: Teacher (Marks tab), Admin (new Marks Records tab), Management/Principal/IT (Marks tab) and the Vice Principal
  (sidebar links) now all use the Assessment / Exam, First / Second / Third Term table. The older flat "Recent Marks" lists were removed.
