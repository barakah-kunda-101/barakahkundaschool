from datetime import date, datetime, timedelta

from flask import Blueprint, request, jsonify, session, current_app

from extensions import db
from models import (
    Student, Attendance, Behavior, CalendarEvent, ClassRoom, StaffAttendance,
    UserAccount, ATTENDANCE_STATUSES, STAFF_ROLES, AcademicResult, SystemSetting,
)
from routes.helpers import (api_roles, teacher_class_ids, parse_date, body_ints, get_or_none,
                            save_event_image, delete_event_image)
from flask import url_for

api_bp = Blueprint('api', __name__, url_prefix='/api')


STUDENT_ANALYSIS_ROLES = ('Admin', 'Management', 'Teacher', 'Principal', 'Vice Principal', 'IT Admin')


def _teacher_may_use_class(class_id):
    return class_id in teacher_class_ids(session['user_id'])


@api_bp.route('/student-analysis/search', methods=['GET'])
@api_roles(*STUDENT_ANALYSIS_ROLES)
def student_analysis_search():
    query_text = (request.args.get('q') or '').strip()
    if len(query_text) < 2:
        return jsonify([])
    query = Student.query.filter(Student.full_name.ilike(f'%{query_text}%'))
    if session['role'] == 'Teacher':
        query = query.filter(Student.class_id.in_(list(teacher_class_ids(session['user_id'])) or [0]))
    return jsonify([{"id": student.id, "full_name": student.full_name,
                     "class_name": student.class_room.class_name if student.class_room else 'No class'}
                    for student in query.order_by(Student.full_name).limit(12).all()])


@api_bp.route('/student-analysis/<int:student_id>', methods=['GET'])
@api_roles(*STUDENT_ANALYSIS_ROLES)
def student_analysis(student_id):
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"message": "Student not found."}), 404
    if session['role'] == 'Teacher' and student.class_id not in teacher_class_ids(session['user_id']):
        return jsonify({"message": "That student is not in one of your classes."}), 403

    today = date.today()
    week_start = date.fromordinal(today.toordinal() - 6)
    week_attendance = Attendance.query.filter(Attendance.student_id == student.id,
        Attendance.date >= week_start, Attendance.date <= today).order_by(Attendance.date.desc(), Attendance.session).all()
    week_behavior = Behavior.query.filter(Behavior.student_id == student.id,
        Behavior.date >= week_start, Behavior.date <= today).order_by(Behavior.date.desc(), Behavior.id.desc()).all()
    month_index = today.year * 12 + today.month - 1
    first_month_index = month_index - 5
    start_year, start_month_zero = divmod(first_month_index, 12)
    months_start = date(start_year, start_month_zero + 1, 1)
    monthly_rows = Attendance.query.filter(Attendance.student_id == student.id,
        Attendance.date >= months_start, Attendance.date <= today).all()
    monthly = []
    for offset in range(6):
        index = first_month_index + offset
        year, month_zero = divmod(index, 12)
        month = month_zero + 1
        records = [row for row in monthly_rows if row.date.year == year and row.date.month == month]
        attended = sum(1 for row in records if row.status in ('present', 'late'))
        finalized = sum(1 for row in records if row.status not in ('pending_absent', 'pending_late'))
        monthly.append({"month": f'{year:04d}-{month:02d}', "entries": len(records), "present_or_late": attended,
            "authorized_absent": sum(1 for row in records if row.status == 'authorized_absent'),
            "unauthorized_absent": sum(1 for row in records if row.status == 'unauthorized_absent'),
            "pending_confirmation": sum(1 for row in records if row.status in ('pending_absent', 'pending_late')),
            "late": sum(1 for row in records if row.status == 'late'),
            "attendance_rate": round(attended / finalized * 100, 1) if finalized else None})
    return jsonify({
        "student": {"id": student.id, "full_name": student.full_name,
                    "class_name": student.class_room.class_name if student.class_room else 'No class',
                    "grade_name": student.class_room.grade.grade_name if student.class_room else ''},
        "week_start": week_start.isoformat(), "week_end": today.isoformat(),
        "weekly_attendance": [{"date": row.date.isoformat() if row.date else '', "session": row.session,
            "status": row.status, "confirmation_reason": row.confirmation_reason or ''} for row in week_attendance],
        "weekly_behavior": [{"date": row.date.isoformat() if row.date else '',
            "kind": 'positive' if (row.positive_points or 0) > 0 else 'negative',
            "discipline_level": row.discipline_level, "category": row.misconduct_category or '',
            "sanction": row.sanction or '', "note": row.note or ''} for row in week_behavior],
        "monthly_attendance": monthly,
    })


# ---------------------------------------------------- teacher: my classes
@api_bp.route('/teacher/classes', methods=['GET'])
@api_roles('Teacher', 'Admin')
def teacher_classes():
    if session['role'] == 'Admin':
        rooms = ClassRoom.query.order_by(ClassRoom.class_name).all()
    else:
        ids = teacher_class_ids(session['user_id'])
        rooms = ClassRoom.query.filter(ClassRoom.id.in_(list(ids))).order_by(ClassRoom.class_name).all() if ids else []
    return jsonify([{
        "id": c.id, "class_name": c.class_name, "grade_name": c.grade.grade_name,
        "grade_level": c.grade.grade_level, "grade_id": c.grade_id,
        "student_count": Student.query.filter_by(class_id=c.id).count(),
        "class_teacher": c.teacher.display_name if c.teacher else 'Not assigned',
        "is_class_teacher": c.teacher_id == session['user_id'],
    } for c in rooms])


# ------------------------------------------------- daily student attendance
@api_bp.route('/attendance/class/<int:class_id>', methods=['GET'])
@api_roles('Teacher', 'Admin', 'Management', 'Vice Principal', 'Principal')
def class_attendance(class_id):
    """Roster for one class on one day, with any status already saved."""
    if session['role'] == 'Teacher' and not _teacher_may_use_class(class_id):
        return jsonify({"message": "That is not one of your classes."}), 403
    day = parse_date(request.args.get('date'), default=date.today())
    if day is None:
        return jsonify({"message": "Invalid date."}), 400
    if session['role'] == 'Teacher':
        room = db.session.get(ClassRoom, class_id)
        if not room or room.teacher_id != session['user_id']:
            return jsonify({"message": "Only the class teacher can enter the daily register."}), 403

    students = Student.query.filter_by(class_id=class_id).order_by(Student.full_name).all()
    session_name = request.args.get('session', 'morning')
    if session_name not in ('morning', 'afternoon'):
        return jsonify({"message": "Session must be morning or afternoon."}), 400
    saved = {a.student_id: a.status for a in Attendance.query.filter(
        Attendance.date == day,
        Attendance.session == session_name,
        Attendance.student_id.in_([s.id for s in students] or [0])).all()}
    return jsonify([{"student_id": s.id, "full_name": s.full_name, "status": saved.get(s.id)}
                    for s in students])


def _weekly_attendance_access(class_id):
    room = db.session.get(ClassRoom, class_id)
    if not room:
        return None, (jsonify({"message": "Class not found."}), 404)
    if session['role'] == 'Teacher' and room.teacher_id != session['user_id']:
        return None, (jsonify({"message": "Weekly attendance is available only for your assigned class."}), 403)
    return room, None


@api_bp.route('/attendance/week/class/<int:class_id>', methods=['GET'])
@api_roles('Teacher', 'Admin')
def weekly_class_attendance(class_id):
    room, error = _weekly_attendance_access(class_id)
    if error:
        return error
    week_start = parse_date(request.args.get('week_start'))
    if not week_start:
        return jsonify({"message": "Choose a valid week."}), 400
    week_start = week_start - timedelta(days=week_start.weekday())
    today = date.today()
    if week_start > today - timedelta(days=today.weekday()):
        return jsonify({"message": "You cannot load a future school week."}), 400
    students = Student.query.filter_by(class_id=class_id).order_by(Student.full_name).all()
    week_end = week_start + timedelta(days=4)
    rows = Attendance.query.filter(
        Attendance.student_id.in_([s.id for s in students] or [0]),
        Attendance.date >= week_start, Attendance.date <= week_end,
        Attendance.session.in_(('morning', 'afternoon'))).all()
    saved = {f'{row.student_id}:{row.date.isoformat()}:{row.session}': row.status for row in rows}
    days = []
    for offset in range(5):
        day = week_start + timedelta(days=offset)
        days.append({"date": day.isoformat(), "label": day.strftime('%a %d %b'), "available": day <= today})
    output = []
    for student in students:
        marks = {name: [saved.get(f'{student.id}:{day["date"]}:{name}') for day in days]
                 for name in ('morning', 'afternoon')}
        all_marks = marks['morning'] + marks['afternoon']
        present = all_marks.count('present')
        late = all_marks.count('late')
        absent = sum(mark in ('pending_absent', 'authorized_absent', 'unauthorized_absent') for mark in all_marks)
        marked = sum(mark is not None for mark in all_marks)
        output.append({"student_id": student.id, "student": student.full_name,
                       "student_code": student.student_code or '', "marks": marks,
                       "present": present, "absent": absent, "late": late,
                       "attendance_percent": round((present + late) * 100 / marked, 1) if marked else None})
    return jsonify({"class_name": f'{room.grade.grade_name} {room.class_name}',
                    "week_start": week_start.isoformat(), "week_end": week_end.isoformat(),
                    "days": days, "students": output})


@api_bp.route('/attendance/week', methods=['POST'])
@api_roles('Teacher', 'Admin')
def save_weekly_attendance():
    data = request.get_json(silent=True) or {}
    parsed = body_ints(data, 'class_id')
    class_id = parsed.get('class_id')
    room, error = _weekly_attendance_access(class_id) if class_id else (None, (jsonify({"message": "Choose a class."}), 400))
    if error:
        return error
    week_start = parse_date(data.get('week_start'))
    if not week_start or week_start.weekday() != 0:
        return jsonify({"message": "Choose the Monday of a valid week."}), 400
    today = date.today()
    if week_start > today - timedelta(days=today.weekday()):
        return jsonify({"message": "You cannot save attendance for a future week."}), 400
    students = Student.query.filter_by(class_id=class_id).all()
    student_ids = {s.id for s in students}
    allowed_days = [week_start + timedelta(days=i) for i in range(5)
                    if week_start + timedelta(days=i) <= today]
    sessions = ('morning', 'afternoon')
    records = data.get('records')
    if not isinstance(records, list) or not records:
        return jsonify({"message": "Load the weekly sheet and mark each student for each school day so far."}), 400
    expected = {(sid, day, name) for sid in student_ids for day in allowed_days for name in sessions}
    submitted = set()
    normalized = []
    for item in records:
        if not isinstance(item, dict):
            return jsonify({"message": "The attendance sheet contains an invalid row."}), 400
        try:
            sid = int(item.get('student_id'))
        except (TypeError, ValueError):
            return jsonify({"message": "The attendance sheet contains an invalid student."}), 400
        day = parse_date(item.get('date'))
        session_name = item.get('session')
        status = item.get('status')
        if not day or (sid, day, session_name) not in expected or status not in ('present', 'pending_absent', 'pending_late', 'late', 'authorized_absent', 'unauthorized_absent'):
            return jsonify({"message": "Choose Present or Absent for each available student and day."}), 400
        if (sid, day, session_name) in submitted:
            return jsonify({"message": "The attendance sheet contains a duplicate student and date."}), 400
        submitted.add((sid, day, session_name))
        normalized.append((sid, day, session_name, status))
    if submitted != expected:
        return jsonify({"message": "Mark every student for each school day so far before saving the weekly sheet."}), 400
    is_admin = session['role'] == 'Admin'
    for sid, day, session_name, status in normalized:
        row = Attendance.query.filter_by(student_id=sid, date=day, session=session_name).first()
        if row and row.confirmed_by and not is_admin:
            if row.status != status:
                return jsonify({"message": "A confirmed absence cannot be changed from the weekly sheet. Ask an Admin to correct it."}), 400
            continue
        if status == 'pending_late':
            if not row or row.status != status:
                return jsonify({"message": "Only an existing pending mark can keep that status."}), 400
            continue
        if status in ('late', 'authorized_absent', 'unauthorized_absent'):
            if not row or row.status != status or not row.confirmed_by:
                return jsonify({"message": "Only an existing Admin-confirmed mark can use that status."}), 400
        if row:
            row.status = status
            row.marked_by = session['user_id']
            if is_admin:
                row.confirmed_by = None
                row.confirmed_at = None
                row.confirmation_reason = None
                row.absence_authorized = None
        else:
            db.session.add(Attendance(student_id=sid, status=status, date=day,
                                      session=session_name, marked_by=session['user_id']))
    db.session.commit()
    return jsonify({"message": f"Morning and afternoon attendance saved for {len(student_ids)} students across {len(allowed_days)} school days. Absences await Admin confirmation."}), 201


@api_bp.route('/attendance/reminders', methods=['GET'])
@api_roles('Teacher')
def attendance_reminders():
    today = date.today()
    if today.weekday() > 4:
        return jsonify({"date": today.isoformat(), "school_day": False, "classes": []})
    rooms = ClassRoom.query.filter_by(teacher_id=session['user_id']).order_by(ClassRoom.class_name).all()
    reminders = []
    for room in rooms:
        students = Student.query.filter_by(class_id=room.id).all()
        student_ids = {student.id for student in students}
        if not student_ids:
            continue
        rows = Attendance.query.filter(Attendance.student_id.in_(student_ids),
                                       Attendance.date == today,
                                       Attendance.session.in_(('morning', 'afternoon'))).all()
        saved_by_session = {
            name: {row.student_id for row in rows if row.session == name}
            for name in ('morning', 'afternoon')
        }
        missing = [name for name in ('morning', 'afternoon')
                   if not student_ids.issubset(saved_by_session[name])]
        reminders.append({"class_id": room.id, "class_name": room.class_name,
                          "grade_name": room.grade.grade_name, "missing_sessions": missing})
    return jsonify({"date": today.isoformat(), "school_day": True, "classes": reminders})


@api_bp.route('/attendance', methods=['POST'])
@api_roles('Teacher', 'Admin')
def save_attendance():
    """Save (or correct) a whole class's attendance for a day."""
    data = body_ints(request.json, 'class_id')
    class_id = data.get('class_id')
    is_admin = session['role'] == 'Admin'
    if not class_id or (not is_admin and not _teacher_may_use_class(class_id)):
        return jsonify({"message": "That is not one of your classes."}), 403
    day = parse_date(data.get('date'))
    session_name = data.get('session', 'morning')
    if session_name not in ('morning', 'afternoon'):
        return jsonify({"message": "Session must be morning or afternoon."}), 400
    if day is None:
        return jsonify({"message": "Choose a valid date."}), 400
    if day > date.today():
        return jsonify({"message": "You cannot take attendance for a future date."}), 400
    if day.weekday() > 4:
        return jsonify({"message": "Student registers are for Monday to Friday."}), 400
    if not is_admin:
        room = db.session.get(ClassRoom, class_id)
        if not room or room.teacher_id != session['user_id']:
            return jsonify({"message": "Only the class teacher can enter the daily register."}), 403

    records = data.get('records') or []
    if not records:
        return jsonify({"message": "There is no attendance to save."}), 400

    class_student_ids = {s.id for s in Student.query.filter_by(class_id=class_id).all()}
    submitted_ids = {rec.get('student_id') for rec in records if isinstance(rec, dict)}
    if submitted_ids != class_student_ids:
        return jsonify({"message": "Submit a register status for every student in the class."}), 400
    saved = 0
    for rec in records:
        sid, status = rec.get('student_id'), rec.get('status')
        if status == 'absent':
            status = 'pending_absent'
        if sid not in class_student_ids or status not in ('present', 'pending_absent'):
            return jsonify({"message": "Teachers can mark a student present or absent. The Admin confirms lateness."}), 400
        row = Attendance.query.filter_by(student_id=sid, date=day, session=session_name).first()
        if row:
            if row.confirmed_by and not is_admin:
                continue
            row.status, row.marked_by = status, session['user_id']
            if is_admin:
                row.confirmed_by = None
                row.confirmed_at = None
                row.confirmation_reason = None
                row.absence_authorized = None
        else:
            db.session.add(Attendance(student_id=sid, status=status, date=day, session=session_name, marked_by=session['user_id']))
        saved += 1
    db.session.commit()
    return jsonify({"message": f"{session_name.title()} attendance submitted for {saved} students on {day.isoformat()}. The Admin will confirm each absence as late or absent."}), 201


@api_bp.route('/attendance/pending', methods=['GET'])
@api_roles('Admin')
def pending_absences():
    rows = Attendance.query.join(Student).filter(Attendance.status.in_(('pending_absent', 'pending_late'))).order_by(Attendance.date, Student.full_name).all()
    return jsonify([{"id": a.id, "student_id": a.student_id, "student_name": a.student.full_name,
        "class_name": a.student.class_room.class_name if a.student.class_room else '', "date": a.date.isoformat(),
        "session": a.session, "status": a.status,
        "class_teacher": UserAccount.query.get(a.marked_by).display_name if a.marked_by and UserAccount.query.get(a.marked_by) else ''} for a in rows])


@api_bp.route('/attendance/<int:attendance_id>/confirm', methods=['POST'])
@api_roles('Admin')
def confirm_absence(attendance_id):
    row = db.session.get(Attendance, attendance_id)
    if not row or row.status not in ('pending_absent', 'pending_late'):
        return jsonify({"message": "Pending attendance confirmation not found."}), 404
    data = request.json or {}
    if row.status == 'pending_late' or data.get('outcome') == 'late':
        note = (data.get('reason') or '').strip()
        if not note:
            return jsonify({"message": "Enter a lateness reason or select Other."}), 400
        row.status = 'late'
        row.confirmation_reason = note[:80]
        row.confirmed_by = session['user_id']
        row.confirmed_at = datetime.now()
        db.session.commit()
        return jsonify({"message": "Lateness confirmed and attendance finalized."})
    authorized = data.get('authorized')
    if not isinstance(authorized, bool):
        return jsonify({"message": "Choose whether the absence is authorized."}), 400
    reason = (data.get('reason') or '').strip()
    allowed_reasons = ({'Sick', 'Funeral', 'Other'} if authorized else
                       {'Left school before time', 'Stayed home without informing school', 'Other'})
    if reason not in allowed_reasons:
        return jsonify({"message": "Choose a reason that matches the authorization decision."}), 400
    row.status = 'authorized_absent' if authorized else 'unauthorized_absent'
    row.absence_authorized = authorized
    row.confirmation_reason = reason
    row.confirmed_by = session['user_id']
    row.confirmed_at = datetime.now()
    db.session.commit()
    return jsonify({"message": "Absence confirmed and attendance finalized."})


@api_bp.route('/attendance', methods=['GET'])
@api_roles('Admin', 'Management', 'Principal', 'Vice Principal', 'IT Admin')
def get_attendance():
    query = Attendance.query.join(Student)
    day = parse_date(request.args.get('date'))
    if day:
        query = query.filter(Attendance.date == day)
    class_id = request.args.get('class_id', type=int)
    if class_id:
        query = query.filter(Student.class_id == class_id)
    rows = query.order_by(Attendance.date.desc(), Attendance.id.desc()).limit(300).all()
    return jsonify([{
        "id": a.id, "student_id": a.student_id, "student_name": a.student.full_name,
        "class_name": a.student.class_room.class_name if a.student.class_room else '',
        "date": a.date.isoformat() if a.date else '', "session": a.session, "status": a.status,
        "confirmation_reason": a.confirmation_reason or '',
    } for a in rows])


@api_bp.route('/attendance/report', methods=['GET'])
@api_roles('Teacher', 'Admin', 'Principal', 'Vice Principal', 'IT Admin')
def attendance_period_report():
    class_id = request.args.get('class_id', type=int)
    start = parse_date(request.args.get('start'))
    end = parse_date(request.args.get('end'))
    room = db.session.get(ClassRoom, class_id) if class_id else None
    if not room or not start or not end or start > end:
        return jsonify({"message": "Choose a class and a valid date range."}), 400
    if session.get('role') == 'Teacher':
        if room.teacher_id != session['user_id']:
            return jsonify({"message": "Attendance reports are available only for your assigned classes."}), 403
    rows = (Attendance.query.join(Student).filter(Student.class_id == class_id,
            Attendance.date >= start, Attendance.date <= end).order_by(Student.full_name).all())
    report = {}
    for row in rows:
        item = report.setdefault(row.student_id, {"student": row.student.full_name, "present": 0,
            "late": 0, "authorized_absent": 0, "unauthorized_absent": 0, "pending": 0})
        if row.status in ('present', 'late', 'authorized_absent', 'unauthorized_absent'):
            item[row.status] += 1
        else:
            item['pending'] += 1
    for item in report.values():
        attended = item['present'] + item['late']
        total = attended + item['authorized_absent'] + item['unauthorized_absent'] + item['pending']
        item['attendance_percent'] = round(attended * 100 / total, 1) if total else 0
    return jsonify({"class_name": f"{room.grade.grade_name} {room.class_name}",
                    "start": start.isoformat(), "end": end.isoformat(), "students": list(report.values())})


# ---------------------------------------------------------------- behaviour
@api_bp.route('/behavior', methods=['POST'])
@api_roles('Teacher', 'Admin')
def add_behavior():
    data = body_ints(request.json, 'student_id')
    student = get_or_none(Student, data.get('student_id'))
    if not student:
        return jsonify({"message": "Choose a student."}), 400
    if session['role'] == 'Teacher' and student.class_id not in teacher_class_ids(session['user_id']):
        return jsonify({"message": "That student is not in one of your classes."}), 403

    kind = data.get('kind')
    if kind not in ('positive', 'negative'):
        return jsonify({"message": "Choose positive or negative behaviour."}), 400
    try:
        points = int(data.get('points'))
    except (TypeError, ValueError):
        return jsonify({"message": "Points must be a number."}), 400
    if not 1 <= points <= 10:
        return jsonify({"message": "Points must be between 1 and 10."}), 400
    note = (data.get('note') or '').strip()
    if not note:
        return jsonify({"message": "Please describe what happened."}), 400

    discipline_level = None
    misconduct_category = None
    sanction = None
    if kind == 'negative':
        try:
            discipline_level = int(data.get('discipline_level'))
        except (TypeError, ValueError):
            discipline_level = None
        misconduct_category = (data.get('misconduct_category') or '').strip()
        sanction = (data.get('sanction') or '').strip()
        categories = {
            1: {'Lateness', 'Talking in class', 'Missing homework', 'Minor uniform issue', 'Other Level 1'},
            2: {'Disrespect to staff', 'Vulgar language', 'Repeated lateness', 'Truancy', 'Minor vandalism', 'Other Level 2'},
            3: {'Bullying', 'Fighting', 'Cheating', 'Defiance', 'Misuse of technology', 'Other Level 3'},
            4: {'Possession of drugs or weapons', 'Theft', 'Major vandalism', 'Endangering others', 'Other Level 4'},
        }
        sanctions = {
            1: {'Sent home after 8:15', 'Verbal warning', 'Behaviour log note', 'Counselling', 'Confiscate item for one week', 'Permanent seizure after repeated use'},
            2: {'Written warning', 'Detention', 'Notify parent', 'Loss of privileges', 'Restorative justice'},
            3: ({'Two-day internal suspension + parent meeting before return + counselling', 'Two-day external suspension + parent meeting before return + counselling', 'Longer suspension if a student is hurt + parent meeting before return + counselling'} if misconduct_category == 'Fighting' else {'Parent meeting', 'Counselling', 'Disciplinary review'}),
            4: {'Temporary exclusion', 'Permanent exclusion', 'Refer to school board of trustees'},
        }
        if discipline_level not in categories or misconduct_category not in categories[discipline_level]:
            return jsonify({"message": "Choose a misconduct category that matches its discipline level."}), 400
        if sanction not in sanctions[discipline_level]:
            return jsonify({"message": "Choose a sanction listed for the selected discipline level."}), 400

    day = parse_date(data.get('date'), default=date.today())
    if day is None or day > date.today():
        return jsonify({"message": "Choose a valid date (not in the future)."}), 400

    db.session.add(Behavior(
        student_id=student.id, date=day, note=note[:300], recorded_by=session['user_id'],
        positive_points=points if kind == 'positive' else 0,
        negative_points=points if kind == 'negative' else 0,
        discipline_level=discipline_level, misconduct_category=misconduct_category,
        sanction=sanction,
    ))
    db.session.commit()
    return jsonify({"message": f"Behaviour recorded for {student.full_name}."}), 201


@api_bp.route('/behavior', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'Principal', 'Vice Principal', 'IT Admin')
def get_behavior():
    query = Behavior.query.join(Student)
    class_id = request.args.get('class_id', type=int)
    if session['role'] == 'Teacher':
        allowed = teacher_class_ids(session['user_id'])
        if class_id is not None and class_id not in allowed:
            return jsonify({"message": "That is not one of your classes."}), 403
        query = query.filter(Student.class_id.in_(list(allowed) or [0]))
    if class_id is not None:
        query = query.filter(Student.class_id == class_id)

    names = {u.id: u.display_name for u in UserAccount.query.all()}
    rows = query.order_by(Behavior.date.desc(), Behavior.id.desc()).limit(200).all()
    return jsonify([{
        "id": b.id, "student_id": b.student_id, "student_name": b.student.full_name,
        "class_name": b.student.class_room.class_name if b.student.class_room else '',
        "date": b.date.isoformat() if b.date else '',
        "kind": "positive" if (b.positive_points or 0) > 0 else "negative",
        "points": (b.positive_points or 0) or (b.negative_points or 0),
        "discipline_level": b.discipline_level,
        "misconduct_category": b.misconduct_category or '',
        "sanction": b.sanction or '',
        "note": b.note or '', "teacher": names.get(b.recorded_by, ''),
    } for b in rows])


# ------------------------------------------------------------------ events
@api_bp.route('/events', methods=['GET'])
@api_roles()
def get_events():
    events = CalendarEvent.query.order_by(CalendarEvent.event_date).all()
    return jsonify([{"id": e.id, "title": e.title, "event_date": e.event_date,
                     "description": e.description or '',
                     "image_url": url_for('static', filename='uploads/events/' + e.image) if e.image else None}
                    for e in events])


@api_bp.route('/admin/add-event', methods=['POST'])
@api_roles('Admin', 'Principal', 'IT Admin')
def add_event():
    data = request.form if request.form else (request.json or {})
    if not (data.get('title') or '').strip() or parse_date(data.get('event_date')) is None:
        return jsonify({"message": "A title and a valid date are required."}), 400
    try:
        image = save_event_image(request.files.get('image'))
    except ValueError as err:
        return jsonify({"message": str(err)}), 400
    db.session.add(CalendarEvent(title=data['title'].strip(), event_date=data['event_date'],
                                 description=(data.get('description') or '').strip(), image=image))
    db.session.commit()
    return jsonify({"message": "Calendar event scheduled successfully!"}), 201


@api_bp.route('/events/<int:event_id>', methods=['DELETE'])
@api_roles('Admin', 'Principal', 'IT Admin')
def delete_event(event_id):
    event = db.session.get(CalendarEvent, event_id)
    if not event:
        return jsonify({"message": "Event not found."}), 404
    delete_event_image(event.image)
    db.session.delete(event)
    db.session.commit()
    return jsonify({"message": "Event deleted."})


@api_bp.route('/events/<int:event_id>', methods=['PUT'])
@api_roles('Admin', 'Principal', 'IT Admin')
def update_event(event_id):
    event = db.session.get(CalendarEvent, event_id)
    if not event:
        return jsonify({"message": "Event not found."}), 404
    data = request.form if request.form else (request.json or {})
    if not (data.get('title') or '').strip() or parse_date(data.get('event_date')) is None:
        return jsonify({"message": "A title and a valid date are required."}), 400
    new_image = None
    try:
        new_image = save_event_image(request.files.get('image'))
    except ValueError as err:
        return jsonify({"message": str(err)}), 400
    event.title = data['title'].strip()
    event.event_date = data['event_date']
    event.description = (data.get('description') or '').strip()
    if new_image:
        delete_event_image(event.image)
        event.image = new_image
    db.session.commit()
    return jsonify({"message": "Calendar event updated."})


# --------------------------------------------------------------- analytics
@api_bp.route('/analytics', methods=['GET'])
@api_roles(*STAFF_ROLES)
def get_analytics():
    total_students = Student.query.filter_by(status='active').count()

    all_behavior = Behavior.query.all()
    pos_points = sum(b.positive_points or 0 for b in all_behavior)
    neg_points = sum(b.negative_points or 0 for b in all_behavior)

    total_attendance = Attendance.query.count()
    if total_attendance:
        def pct(status):
            return round(Attendance.query.filter_by(status=status).count() / total_attendance * 100, 1)
        whole_attendance = pct('present')
        auth_pct, unauth_pct, late_pct = pct('authorized_absent'), pct('unauthorized_absent'), pct('late')
    else:
        whole_attendance = auth_pct = unauth_pct = late_pct = 0.0

    merit_score = round((whole_attendance * 2) + pos_points - neg_points)

    start = datetime.combine(date.today(), datetime.min.time())
    on_site = (StaffAttendance.query.filter(StaffAttendance.clock_in >= start,
                                            StaffAttendance.clock_out.is_(None)).count())

    return jsonify({
        "total_enrolled": total_students,
        "whole_attendance": whole_attendance,
        "auth_absent": auth_pct,
        "unauth_absent": unauth_pct,
        "late_arrivals": late_pct,
        "pos_points": pos_points,
        "neg_points": neg_points,
        "merit_score": f"{'+' if merit_score >= 0 else ''}{merit_score}",
        "total_staff": UserAccount.query.filter(UserAccount.role.in_(STAFF_ROLES)).count(),
        "staff_clocked_in": on_site,
        "total_classes": ClassRoom.query.count(),
    }), 200


@api_bp.route('/analytics/weekly', methods=['GET'])
@api_roles('IT Admin')
def weekly_analytics():
    end_day = date.today()
    start_day = end_day.fromordinal(end_day.toordinal() - 6)
    rows = Attendance.query.filter(Attendance.date >= start_day, Attendance.date <= end_day).all()
    results = AcademicResult.query.filter(AcademicResult.created_at >= datetime.combine(start_day, datetime.min.time())).count()
    staff_clocks = StaffAttendance.query.filter(StaffAttendance.clock_in >= datetime.combine(start_day, datetime.min.time())).count()
    counts = {key: sum(1 for row in rows if row.status == key) for key in
              ('present', 'pending_late', 'late', 'pending_absent', 'authorized_absent', 'unauthorized_absent')}
    return jsonify({"start_date": start_day.isoformat(), "end_date": end_day.isoformat(),
                    "attendance_records": len(rows), "attendance": counts,
                    "marks_entered": results, "staff_clock_ins": staff_clocks})


@api_bp.route('/system/privacy', methods=['GET', 'PUT'])
@api_roles('IT Admin')
def privacy_settings():
    keys = ('parent_attendance', 'parent_results')
    if request.method == 'PUT':
        data = request.json or {}
        for key in keys:
            if not isinstance(data.get(key), bool):
                return jsonify({"message": "Set both parent privacy options."}), 400
            setting = db.session.get(SystemSetting, key)
            if not setting:
                setting = SystemSetting(key=key)
                db.session.add(setting)
            setting.value = 'true' if data[key] else 'false'
        db.session.commit()
    values = {setting.key: setting.value == 'true' for setting in SystemSetting.query.filter(SystemSetting.key.in_(keys)).all()}
    # Results stay private until IT explicitly releases report cards to parents.
    return jsonify({key: values.get(key, key == 'parent_attendance') for key in keys})


@api_bp.route('/system/security', methods=['GET', 'PUT'])
@api_roles('IT Admin')
def security_settings():
    key = 'strong_passwords'
    if request.method == 'PUT':
        enabled = (request.json or {}).get(key)
        if not isinstance(enabled, bool):
            return jsonify({"message": "Choose whether to require passwords of at least 8 characters."}), 400
        setting = db.session.get(SystemSetting, key)
        if not setting:
            setting = SystemSetting(key=key)
            db.session.add(setting)
        setting.value = 'true' if enabled else 'false'
        db.session.commit()
    setting = db.session.get(SystemSetting, key)
    return jsonify({key: setting.value == 'true' if setting else False})


@api_bp.route('/system/gps', methods=['GET', 'PUT'])
@api_roles('IT Admin')
def gps_settings():
    defaults = {
        'gps_enabled': 'true',
        'gps_lat': str(current_app.config.get('SCHOOL_LAT', '')),
        'gps_lng': str(current_app.config.get('SCHOOL_LNG', '')),
        'gps_radius_m': str(current_app.config.get('SCHOOL_RADIUS_M', 200)),
    }
    if request.method == 'PUT':
        data = request.get_json(silent=True) or {}
        try:
            if not isinstance(data.get('gps_enabled'), bool):
                raise ValueError
            lat, lng, radius = float(data.get('gps_lat')), float(data.get('gps_lng')), float(data.get('gps_radius_m'))
            if not (-90 <= lat <= 90 and -180 <= lng <= 180 and 25 <= radius <= 50000):
                raise ValueError
        except (TypeError, ValueError):
            return jsonify({"message": "Enter valid GPS coordinates and a radius from 25 to 50,000 metres."}), 400
        defaults.update(gps_enabled='true' if data['gps_enabled'] else 'false',
                        gps_lat=str(lat), gps_lng=str(lng), gps_radius_m=str(radius))
        for key, value in defaults.items():
            setting = db.session.get(SystemSetting, key) or SystemSetting(key=key)
            setting.value = value
            db.session.add(setting)
        db.session.commit()
    saved = {s.key: s.value for s in SystemSetting.query.filter(SystemSetting.key.in_(defaults)).all()}
    return jsonify({**defaults, **saved, 'gps_enabled': saved.get('gps_enabled', 'true') == 'true'})
