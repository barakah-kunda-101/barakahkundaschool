"""Clear staff and student records from the configured school database.

Run this on the computer hosting the school app:
    python reset_school_data.py

The script preserves Parent login accounts and grade/class/subject setup. It
clears school activity records tied to staff or students and removes associated
student photos and private staff documents. It will not run without an explicit
confirmation phrase.
"""
import os

from app import app
from config import Config
from extensions import db
from models import (
    AcademicResult, Attendance, Behavior, ClassRoom, DutyAssignment, Message,
    Payslip, StaffAttendance, StaffDocument, Student, SubjectTeacherAssignment,
    TimetableEntry, UserAccount, STAFF_ROLES,
)


def clear_files(folder):
    if not os.path.isdir(folder):
        return 0
    removed = 0
    for name in os.listdir(folder):
        path = os.path.join(folder, name)
        if os.path.isfile(path):
            os.remove(path)
            removed += 1
    return removed


with app.app_context():
    staff_count = UserAccount.query.filter(UserAccount.role.in_(STAFF_ROLES)).count()
    parent_count = UserAccount.query.filter_by(role='Parent').count()
    student_count = Student.query.count()
    if os.environ.get('DATABASE_URL'):
        print('Database: DATABASE_URL override is active; confirm it points to the intended school database.')
    else:
        print(f"Database: SQL Server {Config.DB_SERVER} / {Config.DB_NAME}")
    print(f"Records to clear: {staff_count} staff, {student_count} students and their related school records.")
    print(f"Parent accounts to preserve: {parent_count}. Grade, class and subject setup will be preserved.")
    confirmation = input("Type DELETE STAFF AND STUDENTS to continue: ").strip()
    if confirmation != 'DELETE STAFF AND STUDENTS':
        print('Cancelled. No school records were cleared.')
        raise SystemExit(1)

    try:
        for model in (Attendance, Behavior, AcademicResult, StaffAttendance, Payslip,
                      StaffDocument, SubjectTeacherAssignment, DutyAssignment, Message,
                      TimetableEntry, Student):
            db.session.query(model).delete(synchronize_session=False)
        db.session.query(ClassRoom).update({ClassRoom.teacher_id: None}, synchronize_session=False)
        db.session.query(UserAccount).filter(UserAccount.role.in_(STAFF_ROLES)).delete(synchronize_session=False)
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise

    photo_dir = Config.UPLOAD_FOLDER
    docs_dir = os.path.join(app.instance_path, 'private_staff_documents')
    print(f"Removed {clear_files(photo_dir)} student photo file(s).")
    print(f"Removed {clear_files(docs_dir)} private staff document file(s).")
    print('Staff and students cleared. Parent logins and class/subject setup were preserved.')
    print('Create the new first Admin account from the login page, then set up HR and add staff.')
