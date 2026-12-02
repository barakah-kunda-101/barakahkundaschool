from datetime import datetime
from sqlalchemy import UniqueConstraint

from extensions import db

KUNDAS = ('Fort Bullen', 'Kachikally', 'Sannementereng', 'Folonko')
DEFAULT_GRADE_BANDS = (
    ('A1', 75), ('B2', 70), ('B3', 65), ('C4', 60), ('C5', 55),
    ('C6', 50), ('D7', 45), ('E8', 40), ('F9', 0),
)

STAFF_ROLES = ('Admin', 'Management', 'Teacher', 'HR', 'Principal', 'Vice Principal', 'IT Admin')
ALL_ROLES = STAFF_ROLES + ('Parent',)
ATTENDANCE_STATUSES = ('present', 'pending_late', 'late', 'pending_absent', 'authorized_absent', 'unauthorized_absent')


def section_for_grade_level(level):
    return 'Senior' if level is not None and 10 <= int(level) <= 12 else 'Junior'


class UserAccount(db.Model):
    """A login. Staff (Admin/Management/Teacher/HR) and Parents share this table."""
    __tablename__ = 'user_account'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='Teacher')
    # --- staff profile (added in v3) ---
    full_name = db.Column(db.String(100), nullable=True)
    phone = db.Column(db.String(30), nullable=True)
    parent_phone = db.Column(db.String(30), unique=True, nullable=True)
    position = db.Column(db.String(80), nullable=True)
    base_salary = db.Column(db.Float, nullable=True)
    must_change_password = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, default=datetime.now)
    kundas = db.relationship('TeacherKunda', back_populates='teacher', cascade='all, delete-orphan')

    @property
    def display_name(self):
        return self.full_name or self.username


class Grade(db.Model):
    __tablename__ = 'grade'
    id = db.Column(db.Integer, primary_key=True)
    grade_level = db.Column(db.Integer, nullable=False)
    grade_name = db.Column(db.String(50), nullable=False)


class ClassRoom(db.Model):
    __tablename__ = 'class_room'
    id = db.Column(db.Integer, primary_key=True)
    class_name = db.Column(db.String(50), nullable=False)
    grade_id = db.Column(db.Integer, db.ForeignKey('grade.id'), nullable=False)
    teacher_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=True)  # class teacher
    grade = db.relationship('Grade')
    teacher = db.relationship('UserAccount', foreign_keys=[teacher_id])


class Student(db.Model):
    __tablename__ = 'student'
    id = db.Column(db.Integer, primary_key=True)
    student_code = db.Column(db.String(20), unique=True, nullable=True)
    registration_year = db.Column(db.Integer, nullable=True)
    kunda = db.Column(db.String(40), nullable=True, index=True)
    full_name = db.Column(db.String(100), nullable=False)
    gender = db.Column(db.String(20), nullable=True)
    dob = db.Column(db.String(20), nullable=False)
    address = db.Column(db.String(200), nullable=False)
    health_condition = db.Column(db.Text, nullable=True)
    # The parent's EMAIL. A parent account whose email matches sees this child.
    parent_link = db.Column(db.String(100), nullable=False)
    class_id = db.Column(db.Integer, db.ForeignKey('class_room.id'), nullable=True)
    status = db.Column(db.String(20), default='active')
    photo = db.Column(db.String(255), nullable=True)      # passport photo file name
    created_at = db.Column(db.DateTime, default=datetime.now)
    class_room = db.relationship('ClassRoom')


class TeacherKunda(db.Model):
    __tablename__ = 'teacher_kunda'
    teacher_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), primary_key=True)
    kunda = db.Column(db.String(40), primary_key=True)
    teacher = db.relationship('UserAccount', back_populates='kundas')


class Attendance(db.Model):
    """Daily student attendance, one row per student per date."""
    __tablename__ = 'attendance'
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.id'))
    status = db.Column(db.String(30), nullable=False)
    date = db.Column(db.Date, nullable=True)
    marked_by = db.Column(db.Integer, nullable=True)
    session = db.Column(db.String(10), nullable=False, default='morning')
    submitted_at = db.Column(db.DateTime, default=datetime.now)
    confirmed_by = db.Column(db.Integer, nullable=True)
    confirmed_at = db.Column(db.DateTime, nullable=True)
    absence_authorized = db.Column(db.Boolean, nullable=True)
    confirmation_reason = db.Column(db.String(80), nullable=True)
    student = db.relationship('Student')


class Behavior(db.Model):
    """One behaviour incident (positive OR negative points) with a note."""
    __tablename__ = 'behavior'
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.id'))
    positive_points = db.Column(db.Integer, default=0)
    negative_points = db.Column(db.Integer, default=0)
    discipline_level = db.Column(db.Integer, nullable=True)
    misconduct_category = db.Column(db.String(100), nullable=True)
    sanction = db.Column(db.String(200), nullable=True)
    date = db.Column(db.Date, nullable=True)
    note = db.Column(db.String(300), nullable=True)
    recorded_by = db.Column(db.Integer, nullable=True)
    student = db.relationship('Student')


class CalendarEvent(db.Model):
    __tablename__ = 'calendar_event'
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    event_date = db.Column(db.String(20), nullable=False)
    description = db.Column(db.Text, nullable=True)
    image = db.Column(db.String(255), nullable=True)


class DutyAssignment(db.Model):
    __tablename__ = 'duty_assignment'
    id = db.Column(db.Integer, primary_key=True)
    teacher_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=False)
    duty_type = db.Column(db.String(50), nullable=False)
    week_start = db.Column(db.Date, nullable=False)
    notes = db.Column(db.String(300), nullable=True)
    assigned_by = db.Column(db.Integer, nullable=False)
    teacher = db.relationship('UserAccount', foreign_keys=[teacher_id])


class Subject(db.Model):
    __tablename__ = 'subject'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), nullable=False)
    code = db.Column(db.String(20), nullable=True)
    is_core = db.Column(db.Boolean, nullable=False, default=False)
    school_section = db.Column(db.String(20), nullable=False, default='Junior')


class SubjectTeacherAssignment(db.Model):
    __tablename__ = 'subject_teacher_assignment'
    id = db.Column(db.Integer, primary_key=True)
    class_id = db.Column(db.Integer, db.ForeignKey('class_room.id'), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey('subject.id'), nullable=False)
    teacher_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=False)
    assigned_by = db.Column(db.Integer, nullable=False)
    class_room = db.relationship('ClassRoom')
    subject = db.relationship('Subject')
    teacher = db.relationship('UserAccount')


class AcademicResult(db.Model):
    """One mark for one student: an Assignment or an Exam, in one subject and term."""
    __tablename__ = 'academic_result'
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.id'), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey('subject.id'), nullable=False)
    term = db.Column(db.String(50), nullable=False)
    score = db.Column(db.Integer, nullable=False)
    grade_letter = db.Column(db.String(5), nullable=False)
    remarks = db.Column(db.Text, nullable=True)
    assessment_type = db.Column(db.String(20), nullable=True)   # 'Assignment' or 'Exam'
    title = db.Column(db.String(100), nullable=True)            # e.g. "Assignment 2", "Mid-term"
    recorded_by = db.Column(db.Integer, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.now)
    subject = db.relationship('Subject')
    student = db.relationship('Student')


class TimetableEntry(db.Model):
    __tablename__ = 'timetable_entry'
    id = db.Column(db.Integer, primary_key=True)
    class_id = db.Column(db.Integer, db.ForeignKey('class_room.id'), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey('subject.id'), nullable=False)
    day_of_week = db.Column(db.String(10), nullable=False)
    start_time = db.Column(db.String(10), nullable=False)
    end_time = db.Column(db.String(10), nullable=False)
    teacher_name = db.Column(db.String(100), nullable=True)
    teacher_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=True)
    class_room = db.relationship('ClassRoom')
    subject = db.relationship('Subject')


class ExamSchedule(db.Model):
    __tablename__ = 'exam_schedule'
    id = db.Column(db.Integer, primary_key=True)
    class_id = db.Column(db.Integer, db.ForeignKey('class_room.id'), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey('subject.id'), nullable=False)
    title = db.Column(db.String(100), nullable=False)
    exam_date = db.Column(db.Date, nullable=False)
    start_time = db.Column(db.String(10), nullable=False)
    end_time = db.Column(db.String(10), nullable=False)
    venue = db.Column(db.String(100), nullable=True)
    class_room = db.relationship('ClassRoom')
    subject = db.relationship('Subject')


class Message(db.Model):
    __tablename__ = 'message'
    id = db.Column(db.Integer, primary_key=True)
    sender_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=False)
    recipient_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=False)
    subject = db.Column(db.String(150), nullable=False)
    body = db.Column(db.Text, nullable=False)
    sent_at = db.Column(db.DateTime, default=db.func.now())
    is_read = db.Column(db.Boolean, default=False)
    is_broadcast = db.Column(db.Boolean, nullable=True, default=False)
    # Each end of a conversation has an independent, recoverable delete.
    sender_deleted_at = db.Column(db.DateTime, nullable=True)
    recipient_deleted_at = db.Column(db.DateTime, nullable=True)
    sender = db.relationship('UserAccount', foreign_keys=[sender_id])
    recipient = db.relationship('UserAccount', foreign_keys=[recipient_id])


class StaffAttendance(db.Model):
    """Clock-in/out records, captured with the phone/laptop GPS position."""
    __tablename__ = 'staff_attendance'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=False)
    clock_in = db.Column(db.DateTime, nullable=False, default=db.func.now())
    clock_out = db.Column(db.DateTime, nullable=True)
    in_lat = db.Column(db.Float, nullable=True)
    in_lng = db.Column(db.Float, nullable=True)
    in_on_site = db.Column(db.Boolean, nullable=True)     # None = school location not configured
    out_lat = db.Column(db.Float, nullable=True)
    out_lng = db.Column(db.Float, nullable=True)
    out_on_site = db.Column(db.Boolean, nullable=True)
    user = db.relationship('UserAccount')


class Payslip(db.Model):
    __tablename__ = 'payslip'
    id = db.Column(db.Integer, primary_key=True)
    staff_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=False)
    month = db.Column(db.String(7), nullable=False)          # 'YYYY-MM'
    basic_salary = db.Column(db.Float, nullable=False)
    allowances = db.Column(db.Float, nullable=False, default=0)
    deductions = db.Column(db.Float, nullable=False, default=0)
    net_pay = db.Column(db.Float, nullable=False)
    notes = db.Column(db.String(300), nullable=True)
    created_by = db.Column(db.Integer, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.now)
    staff = db.relationship('UserAccount', foreign_keys=[staff_id])


class StaffDocument(db.Model):
    __tablename__ = 'staff_document'
    id = db.Column(db.Integer, primary_key=True)
    staff_id = db.Column(db.Integer, db.ForeignKey('user_account.id'), nullable=False)
    document_type = db.Column(db.String(80), nullable=False)
    file_name = db.Column(db.String(255), nullable=False)
    uploaded_by = db.Column(db.Integer, nullable=False)
    uploaded_at = db.Column(db.DateTime, default=datetime.now)
    staff = db.relationship('UserAccount', foreign_keys=[staff_id])


class SystemSetting(db.Model):
    """Small set of persistent, IT-managed privacy and security settings."""
    __tablename__ = 'system_setting'
    key = db.Column(db.String(80), primary_key=True)
    value = db.Column(db.String(20), nullable=False, default='true')


class ReportCardNote(db.Model):
    """Vice Principal comment saved per student and term for printed reports."""
    __tablename__ = 'report_card_note'
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.id'), nullable=False)
    term = db.Column(db.String(80), nullable=False)
    comment = db.Column(db.Text, nullable=False, default='')
    assessment_remark = db.Column(db.Text, nullable=True)     # Vice Principal remark under the Assessment category
    exam_remark = db.Column(db.Text, nullable=True)           # Vice Principal remark under the Exam category
    class_teacher_signature = db.Column(db.String(120), nullable=False, default='')
    vice_principal_signature = db.Column(db.String(120), nullable=False, default='')
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)
    __table_args__ = (db.UniqueConstraint('student_id', 'term', name='uq_report_card_note_student_term'),)
    student = db.relationship('Student')


class GradeBand(db.Model):
    """Vice-Principal-managed mark thresholds used for automatic letter grades."""
    __tablename__ = 'grade_band'
    id = db.Column(db.Integer, primary_key=True)
    letter = db.Column(db.String(5), unique=True, nullable=False)
    min_score = db.Column(db.Integer, nullable=False)
