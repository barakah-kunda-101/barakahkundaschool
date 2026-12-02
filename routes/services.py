"""Builders that turn database rows into the dictionaries the pages show.
Used by the parent portal, the student detail popup and report cards."""
from datetime import date
import re

from models import (
    Attendance, Behavior, AcademicResult, TimetableEntry, ExamSchedule,
    UserAccount, Student, SubjectTeacherAssignment, GradeBand, section_for_grade_level,
    DEFAULT_GRADE_BANDS,
)
from routes.helpers import photo_url

DAY_ORDER = {'Monday': 0, 'Tuesday': 1, 'Wednesday': 2, 'Thursday': 3,
             'Friday': 4, 'Saturday': 5, 'Sunday': 6}

GRADE_REMARKS = {
    'A1': 'Excellent', 'B2': 'Very good', 'B3': 'Good',
    'C4': 'Credit', 'C5': 'Credit', 'C6': 'Credit',
    'D7': 'Pass', 'E8': 'Pass', 'F9': 'Required improvement',
}


def grade_remark(letter):
    return GRADE_REMARKS.get(letter, '')


def grade_letter(score):
    """Return the letter grade from the Vice Principal's saved grading bands."""
    bands = GradeBand.query.order_by(GradeBand.min_score.desc()).all()
    if bands:
        for band in bands:
            if score >= band.min_score:
                return band.letter
        return bands[-1].letter
    for letter, minimum in DEFAULT_GRADE_BANDS:
        if score >= minimum:
            return letter
    return 'F9'


def grade_points(score):
    """Convert the configured letter grade to the Senior School 4.0 scale."""
    return {
        'A': 4.0, 'A1': 4.0, 'B2': 3.5, 'B3': 3.0,
        'C4': 2.5, 'C5': 2.0, 'C6': 1.5, 'D7': 1.0,
        'E8': 1.0, 'F9': 0.0,
    }.get(grade_letter(score), 0.0)


def calculate_gpa(grade_points_by_subject):
    """Standard GPA = total quality points / total credits.

    Subject credit hours are not stored in this project, so each subject is
    treated as one equal credit. Passing weighted (quality_points, credits)
    pairs keeps the formula ready for explicit course credits in the future.
    """
    pairs = []
    for item in grade_points_by_subject:
        points, credits = item if isinstance(item, (tuple, list)) else (item, 1.0)
        pairs.append((float(points), float(credits)))
    total_credits = sum(credits for _points, credits in pairs if credits > 0)
    if not total_credits:
        return None
    quality_points = sum(points * credits for points, credits in pairs if credits > 0)
    return round(quality_points / total_credits, 2)


def junior_aggregate_points(score):
    """Convert a subject score to the Junior School aggregate point scale."""
    return {
        'A': 1, 'A1': 1, 'B2': 2, 'B3': 3, 'C4': 4,
        'C5': 5, 'C6': 6, 'D7': 7, 'E8': 8, 'F9': 9,
    }.get(grade_letter(score), 9)


def junior_aggregate_remark(aggregate):
    """Choose a Junior School report remark from the aggregate band."""
    bands = (
        (6, 12, "An excellent term's performance. Keep up the outstanding work."),
        (13, 20, 'A Very good term performance—keep improving'),
        (21, 30, "An encouraging term's performances, however more efforts is needed In the week areas"),
        (31, 40, 'An average term performance—needs to work harder for better results.'),
        (41, 54, 'Needs significant improvement in academic work.'),
    )
    for low, high, remark in bands:
        if low <= aggregate <= high:
            return remark
    return ''


def performance_remark_for_gpa(gpa):
    """Choose the report-card remark for the school's stated GPA bands."""
    if gpa is None:
        return ''
    if gpa >= 3.5:
        return "An excellent term's performance. Keep up the outstanding work."
    if gpa >= 2.5:
        return 'A Very good term performance—keep improving'
    if gpa >= 2.0:
        return "An encouraging term's performances, however more efforts is needed In the week areas"
    if gpa >= 1.0:
        return 'An average term performance—needs to work harder for better results.'
    if gpa >= 0:
        return 'Needs significant improvement in academic work.'
    return ''


def student_basic(s):
    return {
        "id": s.id,
        "student_code": s.student_code or '',
        "registration_year": s.registration_year,
        "kunda": s.kunda,
        "full_name": s.full_name,
        "gender": s.gender or '',
        "dob": s.dob,
        "status": s.status,
        "class_id": s.class_id,
        "class_name": s.class_room.class_name if s.class_room else None,
        "grade_name": s.class_room.grade.grade_name if s.class_room else None,
        "parent_link": s.parent_link,
        "photo_url": photo_url(s),
    }


def attendance_summary(student_id, recent=10):
    rows = (Attendance.query.filter_by(student_id=student_id)
            .order_by(Attendance.date.desc(), Attendance.id.desc()).all())
    total = len(rows)
    counts = {"present": 0, "late": 0, "pending_absent": 0, "authorized_absent": 0, "unauthorized_absent": 0}
    for r in rows:
        if r.status in counts:
            counts[r.status] += 1
    attended = counts["present"] + counts["late"]
    return {
        "total_days": total,
        "counts": counts,
        "attendance_pct": round(attended / total * 100, 1) if total else None,
        "recent": [{"date": r.date.isoformat() if r.date else None, "status": r.status}
                   for r in rows[:recent]],
    }


def behavior_summary(student_id, limit=50):
    rows = (Behavior.query.filter_by(student_id=student_id)
            .order_by(Behavior.date.desc(), Behavior.id.desc()).all())
    names = {u.id: u.display_name for u in UserAccount.query.all()}
    return {
        "positive": sum(r.positive_points or 0 for r in rows),
        "negative": sum(r.negative_points or 0 for r in rows),
        "records": [{
            "date": r.date.isoformat() if r.date else None,
            "kind": "positive" if (r.positive_points or 0) > 0 else "negative",
            "points": (r.positive_points or 0) or (r.negative_points or 0),
            "note": r.note or '',
            "teacher": names.get(r.recorded_by, ''),
        } for r in rows[:limit]],
    }


def build_report_card(student, term=None, assessment_type=None, latest_only=False):
    result_query = AcademicResult.query.filter_by(student_id=student.id)
    if assessment_type:
        result_query = result_query.filter_by(assessment_type=assessment_type)
    ordering = AcademicResult.id.desc() if latest_only else AcademicResult.id
    all_results = result_query.order_by(ordering).all()
    if latest_only:
        newest = {}
        for row in all_results:
            newest.setdefault((row.term, row.subject_id, row.assessment_type), row)
        all_results = sorted(newest.values(), key=lambda row: (row.term or '', row.id))
    results = [row for row in all_results if not term or row.term == term]

    def avg(items):
        return round(sum(r.score for r in items) / len(items), 1) if items else None

    assignments = [r for r in results if r.assessment_type == 'Assignment']
    exams = [r for r in results if r.assessment_type == 'Exam']
    by_subject = {}
    for result in results:
        by_subject.setdefault(result.subject_id, {"name": result.subject.name, "scores": [], "core": bool(result.subject.is_core)})
        by_subject[result.subject_id]["scores"].append(result.score)
    subject_avgs = [(v["name"], round(sum(v["scores"]) / len(v["scores"]), 1), v["core"]) for v in by_subject.values()]
    report_subjects = [{"subject_name": name, "average": score, "grade_letter": grade_letter(score), "is_core": core}
                       for name, score, core in sorted(subject_avgs, key=lambda row: row[0].casefold())]
    room = student.class_room
    grade_level = room.grade.grade_level if room and room.grade else None
    is_senior = section_for_grade_level(grade_level) == 'Senior'
    aggregate = None
    junior_exam_remark = ''
    aggregate_label = "Overall average"
    cgpa = None
    term_gpa = None
    cgpa_label = 'CGPA'
    term_gpas = []
    final_year_term3 = False
    cgpa_subjects = []
    cgpa_complete = False
    term_gpa_complete = False
    if grade_level is not None and 7 <= grade_level <= 9:
        core = sorted([junior_aggregate_points(s[1]) for s in subject_avgs if s[2]])[:4]
        electives = sorted([junior_aggregate_points(s[1]) for s in subject_avgs if not s[2]])[:2]
        aggregate_label = "Grade 7–9 aggregate (4 core + 2 best)"
        aggregate = round(sum(core + electives), 1) if len(core) == 4 and len(electives) == 2 else None
        junior_exam_remark = junior_aggregate_remark(aggregate) if aggregate is not None else ''
        overall = aggregate / 6 if aggregate is not None else None
    elif not is_senior:
        scores = [row[1] for row in subject_avgs]
        aggregate_label = 'Total subject aggregate'
        aggregate = round(sum(scores), 1) if scores else None
        overall = round(sum(scores) / len(scores), 1) if scores else None
    elif is_senior:
        allocations = (SubjectTeacherAssignment.query.filter_by(class_id=room.id)
                       .order_by(SubjectTeacherAssignment.subject_id).all())
        assigned_subjects = {allocation.subject.id: allocation.subject for allocation in allocations}
        points = []
        for subject in sorted(assigned_subjects.values(), key=lambda item: item.name.casefold()):
            scores = [result.score for result in results if result.subject_id == subject.id]
            subject_average = round(sum(scores) / len(scores), 1) if scores else None
            subject_points = grade_points(subject_average) if subject_average is not None else None
            if subject_points is not None:
                points.append(subject_points)
            cgpa_subjects.append({
                "subject_name": subject.name,
                "average_score": subject_average,
                "grade_letter": grade_letter(subject_average) if subject_average is not None else '—',
                "grade_points": subject_points,
                "has_marks": subject_average is not None,
            })
        term_gpa = calculate_gpa(points)
        term_gpa_complete = bool(cgpa_subjects) and all(item['has_marks'] for item in cgpa_subjects)
        cgpa_complete = term_gpa_complete
        subject_scores = [item['average_score'] for item in cgpa_subjects if item['average_score'] is not None]
        overall = round(sum(subject_scores) / len(subject_scores), 1) if subject_scores else None
        cgpa = term_gpa
        if term:
            cgpa_label = 'Term GPA'
        if is_senior and term:
            selected = re.search(r'\bterm\s*([123])\b(?:\s*(\d{4}))?', term, re.IGNORECASE)
            if selected and selected.group(1) == '3':
                final_year_term3 = True
                wanted_year = selected.group(2)
                term_names = []
                for row in all_results:
                    if row.term not in term_names:
                        term_names.append(row.term)
                all_term_grade_points = []
                for term_number in (1, 2, 3):
                    matches = []
                    for name in term_names:
                        parsed = re.search(r'\bterm\s*([123])\b(?:\s*(\d{4}))?', name, re.IGNORECASE)
                        if parsed and parsed.group(1) == str(term_number) and (not wanted_year or parsed.group(2) == wanted_year):
                            matches.append(name)
                    chosen = term if term_number == 3 else (matches[-1] if matches else None)
                    term_rows = [row for row in all_results if row.term == chosen] if chosen else []
                    term_points = []
                    term_complete = bool(assigned_subjects)
                    for subject in assigned_subjects.values():
                        scores = [row.score for row in term_rows if row.subject_id == subject.id]
                        if scores:
                            term_points.append(grade_points(round(sum(scores) / len(scores), 1)))
                        else:
                            term_complete = False
                    gpa_value = calculate_gpa(term_points)
                    all_term_grade_points.extend(term_points)
                    term_gpas.append({"term": chosen or f"Term {term_number} {wanted_year or ''}".strip(), "gpa": gpa_value, "complete": term_complete})
                cgpa_complete = all(item['complete'] and item['gpa'] is not None for item in term_gpas)
                cgpa = calculate_gpa(all_term_grade_points) if cgpa_complete else None
                cgpa_label = 'Cumulative GPA (CGPA)'
    else:
        overall = avg(results)

    return {
        "student_id": student.id,
        "student_name": student.full_name,
        "student_number": student.student_code or '',
        "class_name": room.class_name if room else 'Not allocated',
        "grade_name": room.grade.grade_name if room and room.grade else '',
        "term": term or "All terms",
        "subjects": [{
            "id": r.id,
            "subject_id": r.subject_id,
            "subject_name": r.subject.name,
            "assessment_type": r.assessment_type or '—',
            "title": r.title or '',
            "term": r.term,
            "score": r.score,
            "grade_letter": r.grade_letter,
            "remarks": r.remarks or '',
        } for r in results],
        "assignment_average": avg(assignments),
        "exam_average": avg(exams),
        "average": overall if overall is not None else 0,
        "has_marks": bool(results),
        "report_subjects": report_subjects,
        "overall_grade": grade_letter(overall) if overall is not None else "N/A",
        "aggregate": aggregate,
        "junior_exam_remark": junior_exam_remark,
        "aggregate_label": aggregate_label,
        "aggregate_complete": aggregate is not None if not is_senior else True,
        "is_senior": is_senior,
        "cgpa": cgpa,
        "cgpa_label": cgpa_label,
        "term_gpa": term_gpa,
        "term_gpa_complete": term_gpa_complete,
        "term_gpas": term_gpas,
        "final_year_term3": final_year_term3,
        "cgpa_subjects": cgpa_subjects,
        "cgpa_complete": cgpa_complete,
        "cgpa_marked_subject_count": sum(1 for item in cgpa_subjects if item['has_marks']),
        "cgpa_assigned_subject_count": len(cgpa_subjects),
    }


def timetable_for_class(class_id):
    entries = TimetableEntry.query.filter_by(class_id=class_id).all()
    entries.sort(key=lambda e: (DAY_ORDER.get(e.day_of_week, 99), e.start_time))
    return [{
        "id": e.id,
        "class_name": e.class_room.class_name,
        "subject_name": e.subject.name,
        "day_of_week": e.day_of_week,
        "start_time": e.start_time,
        "end_time": e.end_time,
        "teacher_name": e.teacher_name or '',
    } for e in entries]


def exam_dict(e):
    return {
        "id": e.id,
        "class_id": e.class_id,
        "class_name": e.class_room.class_name,
        "subject_name": e.subject.name,
        "title": e.title,
        "exam_date": e.exam_date.isoformat(),
        "start_time": e.start_time,
        "end_time": e.end_time,
        "venue": e.venue or '',
    }


def exams_for_class(class_id, upcoming_only=False):
    query = ExamSchedule.query.filter_by(class_id=class_id)
    if upcoming_only:
        query = query.filter(ExamSchedule.exam_date >= date.today())
    return [exam_dict(e) for e in query.order_by(ExamSchedule.exam_date, ExamSchedule.start_time).all()]


def student_full_detail(s):
    """Everything the 'student profile' popup shows."""
    data = student_basic(s)
    data.update({
        "address": s.address,
        "health_condition": s.health_condition or '',
        "attendance": attendance_summary(s.id, recent=5),
        "behavior": behavior_summary(s.id, limit=5),
        "report": build_report_card(s),
        "class_teacher": (s.class_room.teacher.display_name
                          if s.class_room and s.class_room.teacher else None),
    })
    return data
