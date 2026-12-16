from flask import Blueprint, request, jsonify, session

from extensions import db
from models import (
    Subject, AcademicResult, Student, Grade, ClassRoom, TimetableEntry,
    ExamSchedule, UserAccount, STAFF_ROLES, DutyAssignment, SubjectTeacherAssignment,
    section_for_grade_level, ReportCardNote, GradeBand, SystemSetting, DEFAULT_GRADE_BANDS,
)
from routes.helpers import (
    api_roles, teacher_class_ids, can_view_student, parent_children,
    current_user, parse_date, body_ints, get_or_none, photo_url,
)
from routes.services import (
    grade_letter, grade_remark, build_report_card, timetable_for_class, exam_dict, exams_for_class,
    performance_remark_for_gpa,
)

academics_bp = Blueprint('academics', __name__, url_prefix='/api')

# Any staff member except HR may receive a subject allocation. This list is
# independent of class-teacher assignments, so unassigned teachers are eligible.
SUBJECT_TEACHER_ROLES = tuple(role for role in STAFF_ROLES if role != 'HR')


@academics_bp.route('/grade-scale', methods=['GET', 'PUT'])
@api_roles('Vice Principal')
def grade_scale():
    defaults = [{'letter': letter, 'min_score': score} for letter, score in DEFAULT_GRADE_BANDS]
    if request.method == 'GET':
        rows = GradeBand.query.order_by(GradeBand.min_score.desc()).all()
        return jsonify([{'letter': b.letter, 'min_score': b.min_score} for b in rows] or defaults)
    data = request.get_json(silent=True) or {}
    bands = data.get('bands')
    if not isinstance(bands, list) or len(bands) != len(DEFAULT_GRADE_BANDS):
        return jsonify({'message': 'Enter all nine grade bands from A1 through F9.'}), 400
    clean, letters, thresholds = [], set(), set()
    try:
        for item in bands:
            letter = str(item.get('letter', '')).strip().upper()[:5]
            score = int(item.get('min_score'))
            if not letter or not 0 <= score <= 100 or letter in letters or score in thresholds:
                raise ValueError
            clean.append((letter, score)); letters.add(letter); thresholds.add(score)
    except (AttributeError, TypeError, ValueError):
        return jsonify({'message': 'Each grade needs a unique letter and a unique minimum mark from 0 to 100.'}), 400
    expected = [letter for letter, _score in DEFAULT_GRADE_BANDS]
    ordered = [dict(clean).get(letter) for letter in expected]
    if set(letters) != set(expected):
        return jsonify({'message': 'Use exactly these grades: A1, B2, B3, C4, C5, C6, D7, E8 and F9.'}), 400
    if ordered[-1] != 0 or any(ordered[index] <= ordered[index + 1] for index in range(len(ordered) - 1)):
        return jsonify({'message': 'Minimum marks must decrease from A1 through F9, and F9 must start at 0.'}), 400
    GradeBand.query.delete()
    for letter, score in clean:
        db.session.add(GradeBand(letter=letter, min_score=score))
    # Recalculate stored marks immediately so every screen and report uses the new scale.
    for result in AcademicResult.query.all():
        result.grade_letter = grade_letter(result.score)
    db.session.commit()
    return jsonify({'message': 'Grading scale saved. Existing marks and report cards have been recalculated.',
                    'bands': [{'letter': letter, 'min_score': score} for letter, score in sorted(clean, key=lambda x: -x[1])]})


@academics_bp.route('/vice-principal/report/<int:student_id>', methods=['GET'])
@api_roles('Vice Principal')
def vice_principal_student_report(student_id):
    """Build one term report from exam marks attached to this exact student ID."""
    student = db.session.get(Student, student_id)
    term = (request.args.get('term') or '').strip()[:50]
    class_id = request.args.get('class_id', type=int)
    grade_id = request.args.get('grade_id', type=int)
    if not student:
        return jsonify({'message': 'Student not found.'}), 404
    if not term or not class_id or not grade_id:
        return jsonify({'message': 'Choose a grade, class, student ID and term.'}), 400
    room = db.session.get(ClassRoom, class_id)
    if (not room or student.class_id != room.id or room.grade_id != grade_id
            or student.status != 'active'):
        return jsonify({'message': 'The selected student ID does not belong to that active class and grade.'}), 400

    # Mark records are keyed by student_id. This intentionally includes entries
    # recorded by every subject teacher for that student and selected term.
    all_exam_marks = (AcademicResult.query.filter_by(student_id=student.id, term=term,
                                                      assessment_type='Exam')
                      .order_by(AcademicResult.id.desc()).all())
    latest_exam_by_subject = {}
    for mark in all_exam_marks:
        latest_exam_by_subject.setdefault(mark.subject_id, mark)
    exam_marks = sorted(latest_exam_by_subject.values(), key=lambda mark: (mark.subject_id, mark.id))
    report_card = build_report_card(student, term, assessment_type='Exam', latest_only=True)
    scores_by_subject = {}
    for mark in exam_marks:
        scores_by_subject.setdefault(mark.subject_id, []).append(mark.score)
    avg_by_subject = {subject_id: round(sum(scores) / len(scores), 1)
                      for subject_id, scores in scores_by_subject.items()}
    subject_by_id = {allocation.subject.id: allocation.subject
                     for allocation in SubjectTeacherAssignment.query.filter_by(class_id=room.id).all()}
    for mark in exam_marks:
        subject_by_id.setdefault(mark.subject_id, mark.subject)
    marks_by_subject = {}
    for mark in exam_marks:
        marks_by_subject.setdefault(mark.subject_id, []).append({
            'score': mark.score, 'grade': grade_letter(mark.score),
        })

    subject_rows = []
    for subject in sorted(subject_by_id.values(), key=lambda item: item.name.casefold()):
        average = avg_by_subject.get(subject.id)
        scores = marks_by_subject.get(subject.id, [])
        subject_rows.append({
            'subject_id': subject.id, 'subject_name': subject.name, 'is_core': bool(subject.is_core),
            'exam_scores': scores, 'average': average,
            'grade': grade_letter(average) if average is not None else '—',
            'grade_remark': grade_remark(grade_letter(average)) if average is not None else '',
        })
    scored_avgs = [row['average'] for row in subject_rows if row['average'] is not None]
    total = round(sum(scored_avgs), 1) if scored_avgs else None
    overall = round(total / len(scored_avgs), 1) if total is not None else None

    is_junior = 7 <= room.grade.grade_level <= 9
    is_senior = 10 <= room.grade.grade_level <= 12
    roster = Student.query.filter_by(class_id=room.id, status='active').all()
    position, position_label = None, 'Not ranked'
    ranked = []
    for classmate in roster:
        card = build_report_card(classmate, term, assessment_type='Exam', latest_only=True)
        if is_junior and card['aggregate_complete']:
            ranked.append((classmate.id, card['aggregate']))
        elif is_senior:
            is_cumulative = card['cgpa_label'] == 'Cumulative GPA (CGPA)'
            classmate_gpa = (card['cgpa'] if is_cumulative and card['cgpa_complete']
                             else card['term_gpa'] if not is_cumulative and card['term_gpa_complete']
                             else None)
            if classmate_gpa is not None:
                ranked.append((classmate.id, classmate_gpa))
        elif not is_junior and not is_senior and card['has_marks']:
            ranked.append((classmate.id, card['average']))
    ranked.sort(key=lambda item: item[1], reverse=not is_junior)
    previous_score, current_rank = None, 0
    for index, (ranked_id, ranked_score) in enumerate(ranked, start=1):
        if previous_score is None or ranked_score != previous_score:
            current_rank = index
            previous_score = ranked_score
        if ranked_id == student.id:
            position = current_rank
            position_label = f'{current_rank} of {len(ranked)}'
            break
    is_cumulative_gpa = report_card['cgpa_label'] == 'Cumulative GPA (CGPA)'
    reported_gpa = (report_card['cgpa'] if is_cumulative_gpa and report_card['cgpa_complete']
                    else report_card['term_gpa'] if not is_cumulative_gpa and report_card['term_gpa_complete']
                    else None) if is_senior else None
    performance_remark = (report_card.get('junior_exam_remark', '') if is_junior
                          else performance_remark_for_gpa(reported_gpa) if is_senior else '')
    note = ReportCardNote.query.filter_by(student_id=student.id, term=term).first()
    return jsonify({
        'student_id': student.id,
        'student_number': student.student_code or f'ID-{student.id:05d}',
        'student_name': student.full_name,
        'photo_url': photo_url(student),
        'grade_name': room.grade.grade_name if room and room.grade else '',
        'grade_id': room.grade_id, 'grade_level': room.grade.grade_level,
        'is_junior': is_junior, 'is_senior': is_senior,
        'class_name': room.class_name if room else 'Not allocated',
        'class_size': len(roster),
        'kunda': student.kunda or '', 'term': term,
        'subjects': subject_rows, 'subject_count': len(subject_rows),
        'mark_count': len(exam_marks), 'total': total, 'average': overall,
        'overall_grade': grade_letter(overall) if overall is not None else '—',
        'overall_grade_remark': grade_remark(grade_letter(overall)) if overall is not None else '',
        'position': position, 'position_label': position_label,
        'aggregate': report_card['aggregate'],
        'aggregate_complete': report_card['aggregate_complete'],
        'aggregate_label': report_card['aggregate_label'],
        'performance_remark': performance_remark,
        'term_gpa': report_card['term_gpa'],
        'term_gpa_complete': report_card['term_gpa_complete'],
        'cgpa': report_card['cgpa'], 'cgpa_complete': report_card['cgpa_complete'],
        'cgpa_label': report_card['cgpa_label'], 'term_gpas': report_card['term_gpas'],
        'vice_principal_comment': note.comment if note else '',
        'assessment_remark': note.assessment_remark or '' if note else '',
        'exam_remark': note.exam_remark or '' if note else '',
        'class_teacher_signature': note.class_teacher_signature if note else '',
        'vice_principal_signature': note.vice_principal_signature if note else '',
    })


@academics_bp.route('/duties', methods=['GET', 'POST'])
@api_roles('Vice Principal', 'Principal', 'Management', 'Teacher')
def duties():
    if request.method == 'POST':
        if session['role'] != 'Vice Principal':
            return jsonify({"message": "Only the Vice Principal can assign weekly duties."}), 403
        data = body_ints(request.json, 'teacher_id')
        teacher = get_or_none(UserAccount, data.get('teacher_id'))
        week_start = parse_date(data.get('week_start'))
        duty_type = (data.get('duty_type') or '').strip()
        if not teacher or teacher.role != 'Teacher' or not week_start or week_start.weekday() != 0 or not duty_type:
            return jsonify({"message": "Choose a teacher, duty, and a Monday week starting date."}), 400
        db.session.add(DutyAssignment(teacher_id=teacher.id, duty_type=duty_type[:50], week_start=week_start,
            notes=(data.get('notes') or '').strip()[:300] or None, assigned_by=session['user_id']))
        db.session.commit()
        return jsonify({"message": "Weekly duty assigned."}), 201
    query = DutyAssignment.query
    if session['role'] == 'Teacher':
        query = query.filter_by(teacher_id=session['user_id'])
    return jsonify([{"id": d.id, "teacher": d.teacher.display_name, "duty_type": d.duty_type,
        "week_start": d.week_start.isoformat(), "notes": d.notes or ''}
        for d in query.order_by(DutyAssignment.week_start.desc(), DutyAssignment.id.desc()).limit(200).all()])


def _class_allowed_for_viewer(class_id):
    """Who may look at a class's timetable / exam list."""
    role = session.get('role')
    if role in ('Admin', 'Management', 'HR', 'Principal', 'Vice Principal', 'IT Admin'):
        return True
    if role == 'Teacher':
        return class_id in teacher_class_ids(session['user_id'])
    if role == 'Parent':
        user = current_user()
        return any(c.class_id == class_id for c in parent_children(user.email, user.parent_phone))
    return False


# ------------------------------------------------- grade levels & classes
@academics_bp.route('/grade-levels', methods=['GET'])
@api_roles(*STAFF_ROLES)
def get_grade_levels():
    levels = Grade.query.order_by(Grade.grade_level).all()
    return jsonify([{"id": g.id, "grade_level": g.grade_level, "grade_name": g.grade_name} for g in levels])


@academics_bp.route('/grade-levels', methods=['POST'])
@api_roles('Admin', 'Principal')
def add_grade_level():
    data = request.json or {}
    name = (data.get('grade_name') or '').strip()
    try:
        level = int(data.get('grade_level'))
    except (TypeError, ValueError):
        level = None
    if level is None or not name:
        return jsonify({"message": "Level number and name are required."}), 400
    if Grade.query.filter_by(grade_level=level).first():
        return jsonify({"message": f"Grade level {level} already exists."}), 409
    db.session.add(Grade(grade_level=level, grade_name=name))
    db.session.commit()
    return jsonify({"message": "Grade added to the system."}), 201


@academics_bp.route('/grade-levels/<int:grade_id>', methods=['PUT'])
@api_roles('Admin', 'Principal')
def update_grade_level(grade_id):
    grade = db.session.get(Grade, grade_id)
    if not grade:
        return jsonify({"message": "Grade not found."}), 404
    data = request.get_json(silent=True) or {}
    name = (data.get('grade_name') or '').strip()
    try:
        level = int(data.get('grade_level'))
    except (TypeError, ValueError):
        level = None
    if level is None or level < 1 or not name:
        return jsonify({"message": "Enter a valid level number and grade name."}), 400
    duplicate = Grade.query.filter(Grade.grade_level == level, Grade.id != grade.id).first()
    if duplicate:
        return jsonify({"message": f"Grade level {level} already exists."}), 409
    grade.grade_level, grade.grade_name = level, name
    db.session.commit()
    return jsonify({"message": "Grade updated."})


@academics_bp.route('/grade-levels/<int:grade_id>', methods=['DELETE'])
@api_roles('Admin', 'Principal')
def delete_grade_level(grade_id):
    grade = db.session.get(Grade, grade_id)
    if not grade:
        return jsonify({"message": "Grade not found."}), 404
    rooms = ClassRoom.query.filter_by(grade_id=grade.id).all()
    room_ids = [room.id for room in rooms]
    if room_ids and Student.query.filter(Student.class_id.in_(room_ids)).first():
        return jsonify({"message": "This grade still has students in its classes. Move or reassign them before deleting the grade."}), 409
    name = grade.grade_name
    if room_ids:
        TimetableEntry.query.filter(TimetableEntry.class_id.in_(room_ids)).delete(synchronize_session=False)
        ExamSchedule.query.filter(ExamSchedule.class_id.in_(room_ids)).delete(synchronize_session=False)
        SubjectTeacherAssignment.query.filter(SubjectTeacherAssignment.class_id.in_(room_ids)).delete(synchronize_session=False)
        ClassRoom.query.filter(ClassRoom.id.in_(room_ids)).delete(synchronize_session=False)
    db.session.delete(grade)
    db.session.commit()
    return jsonify({"message": f"{name} deleted."})


def _class_dict(c):
    count = Student.query.filter_by(class_id=c.id).count()
    return {
        "id": c.id, "class_name": c.class_name, "grade_id": c.grade_id,
        "grade_name": c.grade.grade_name, "grade_level": c.grade.grade_level,
        "teacher_id": c.teacher_id,
        "teacher_name": c.teacher.display_name if c.teacher else None,
        "student_count": count,
    }


@academics_bp.route('/classes', methods=['GET'])
@api_roles(*STAFF_ROLES)
def get_classes():
    classes = ClassRoom.query.join(Grade).order_by(Grade.grade_level, ClassRoom.class_name).all()
    if session.get('role') == 'Teacher':
        allowed = teacher_class_ids(session['user_id'])
        classes = [room for room in classes if room.id in allowed]
    return jsonify([_class_dict(c) for c in classes])


@academics_bp.route('/class-directory', methods=['GET'])
@api_roles(*STAFF_ROLES)
def class_directory():
    """Basic grade/class names for the staff-wide student folder directory."""
    classes = (ClassRoom.query.join(Grade)
               .order_by(Grade.grade_level, ClassRoom.class_name).all())
    return jsonify([{
        "class_id": room.id, "class_name": room.class_name,
        "grade_name": room.grade.grade_name, "grade_level": room.grade.grade_level,
    } for room in classes])


@academics_bp.route('/classes', methods=['POST'])
@api_roles('Admin', 'Principal')
def add_class():
    data = body_ints(request.json, 'grade_id')
    name = (data.get('class_name') or '').strip()
    if not name or not data.get('grade_id'):
        return jsonify({"message": "Class name and grade are required."}), 400
    if not db.session.get(Grade, data['grade_id']):
        return jsonify({"message": "Grade not found."}), 400
    if ClassRoom.query.filter_by(class_name=name, grade_id=data['grade_id']).first():
        return jsonify({"message": "That class already exists in this grade."}), 409
    db.session.add(ClassRoom(class_name=name, grade_id=data['grade_id']))
    db.session.commit()
    return jsonify({"message": "Class added."}), 201


@academics_bp.route('/classes/<int:class_id>', methods=['PUT'])
@api_roles('Admin', 'Principal')
def update_class(class_id):
    room = db.session.get(ClassRoom, class_id)
    if not room:
        return jsonify({"message": "Class not found."}), 404
    data = body_ints(request.get_json(silent=True), 'grade_id')
    name = (data.get('class_name') or '').strip()
    grade = get_or_none(Grade, data.get('grade_id'))
    if not name or not grade:
        return jsonify({"message": "Class name and a valid grade are required."}), 400
    duplicate = ClassRoom.query.filter(ClassRoom.grade_id == grade.id,
        db.func.lower(ClassRoom.class_name) == name.lower(), ClassRoom.id != room.id).first()
    if duplicate:
        return jsonify({"message": "That class already exists in this grade."}), 409
    room.class_name, room.grade_id = name, grade.id
    db.session.commit()
    return jsonify({"message": "Class updated."})


@academics_bp.route('/classes/<int:class_id>', methods=['DELETE'])
@api_roles('Admin', 'Principal')
def delete_class(class_id):
    room = db.session.get(ClassRoom, class_id)
    if not room:
        return jsonify({"message": "Class not found."}), 404
    if Student.query.filter_by(class_id=room.id).first():
        return jsonify({"message": "This class still has students. Move or reassign them before deleting the class."}), 409
    name = room.class_name
    TimetableEntry.query.filter_by(class_id=room.id).delete(synchronize_session=False)
    ExamSchedule.query.filter_by(class_id=room.id).delete(synchronize_session=False)
    SubjectTeacherAssignment.query.filter_by(class_id=room.id).delete(synchronize_session=False)
    db.session.delete(room)
    db.session.commit()
    return jsonify({"message": f"Class {name} deleted."})


@academics_bp.route('/classes/<int:class_id>/teacher', methods=['PUT'])
@api_roles('Principal', 'Vice Principal')
def allocate_teacher(class_id):
    """Admin: allocate a class teacher to a class (or clear with teacher_id=null)."""
    room = db.session.get(ClassRoom, class_id)
    if not room:
        return jsonify({"message": "Class not found."}), 404
    teacher_id = body_ints(request.json, 'teacher_id')['teacher_id']
    if teacher_id in (None, ''):
        room.teacher_id = None
    else:
        teacher = db.session.get(UserAccount, teacher_id)
        if not teacher or teacher.role != 'Teacher':
            return jsonify({"message": "Choose a staff member with the Teacher role."}), 400
        room.teacher_id = teacher.id
    db.session.commit()
    return jsonify({"message": "Class teacher updated."})


@academics_bp.route('/teachers', methods=['GET'])
@api_roles('Admin', 'Management', 'HR', 'Principal', 'Vice Principal', 'IT Admin')
def get_teachers():
    # Class teacher and timetable selectors continue to use Teacher accounts.
    # Subject assignments may go to any staff role except HR, including staff
    # who are not assigned as a class teacher.
    subject_teachers = request.args.get('for_subject') == '1'
    roles = SUBJECT_TEACHER_ROLES if subject_teachers else ('Teacher',)
    teachers = UserAccount.query.filter(UserAccount.role.in_(roles)).order_by(UserAccount.full_name).all()
    return jsonify([{"id": t.id, "name": t.display_name, "role": t.role} for t in teachers])


@academics_bp.route('/my-subject-assignments', methods=['GET'])
@api_roles(*SUBJECT_TEACHER_ROLES)
def my_subject_assignments():
    rows = (SubjectTeacherAssignment.query
            .filter_by(teacher_id=session['user_id'])
            .order_by(SubjectTeacherAssignment.class_id, SubjectTeacherAssignment.subject_id).all())
    return jsonify([{
        "class_id": row.class_id, "class_name": row.class_room.class_name,
        "grade_name": row.class_room.grade.grade_name,
        "subject_id": row.subject_id, "subject_name": row.subject.name,
    } for row in rows])


# ---------------------------------------------------------------- subjects
@academics_bp.route('/subjects', methods=['GET'])
@api_roles(*STAFF_ROLES)
def get_subjects():
    query = Subject.query
    class_id = request.args.get('class_id', type=int)
    section = request.args.get('section')
    if class_id:
        room = db.session.get(ClassRoom, class_id)
        if not room:
            return jsonify({"message": "Class not found."}), 404
        section = section_for_grade_level(room.grade.grade_level)
    if section:
        if section not in ('Junior', 'Senior'):
            return jsonify({"message": "Choose Junior or Senior section."}), 400
        query = query.filter_by(school_section=section)
    subjects = query.order_by(Subject.name).all()
    return jsonify([{"id": s.id, "name": s.name, "code": s.code, "is_core": s.is_core,
                     "school_section": s.school_section} for s in subjects])


@academics_bp.route('/subjects', methods=['POST'])
@api_roles('Admin', 'Principal')
def add_subject():
    data = request.json or {}
    name = (data.get('name') or '').strip()
    if not name:
        return jsonify({"message": "Subject name is required."}), 400
    section = (data.get('school_section') or 'Junior').strip()
    if section not in ('Junior', 'Senior'):
        return jsonify({"message": "Choose Junior or Senior school section."}), 400
    if Subject.query.filter(db.func.lower(Subject.name) == name.lower(), Subject.school_section == section).first():
        return jsonify({"message": "That subject already exists."}), 409
    is_core = data.get('is_core') is True
    if section == 'Senior' and is_core:
        return jsonify({"message": "Senior subjects use the CGPA system and cannot be marked as Grade 7–9 core subjects."}), 400
    if is_core and Subject.query.filter_by(is_core=True, school_section='Junior').count() >= 4:
        return jsonify({"message": "The grade 7–9 aggregate uses exactly four core subjects."}), 400
    db.session.add(Subject(name=name, code=(data.get('code') or '').strip(), is_core=is_core, school_section=section))
    db.session.commit()
    return jsonify({"message": "Subject added."}), 201


@academics_bp.route('/subjects/<int:subject_id>', methods=['PUT'])
@api_roles('Admin', 'Principal')
def update_subject(subject_id):
    subject = db.session.get(Subject, subject_id)
    if not subject:
        return jsonify({"message": "Subject not found."}), 404
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    if not name:
        return jsonify({"message": "Subject name is required."}), 400
    section = (data.get('school_section') or subject.school_section or 'Junior').strip()
    if section not in ('Junior', 'Senior'):
        return jsonify({"message": "Choose Junior or Senior school section."}), 400
    if Subject.query.filter(db.func.lower(Subject.name) == name.lower(), Subject.school_section == section, Subject.id != subject.id).first():
        return jsonify({"message": "That subject already exists."}), 409
    is_core = data.get('is_core') is True
    if section == 'Senior' and is_core:
        return jsonify({"message": "Senior subjects use the CGPA system and cannot be marked as Grade 7–9 core subjects."}), 400
    if section == 'Junior' and is_core and (not subject.is_core or subject.school_section != 'Junior') and Subject.query.filter(Subject.is_core.is_(True), Subject.school_section == 'Junior', Subject.id != subject.id).count() >= 4:
        return jsonify({"message": "The grade 7–9 aggregate uses exactly four core subjects."}), 400
    in_use_classes = [a.class_room for a in SubjectTeacherAssignment.query.filter_by(subject_id=subject.id).all()]
    in_use_classes += [e.class_room for e in TimetableEntry.query.filter_by(subject_id=subject.id).all()]
    in_use_classes += [e.class_room for e in ExamSchedule.query.filter_by(subject_id=subject.id).all()]
    if any(section_for_grade_level(room.grade.grade_level) != section for room in in_use_classes):
        return jsonify({"message": "This subject is allocated to a class in the other school section. Remove or move those allocations first."}), 409
    subject.name = name
    subject.code = (data.get('code') or '').strip() or None
    subject.is_core = is_core
    subject.school_section = section
    db.session.commit()
    return jsonify({"message": "Subject updated."})


@academics_bp.route('/subjects/<int:subject_id>', methods=['DELETE'])
@api_roles('Admin', 'Principal')
def delete_subject(subject_id):
    subject = db.session.get(Subject, subject_id)
    if not subject:
        return jsonify({"message": "Subject not found."}), 404
    if (AcademicResult.query.filter_by(subject_id=subject.id).first()
            or TimetableEntry.query.filter_by(subject_id=subject.id).first()
            or ExamSchedule.query.filter_by(subject_id=subject.id).first()
            or SubjectTeacherAssignment.query.filter_by(subject_id=subject.id).first()):
        return jsonify({"message": "This subject is in use by marks, a timetable, exams or teacher allocations. Remove those records before deleting the subject."}), 409
    name = subject.name
    db.session.delete(subject)
    db.session.commit()
    return jsonify({"message": f"Subject {name} deleted."})


@academics_bp.route('/teacher-assignments', methods=['GET', 'POST'])
@api_roles('Principal', 'Vice Principal', 'Management')
def teacher_assignments():
    if request.method == 'POST':
        if session['role'] not in ('Principal', 'Vice Principal'):
            return jsonify({"message": "Only the Principal or Vice Principal can allocate subject teachers."}), 403
        data = body_ints(request.json, 'class_id', 'subject_id', 'teacher_id')
        room = get_or_none(ClassRoom, data.get('class_id'))
        subject = get_or_none(Subject, data.get('subject_id'))
        teacher = get_or_none(UserAccount, data.get('teacher_id'))
        if not room or not subject or not teacher or teacher.role not in SUBJECT_TEACHER_ROLES:
            return jsonify({"message": "Choose a valid class, subject and eligible subject teacher."}), 400
        if subject.school_section != section_for_grade_level(room.grade.grade_level):
            return jsonify({"message": f"Choose a {section_for_grade_level(room.grade.grade_level)} school subject for this class."}), 400
        existing = SubjectTeacherAssignment.query.filter_by(class_id=room.id, subject_id=subject.id, teacher_id=teacher.id).first()
        if existing:
            return jsonify({"message": "That teacher is already assigned to this subject and class."}), 409
        db.session.add(SubjectTeacherAssignment(class_id=room.id, subject_id=subject.id, teacher_id=teacher.id, assigned_by=session['user_id']))
        db.session.commit()
        return jsonify({"message": "Teacher assigned to the subject and class."}), 201
    rows = SubjectTeacherAssignment.query.order_by(SubjectTeacherAssignment.id.desc()).all()
    return jsonify([{"id": a.id, "class_id": a.class_id, "class_name": a.class_room.class_name,
        "subject_id": a.subject_id, "subject_name": a.subject.name,
        "school_section": a.subject.school_section,
        "teacher_id": a.teacher_id, "teacher_name": a.teacher.display_name} for a in rows])


@academics_bp.route('/teacher-assignments/<int:assignment_id>', methods=['DELETE'])
@api_roles('Principal', 'Vice Principal')
def delete_teacher_assignment(assignment_id):
    assignment = db.session.get(SubjectTeacherAssignment, assignment_id)
    if not assignment:
        return jsonify({"message": "Teacher assignment not found."}), 404
    db.session.delete(assignment)
    db.session.commit()
    return jsonify({"message": "Subject teacher assignment removed."})


@academics_bp.route('/teacher-assignments/<int:assignment_id>', methods=['PUT'])
@api_roles('Principal', 'Vice Principal')
def update_teacher_assignment(assignment_id):
    assignment = db.session.get(SubjectTeacherAssignment, assignment_id)
    if not assignment:
        return jsonify({"message": "Teacher assignment not found."}), 404
    data = body_ints(request.get_json(silent=True), 'class_id', 'subject_id', 'teacher_id')
    room = get_or_none(ClassRoom, data.get('class_id'))
    subject = get_or_none(Subject, data.get('subject_id'))
    teacher = get_or_none(UserAccount, data.get('teacher_id'))
    if not room or not subject or not teacher or teacher.role not in SUBJECT_TEACHER_ROLES:
        return jsonify({"message": "Choose a valid class, subject and eligible subject teacher."}), 400
    if subject.school_section != section_for_grade_level(room.grade.grade_level):
        return jsonify({"message": f"Choose a {section_for_grade_level(room.grade.grade_level)} school subject for this class."}), 400
    duplicate = SubjectTeacherAssignment.query.filter(
        SubjectTeacherAssignment.class_id == room.id,
        SubjectTeacherAssignment.subject_id == subject.id,
        SubjectTeacherAssignment.teacher_id == teacher.id,
        SubjectTeacherAssignment.id != assignment.id).first()
    if duplicate:
        return jsonify({"message": "That teacher is already assigned to this subject and class."}), 409
    assignment.class_id, assignment.subject_id, assignment.teacher_id = room.id, subject.id, teacher.id
    assignment.assigned_by = session['user_id']
    db.session.commit()
    return jsonify({"message": "Teacher subject allocation updated."})


# ------------------------------------------------------- marks (teachers)
@academics_bp.route('/results', methods=['POST'])
@api_roles(*SUBJECT_TEACHER_ROLES)
def add_result():
    data = body_ints(request.json, 'student_id', 'subject_id')
    student = get_or_none(Student, data.get('student_id'))
    if not student:
        return jsonify({"message": "Choose a student."}), 400
    if not can_view_student(student):
        return jsonify({"message": "That student is not in one of your classes."}), 403
    if not get_or_none(Subject, data.get('subject_id')):
        return jsonify({"message": "Choose a subject."}), 400
    assigned = SubjectTeacherAssignment.query.filter_by(
        class_id=student.class_id, subject_id=data['subject_id'], teacher_id=session['user_id']).first()
    room = db.session.get(ClassRoom, student.class_id) if student.class_id else None
    is_class_teacher = session['role'] == 'Teacher' and room and room.teacher_id == session['user_id']
    if not assigned and not is_class_teacher:
        return jsonify({"message": "You may enter marks only for subjects allocated to you."}), 403

    kind = data.get('assessment_type')
    if kind not in ('Assignment', 'Exam'):
        return jsonify({"message": "Choose Assignment or Exam."}), 400
    term = (data.get('term') or '').strip()
    if not term:
        return jsonify({"message": "Term is required."}), 400
    try:
        score = int(data.get('score'))
    except (TypeError, ValueError):
        return jsonify({"message": "Score must be a number."}), 400
    if not 0 <= score <= 100:
        return jsonify({"message": "Score must be between 0 and 100."}), 400
    remarks = (data.get('remarks') or '').strip()
    if len(remarks) > 2000:
        return jsonify({"message": "Remarks must be 2,000 characters or fewer."}), 400

    db.session.add(AcademicResult(
        student_id=student.id, subject_id=data['subject_id'], term=term, score=score,
        grade_letter=grade_letter(score), remarks=remarks,
        assessment_type=kind, title=(data.get('title') or '').strip()[:100] or kind,
        recorded_by=session['user_id'],
    ))
    db.session.commit()
    kind_label = 'Assessment' if kind == 'Assignment' else 'Exam'
    return jsonify({"message": f"{kind_label} mark saved for {student.full_name}: {score} ({grade_letter(score)})."}), 201


@academics_bp.route('/results/<int:result_id>', methods=['PUT'])
@api_roles('Vice Principal')
def correct_result(result_id):
    result = db.session.get(AcademicResult, result_id)
    if not result:
        return jsonify({"message": "Mark not found."}), 404
    data = request.get_json(silent=True) or {}
    if 'assessment_type' in data and data['assessment_type'] != result.assessment_type:
        return jsonify({"message": "A saved mark cannot be moved between the Assessment and Exam sheets."}), 400
    try:
        score = int(data.get('score'))
    except (TypeError, ValueError):
        return jsonify({"message": "Score must be a number."}), 400
    if not 0 <= score <= 100:
        return jsonify({"message": "Score must be between 0 and 100."}), 400
    remarks = str(data.get('remarks') or '').strip()
    if len(remarks) > 2000:
        return jsonify({"message": "Remarks must be 2,000 characters or fewer."}), 400
    result.score = score
    result.grade_letter = grade_letter(score)
    if 'remarks' in data:
        result.remarks = remarks
    db.session.commit()
    kind_label = 'Assessment' if result.assessment_type == 'Assignment' else 'Exam'
    return jsonify({"message": f"{kind_label} mark corrected to {score} ({result.grade_letter})."})


@academics_bp.route('/results/<int:result_id>', methods=['DELETE'])
@api_roles('Vice Principal')
def delete_result(result_id):
    result = db.session.get(AcademicResult, result_id)
    if not result:
        return jsonify({"message": "Mark not found."}), 404
    kind_label = 'Assessment' if result.assessment_type == 'Assignment' else 'Exam'
    db.session.delete(result)
    db.session.commit()
    return jsonify({"message": f"{kind_label} mark deleted."})


@academics_bp.route('/results', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'Vice Principal', 'Principal', 'IT Admin')
def list_results():
    query = AcademicResult.query.join(Student)
    class_id = request.args.get('class_id', type=int)
    student_id = request.args.get('student_id', type=int)
    requested_kind = request.args.get('assessment_type')
    if requested_kind and requested_kind not in ('Assignment', 'Exam'):
        return jsonify({"message": "Choose Assessment or Exam marks."}), 400

    if session['role'] == 'Teacher':
        allowed = teacher_class_ids(session['user_id'])
        if class_id is not None and class_id not in allowed:
            return jsonify({"message": "That is not one of your classes."}), 403
        query = query.filter(Student.class_id.in_(list(allowed) or [0]))
    if class_id is not None:
        query = query.filter(Student.class_id == class_id)
    if student_id is not None:
        query = query.filter(AcademicResult.student_id == student_id)
    if requested_kind:
        query = query.filter(AcademicResult.assessment_type == requested_kind)
    if request.args.get('term'):
        query = query.filter(AcademicResult.term == request.args['term'].strip())

    rows = query.order_by(AcademicResult.id.desc()).all() if class_id is not None and requested_kind == 'Exam' else query.order_by(AcademicResult.id.desc()).limit(200).all()
    return jsonify([{
        "id": r.id, "student_id": r.student_id, "student_name": r.student.full_name,
        "student_number": r.student.student_code or '',
        "class_name": r.student.class_room.class_name if r.student.class_room else '',
        "subject_id": r.subject_id, "subject_name": r.subject.name, "assessment_type": r.assessment_type or '—',
        "title": r.title or '', "term": r.term, "score": r.score, "grade_letter": r.grade_letter,
        "remarks": r.remarks or '',
    } for r in rows])


@academics_bp.route('/terms', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'Vice Principal', 'Principal', 'IT Admin')
def list_terms():
    """Every term name that already has marks (so older, differently named terms stay selectable)."""
    rows = db.session.query(AcademicResult.term).distinct().all()
    return jsonify(sorted(t for (t,) in rows if t))


@academics_bp.route('/marks-sheet', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'Vice Principal', 'Principal', 'IT Admin')
def marks_sheet():
    """One class, one term, ONE kind of mark (Assignment or Exam), laid out as a table:
    a row per student, a column per subject."""
    class_id = request.args.get('class_id', type=int)
    term = (request.args.get('term') or '').strip()
    kind = request.args.get('assessment_type')
    if kind not in ('Assignment', 'Exam'):
        return jsonify({"message": "Choose Assessment or Exam marks."}), 400
    room = db.session.get(ClassRoom, class_id) if class_id else None
    if not room or not term:
        return jsonify({"message": "Choose a class and a term."}), 400
    if session['role'] == 'Teacher' and room.id not in teacher_class_ids(session['user_id']):
        return jsonify({"message": "That is not one of your classes."}), 403

    students = Student.query.filter_by(class_id=room.id, status='active').order_by(Student.full_name).all()
    ids = [s.id for s in students] or [0]
    results = (AcademicResult.query.filter(AcademicResult.student_id.in_(ids), AcademicResult.term == term,
                                           AcademicResult.assessment_type == kind)
               .order_by(AcademicResult.id).all())
    subjects = {a.subject_id: a.subject for a in SubjectTeacherAssignment.query.filter_by(class_id=room.id).all()}
    for r in results:
        subjects.setdefault(r.subject_id, r.subject)
    subject_list = sorted(subjects.values(), key=lambda s: s.name.casefold())

    per_student = {s.id: {} for s in students}
    for r in results:
        per_student[r.student_id].setdefault(r.subject_id, []).append(
            {"id": r.id, "title": r.title or kind, "score": r.score, "grade_letter": r.grade_letter})
    rows = []
    for s in students:
        cells, averages = {}, []
        for sub in subject_list:
            entries = per_student[s.id].get(sub.id, [])
            avg = round(sum(e['score'] for e in entries) / len(entries), 1) if entries else None
            if avg is not None:
                averages.append(avg)
            cells[str(sub.id)] = {"entries": entries, "average": avg,
                                  "grade_letter": grade_letter(avg) if avg is not None else ''}
        rows.append({"student_id": s.id, "student_name": s.full_name, "student_number": s.student_code or '',
                     "cells": cells,
                     "overall_average": round(sum(averages) / len(averages), 1) if averages else None})
    return jsonify({"class_name": room.class_name, "grade_name": room.grade.grade_name, "term": term,
                    "assessment_type": kind, "subjects": [{"id": s.id, "name": s.name} for s in subject_list],
                    "students": rows, "mark_count": len(results)})


@academics_bp.route('/report-card/<int:student_id>', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'Parent', 'Vice Principal', 'Principal', 'IT Admin')
def report_card(student_id):
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"message": "Student not found."}), 404
    if session.get('role') == 'Parent':
        setting = db.session.get(SystemSetting, 'parent_results')
        if not setting or setting.value != 'true':
            return jsonify({"message": "Student reports have not been released by the IT administrator yet."}), 403
    if not can_view_student(student):
        return jsonify({"message": "You do not have access to this student."}), 403
    return jsonify(build_report_card(student, request.args.get('term') or None))


@academics_bp.route('/report-cards/class/<int:class_id>', methods=['GET'])
@api_roles('Vice Principal')
def class_report_cards(class_id):
    room = db.session.get(ClassRoom, class_id)
    term = (request.args.get('term') or '').strip()[:80]
    if not room:
        return jsonify({"message": "Class not found."}), 404
    if not term:
        return jsonify({"message": "Enter the term name used for student marks."}), 400
    raw_ids = (request.args.get('student_ids') or '').split(',')
    try:
        student_ids = list(dict.fromkeys(int(value) for value in raw_ids if value.strip()))
    except ValueError:
        return jsonify({"message": "Choose valid students from the selected class."}), 400
    if not student_ids:
        return jsonify({"message": "Select at least one student."}), 400
    class_roster = Student.query.filter_by(class_id=room.id, status='active').order_by(Student.full_name).all()
    selected_set = set(student_ids)
    class_student_ids = {student.id for student in class_roster}
    if not selected_set.issubset(class_student_ids):
        return jsonify({"message": "One or more selected students are not active in this class."}), 400
    all_cards = [build_report_card(student, term) for student in class_roster]
    is_junior = room.grade.grade_level < 10
    if is_junior:
        ranked = sorted((card for card in all_cards if card['has_marks'] and card['aggregate_complete']),
                        key=lambda card: card['aggregate'])
        last_score, rank = None, 0
        for index, card in enumerate(ranked, start=1):
            if last_score is None or card['aggregate'] != last_score:
                rank = index
                last_score = card['aggregate']
            card['position'] = rank
            card['position_label'] = f"{rank}{'st' if rank % 10 == 1 and rank % 100 != 11 else 'nd' if rank % 10 == 2 and rank % 100 != 12 else 'rd' if rank % 10 == 3 and rank % 100 != 13 else 'th'} of {len(class_roster)}"
    for card in all_cards:
        card.setdefault('position', None)
        card.setdefault('position_label', 'Not ranked')
    cards = [card for card in all_cards if card['student_id'] in selected_set]
    notes = {note.student_id: note for note in ReportCardNote.query.filter(
        ReportCardNote.student_id.in_(selected_set), ReportCardNote.term == term).all()}
    for card in cards:
        note = notes.get(card['student_id'])
        card['vice_principal_comment'] = note.comment if note else ''
        card['assessment_remark'] = (note.assessment_remark or '') if note else ''
        card['exam_remark'] = (note.exam_remark or '') if note else ''
        card['class_teacher_signature'] = note.class_teacher_signature if note else ''
        card['vice_principal_signature'] = note.vice_principal_signature if note else ''
    return jsonify({"school_name": "Barakah Kunda School", "class_name": room.class_name,
                    "grade_name": room.grade.grade_name, "grade_level": room.grade.grade_level,
                    "term": term, "is_junior": is_junior, "students": cards})


@academics_bp.route('/report-cards/comment/<int:student_id>', methods=['PUT'])
@api_roles('Vice Principal')
def save_report_card_comment(student_id):
    student = db.session.get(Student, student_id)
    data = request.get_json(silent=True) or {}
    term = (data.get('term') or '').strip()[:80]
    comment = (data.get('comment') or '').strip()
    assessment_remark = (data.get('assessment_remark') or '').strip()
    exam_remark = (data.get('exam_remark') or '').strip()
    class_signature = (data.get('class_teacher_signature') or '').strip()[:120]
    vice_signature = (data.get('vice_principal_signature') or '').strip()[:120]
    if not student or not term:
        return jsonify({"message": "Student and term are required."}), 400
    if max(len(comment), len(assessment_remark), len(exam_remark)) > 2000:
        return jsonify({"message": "Each comment or remark must be 2,000 characters or fewer."}), 400
    note = ReportCardNote.query.filter_by(student_id=student.id, term=term).first()
    if not note:
        note = ReportCardNote(student_id=student.id, term=term)
        db.session.add(note)
    note.comment = comment
    note.assessment_remark = assessment_remark
    note.exam_remark = exam_remark
    note.class_teacher_signature = class_signature
    note.vice_principal_signature = vice_signature
    db.session.commit()
    return jsonify({"message": "Report card remarks saved."})


# --------------------------------------------------------------- timetable
@academics_bp.route('/timetable', methods=['POST'])
@api_roles('Admin', 'Principal', 'Vice Principal')
def add_timetable_entry():
    data = body_ints(request.json, 'class_id', 'subject_id', 'teacher_id')
    required = ['class_id', 'subject_id', 'day_of_week', 'start_time', 'end_time', 'teacher_id']
    if not all(data.get(k) for k in required):
        return jsonify({"message": "Class, subject, day, start and end time are required."}), 400
    if data['start_time'] >= data['end_time']:
        return jsonify({"message": "End time must be after start time."}), 400
    if not db.session.get(ClassRoom, data['class_id']) or not db.session.get(Subject, data['subject_id']):
        return jsonify({"message": "Class or subject not found."}), 400
    room = db.session.get(ClassRoom, data['class_id'])
    subject = db.session.get(Subject, data['subject_id'])
    if subject.school_section != section_for_grade_level(room.grade.grade_level):
        return jsonify({"message": f"Choose a {section_for_grade_level(room.grade.grade_level)} school subject for this class."}), 400

    clash = TimetableEntry.query.filter(
        TimetableEntry.class_id == data['class_id'],
        TimetableEntry.day_of_week == data['day_of_week'],
        TimetableEntry.start_time < data['end_time'],
        TimetableEntry.end_time > data['start_time'],
    ).first()
    if clash:
        return jsonify({"message": f"That overlaps another lesson ({clash.subject.name} {clash.start_time}-{clash.end_time})."}), 409

    teacher = db.session.get(UserAccount, data['teacher_id']) if data.get('teacher_id') else None
    if teacher and teacher.role != 'Teacher':
        return jsonify({"message": "Choose a staff member with the Teacher role."}), 400
    if teacher and not SubjectTeacherAssignment.query.filter_by(class_id=data['class_id'], subject_id=data['subject_id'], teacher_id=teacher.id).first():
        return jsonify({"message": "The Principal must assign this teacher to the subject and class first."}), 400

    db.session.add(TimetableEntry(
        class_id=data['class_id'], subject_id=data['subject_id'],
        day_of_week=data['day_of_week'], start_time=data['start_time'], end_time=data['end_time'],
        teacher_id=teacher.id if teacher else None,
        teacher_name=teacher.display_name if teacher else (data.get('teacher_name') or ''),
    ))
    db.session.commit()
    return jsonify({"message": "Timetable entry added."}), 201


@academics_bp.route('/timetable/<int:entry_id>', methods=['DELETE'])
@api_roles('Admin', 'Principal', 'Vice Principal')
def delete_timetable_entry(entry_id):
    entry = db.session.get(TimetableEntry, entry_id)
    if not entry:
        return jsonify({"message": "Entry not found."}), 404
    db.session.delete(entry)
    db.session.commit()
    return jsonify({"message": "Removed from the timetable."})


@academics_bp.route('/timetable', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'HR', 'Parent', 'Principal', 'Vice Principal')
def get_timetable():
    class_id = request.args.get('class_id', type=int)
    if not class_id:
        return jsonify([])
    if not _class_allowed_for_viewer(class_id):
        return jsonify({"message": "You do not have access to this class."}), 403
    return jsonify(timetable_for_class(class_id))


# ------------------------------------------------------------------ exams
@academics_bp.route('/exams', methods=['POST'])
@api_roles('Vice Principal')
def add_exam():
    data = body_ints(request.json, 'class_id', 'subject_id')
    required = ['class_id', 'subject_id', 'title', 'exam_date', 'start_time', 'end_time']
    if not all(data.get(k) for k in required):
        return jsonify({"message": "Class, subject, title, date, start and end time are required."}), 400
    exam_date = parse_date(data['exam_date'])
    if exam_date is None:
        return jsonify({"message": "Exam date is not valid."}), 400
    if data['start_time'] >= data['end_time']:
        return jsonify({"message": "End time must be after start time."}), 400
    if not db.session.get(ClassRoom, data['class_id']) or not db.session.get(Subject, data['subject_id']):
        return jsonify({"message": "Class or subject not found."}), 400
    room = db.session.get(ClassRoom, data['class_id'])
    subject = db.session.get(Subject, data['subject_id'])
    if subject.school_section != section_for_grade_level(room.grade.grade_level):
        return jsonify({"message": f"Choose a {section_for_grade_level(room.grade.grade_level)} school subject for this class."}), 400

    db.session.add(ExamSchedule(
        class_id=data['class_id'], subject_id=data['subject_id'], title=data['title'].strip(),
        exam_date=exam_date, start_time=data['start_time'], end_time=data['end_time'],
        venue=(data.get('venue') or '').strip(),
    ))
    db.session.commit()
    return jsonify({"message": "Exam scheduled."}), 201


@academics_bp.route('/exams/<int:exam_id>', methods=['DELETE'])
@api_roles('Vice Principal')
def delete_exam(exam_id):
    exam = db.session.get(ExamSchedule, exam_id)
    if not exam:
        return jsonify({"message": "Exam not found."}), 404
    db.session.delete(exam)
    db.session.commit()
    return jsonify({"message": "Exam removed."})


@academics_bp.route('/exams', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'HR', 'Parent', 'Principal', 'Vice Principal')
def get_exams():
    class_id = request.args.get('class_id', type=int)
    if class_id:
        if not _class_allowed_for_viewer(class_id):
            return jsonify({"message": "You do not have access to this class."}), 403
        return jsonify(exams_for_class(class_id))
    if session['role'] in ('Admin', 'Management', 'Principal', 'Vice Principal'):
        rows = ExamSchedule.query.order_by(ExamSchedule.exam_date, ExamSchedule.start_time).all()
        return jsonify([exam_dict(e) for e in rows])
    return jsonify([])
