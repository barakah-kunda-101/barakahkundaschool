"""Fill the database with demo data so every role can be shown straight away.

    python seed.py --demo-data  # explicitly adds demo data

Demo logins (password for all of them:  School123!)
    admin / hr / management / teacher1 / teacher2 / parent1 / parent2
"""
from datetime import date, timedelta
import random
import sys

from werkzeug.security import generate_password_hash

from app import app
from extensions import db
from models import (
    UserAccount, Grade, ClassRoom, Student, Subject, Attendance, Behavior, AcademicResult,
    TimetableEntry, ExamSchedule, CalendarEvent, Payslip, SubjectTeacherAssignment,
    KUNDAS, section_for_grade_level,
)
from routes.services import grade_letter

PASSWORD = 'School123!'


def user(username, email, role, full_name, position, salary, phone):
    u = UserAccount.query.filter_by(username=username).first()
    if u:
        return u
    u = UserAccount(username=username, email=email, role=role, full_name=full_name, position=position,
                    base_salary=salary, phone=phone, password_hash=generate_password_hash(PASSWORD))
    db.session.add(u)
    db.session.flush()
    return u


def add_demo_class_rosters():
    """Add ten clearly labeled students and demo records to every existing class."""
    admin = user('demo_admin', 'demo_admin@school.test', 'Admin', 'Demo School Admin',
                 'School Administrator', 0, None)
    user('demo_hr', 'demo_hr@school.test', 'HR', 'Demo HR', 'HR Officer', 0, None)
    user('demo_management', 'demo_management@school.test', 'Management', 'Demo Management', 'Head Teacher', 0, None)
    user('demo_principal', 'demo_principal@school.test', 'Principal', 'Demo Principal', 'Principal', 0, None)
    user('demo_viceprincipal', 'demo_viceprincipal@school.test', 'Vice Principal',
         'Demo Vice Principal', 'Vice Principal', 0, None)
    user('demo_itadmin', 'demo_itadmin@school.test', 'IT Admin', 'Demo IT Administrator', 'IT Administrator', 0, None)
    teachers = [
        user('demo_teacher1', 'demo_teacher1@school.test', 'Teacher', 'Demo Teacher One', 'Teacher', 0, None),
        user('demo_teacher2', 'demo_teacher2@school.test', 'Teacher', 'Demo Teacher Two', 'Teacher', 0, None),
    ]
    user('demo_parent1', 'demo_parent1@school.test', 'Parent', 'Demo Parent One', None, None, None)
    user('demo_parent2', 'demo_parent2@school.test', 'Parent', 'Demo Parent Two', None, None, None)
    rooms = ClassRoom.query.join(Grade).order_by(Grade.grade_level, ClassRoom.class_name).all()
    if not rooms:
        raise RuntimeError('No classes exist yet. Start the app once so its requested classes are created, then rerun this command.')

    subject_names = ('Mathematics', 'English', 'Science', 'Social Studies', 'French', 'ICT')
    latest_demo_behavior = (Behavior.query.filter(
        Behavior.note.like('DEMO: positive classroom participation example%'),
        Behavior.date.isnot(None),
    ).order_by(Behavior.date.desc()).first())
    today = latest_demo_behavior.date + timedelta(days=2) if latest_demo_behavior else date.today()
    term = f'Term 1 {today.year}'
    weekdays = []
    cursor = today - timedelta(days=1)
    while len(weekdays) < 10:
        if cursor.weekday() < 5:
            weekdays.append(cursor)
        cursor -= timedelta(days=1)
    total_students = total_marks = total_attendance = total_behavior = 0

    for room_index, room in enumerate(rooms):
        is_junior = section_for_grade_level(room.grade.grade_level) == 'Junior'
        allocations = SubjectTeacherAssignment.query.filter_by(class_id=room.id).all()
        allocated_ids = {row.subject_id for row in allocations}
        subjects = [row.subject for row in allocations]

        def add_demo_subject(index, is_core):
            code = f'DEMO{room.id:04d}{index:02d}'
            subject = Subject.query.filter_by(code=code).first()
            if not subject:
                subject = Subject(name=f'Demo {subject_names[index % len(subject_names)]} {room.class_name}',
                                  code=code, is_core=is_core,
                                  school_section='Junior' if is_junior else 'Senior')
                db.session.add(subject)
                db.session.flush()
            if subject.id not in allocated_ids:
                teacher = teachers[index % len(teachers)]
                db.session.add(SubjectTeacherAssignment(class_id=room.id, subject_id=subject.id,
                                                        teacher_id=teacher.id, assigned_by=admin.id))
                allocated_ids.add(subject.id)
                subjects.append(subject)

        if is_junior:
            missing_core = max(0, 4 - sum(1 for subject in subjects if subject.is_core))
            missing_other = max(0, 2 - sum(1 for subject in subjects if not subject.is_core))
            demo_index = 0
            for _ in range(missing_core):
                add_demo_subject(demo_index, True)
                demo_index += 1
            for _ in range(missing_other):
                add_demo_subject(demo_index, False)
                demo_index += 1
        elif not subjects:
            for index in range(6):
                add_demo_subject(index, False)

        for student_index in range(1, 11):
            code = f'D{room.id:04d}{student_index:02d}'
            student = Student.query.filter_by(student_code=code).first()
            if not student:
                age = min(max(room.grade.grade_level + 5, 10), 18)
                student = Student(
                    student_code=code, registration_year=today.year,
                    kunda=KUNDAS[(room_index + student_index - 1) % len(KUNDAS)],
                    full_name=f'Demo Student {student_index:02d} · {room.class_name}',
                    gender='Female' if student_index % 2 else 'Male',
                    dob=date(today.year - age, 6, min(student_index + 1, 28)).isoformat(),
                    address='Demo record',
                    parent_link=f'demo-parent-{room.id}-{student_index}@school.test',
                    class_id=room.id,
                )
                db.session.add(student)
                db.session.flush()
                total_students += 1

            for subject_index, subject in enumerate(subjects):
                existing_mark = AcademicResult.query.filter_by(
                    student_id=student.id, subject_id=subject.id, term=term,
                    assessment_type='Exam', title='Demo Term Exam').first()
                if not existing_mark:
                    score = 45 + ((room.id * 13 + student_index * 7 + subject_index * 11) % 51)
                    db.session.add(AcademicResult(
                        student_id=student.id, subject_id=subject.id, term=term, score=score,
                        grade_letter=grade_letter(score), assessment_type='Exam',
                        title='Demo Term Exam', remarks='Demo data', recorded_by=teachers[subject_index % 2].id,
                    ))
                    total_marks += 1

            for day_index, day in enumerate(weekdays):
                for session_name in ('morning', 'afternoon'):
                    if not Attendance.query.filter_by(student_id=student.id, date=day,
                                                      session=session_name).first():
                        status = 'late' if (student_index + day_index) % 13 == 0 else 'present'
                        db.session.add(Attendance(student_id=student.id, date=day, session=session_name,
                                                  status=status, marked_by=teachers[day_index % 2].id))
                        total_attendance += 1

            for behavior_index in range(2):
                behavior_day = today - timedelta(days=2 + behavior_index * 5)
                note = f'DEMO: positive classroom participation example {behavior_index + 1}.'
                exists = Behavior.query.filter_by(student_id=student.id, date=behavior_day, note=note).first()
                if not exists:
                    db.session.add(Behavior(student_id=student.id, positive_points=1 + behavior_index,
                                            negative_points=0, date=behavior_day, note=note,
                                            recorded_by=teachers[behavior_index].id))
                    total_behavior += 1

    db.session.commit()
    print(f'Demo class rosters ready for {len(rooms)} classes; added {total_students} students, '
          f'{total_marks} exam marks, {total_attendance} attendance rows and {total_behavior} behavior entries.')
    print('Demo login: demo_admin / School123!')


with app.app_context():
    if '--demo-class-rosters' in sys.argv:
        add_demo_class_rosters()
        raise SystemExit
    if '--demo-data' not in sys.argv and '--demo-accounts' not in sys.argv:
        print('Demo data is disabled by default. Use python seed.py --demo-data or '
              'python seed.py --demo-class-rosters only when you want sample records.')
        raise SystemExit

    if UserAccount.query.filter_by(username='admin').first():
        if '--demo-accounts' in sys.argv:
            demo_accounts = [
                ('demo_admin', 'Admin', 'Demo School Admin'),
                ('demo_hr', 'HR', 'Demo HR'),
                ('demo_management', 'Management', 'Demo Management'),
                ('demo_principal', 'Principal', 'Demo Principal'),
                ('demo_viceprincipal', 'Vice Principal', 'Demo Vice Principal'),
                ('demo_itadmin', 'IT Admin', 'Demo IT Administrator'),
                ('demo_teacher1', 'Teacher', 'Demo Teacher One'),
                ('demo_teacher2', 'Teacher', 'Demo Teacher Two'),
                ('demo_parent1', 'Parent', 'Demo Parent One'),
                ('demo_parent2', 'Parent', 'Demo Parent Two'),
            ]
            added = []
            for username, role, full_name in demo_accounts:
                if UserAccount.query.filter_by(username=username).first():
                    continue
                email = f'{username}@school.test'
                if UserAccount.query.filter_by(email=email).first():
                    email = f'{username}@demo.school.test'
                db.session.add(UserAccount(
                    username=username, email=email, role=role, full_name=full_name,
                    password_hash=generate_password_hash(PASSWORD),
                ))
                added.append(username)
            db.session.commit()
            print('Added demo accounts: ' + (', '.join(added) if added else 'none (already present)'))
            print('Password for new demo accounts: ' + PASSWORD)
        else:
            print('Existing database found. To add separate demo logins, run: python seed.py --demo-accounts')
        raise SystemExit

    admin = user('admin', 'admin@school.test', 'Admin', 'Amie Jallow', 'School Administrator', 45000, '+220 700 0001')
    hr = user('hr', 'hr@school.test', 'HR', 'Binta Sanneh', 'HR Officer', 38000, '+220 700 0002')
    mgmt = user('management', 'management@school.test', 'Management', 'Omar Ceesay', 'Head Teacher', 60000, '+220 700 0003')
    user('principal', 'principal@school.test', 'Principal', 'Aminata Jallow', 'Principal', 65000, '+220 700 0006')
    user('viceprincipal', 'viceprincipal@school.test', 'Vice Principal', 'Musa Sanneh', 'Vice Principal', 55000, '+220 700 0007')
    user('itadmin', 'itadmin@school.test', 'IT Admin', 'Lamin Sowe', 'IT Administrator', 42000, '+220 700 0008')
    t1 = user('teacher1', 'teacher1@school.test', 'Teacher', 'Fatou Bah', 'Maths Teacher', 30000, '+220 700 0004')
    t2 = user('teacher2', 'teacher2@school.test', 'Teacher', 'Lamin Darboe', 'English Teacher', 30000, '+220 700 0005')
    user('parent1', 'parent1@mail.test', 'Parent', 'Mariama Touray', None, None, None)
    user('parent2', 'parent2@mail.test', 'Parent', 'Ebrima Jatta', None, None, None)

    g5 = Grade(grade_level=5, grade_name='Grade 5')
    g6 = Grade(grade_level=6, grade_name='Grade 6')
    db.session.add_all([g5, g6])
    db.session.flush()
    c5a = ClassRoom(class_name='5A', grade_id=g5.id, teacher_id=t1.id)
    c6a = ClassRoom(class_name='6A', grade_id=g6.id, teacher_id=t2.id)
    db.session.add_all([c5a, c6a])
    db.session.flush()

    maths, english, science = Subject(name='Mathematics', code='MATH'), Subject(name='English', code='ENG'), Subject(name='Science', code='SCI')
    db.session.add_all([maths, english, science])
    db.session.flush()
    db.session.add_all([
        SubjectTeacherAssignment(class_id=c5a.id, subject_id=maths.id, teacher_id=t1.id, assigned_by=admin.id),
        SubjectTeacherAssignment(class_id=c5a.id, subject_id=english.id, teacher_id=t2.id, assigned_by=admin.id),
        SubjectTeacherAssignment(class_id=c5a.id, subject_id=science.id, teacher_id=t2.id, assigned_by=admin.id),
    ])

    people = [
        ('Isatou Touray', '2015-03-12', 'Serekunda', 'parent1@mail.test', c5a),
        ('Modou Touray', '2013-07-01', 'Serekunda', 'parent1@mail.test', c6a),
        ('Awa Jatta', '2015-11-20', 'Bakau', 'parent2@mail.test', c5a),
        ('Sulayman Njie', '2015-01-05', 'Brikama', 'njie.family@mail.test', c5a),
        ('Nyima Colley', '2013-09-17', 'Kanifing', 'colley.family@mail.test', c6a),
    ]
    students = []
    for name, dob, addr, email, room in people:
        s = Student(full_name=name, dob=dob, address=addr, parent_link=email, class_id=room.id,
                    health_condition='Asthma' if name == 'Awa Jatta' else '')
        db.session.add(s)
        students.append(s)
    db.session.flush()

    today = date.today()
    statuses = ['present', 'present', 'present', 'late', 'present', 'authorized_absent', 'present', 'unauthorized_absent']
    for d in range(1, 6):
        day = today - timedelta(days=d)
        if day.weekday() >= 5:
            continue
        for i, s in enumerate(students):
            db.session.add(Attendance(student_id=s.id, date=day, status=statuses[(i + d) % len(statuses)],
                                      marked_by=t1.id))

    db.session.add_all([
        Behavior(student_id=students[0].id, positive_points=3, date=today - timedelta(days=2),
                 note='Helped a classmate with fractions', recorded_by=t1.id),
        Behavior(student_id=students[2].id, negative_points=2, date=today - timedelta(days=1),
                 note='Talking during the lesson', recorded_by=t1.id),
        Behavior(student_id=students[1].id, positive_points=5, date=today - timedelta(days=3),
                 note='Won the school spelling bee', recorded_by=t2.id),
    ])

    for s, subj, kind, title, score in [
        (students[0], maths, 'Assignment', 'Assignment 1', 84), (students[0], maths, 'Exam', 'Mid-term', 78),
        (students[0], english, 'Assignment', 'Essay', 91), (students[2], maths, 'Exam', 'Mid-term', 55),
        (students[1], science, 'Exam', 'Mid-term', 88),
    ]:
        db.session.add(AcademicResult(student_id=s.id, subject_id=subj.id, term='Term 1 2026', score=score,
                                      grade_letter=grade_letter(score), assessment_type=kind, title=title,
                                      recorded_by=t1.id))

    for day, start, end, subj, teacher in [
        ('Monday', '08:00', '09:00', maths, t1), ('Monday', '09:00', '10:00', english, t2),
        ('Tuesday', '08:00', '09:00', science, t2), ('Wednesday', '08:00', '09:00', maths, t1),
    ]:
        db.session.add(TimetableEntry(class_id=c5a.id, subject_id=subj.id, day_of_week=day, start_time=start,
                                      end_time=end, teacher_id=teacher.id, teacher_name=teacher.full_name))

    db.session.add(ExamSchedule(class_id=c5a.id, subject_id=maths.id, title='End of Term 1 Maths',
                                exam_date=today + timedelta(days=14), start_time='09:00', end_time='11:00', venue='Hall A'))
    db.session.add(CalendarEvent(title='Parents Evening', event_date=(today + timedelta(days=10)).isoformat(),
                                 description='Meet your child\'s teachers.'))

    db.session.add(Payslip(staff_id=t1.id, month=today.strftime('%Y-%m'), basic_salary=30000, allowances=2000,
                           deductions=1500, net_pay=30500, created_by=hr.id))
    db.session.commit()
    print('Demo data created. Log in with admin / hr / management / teacher1 / parent1 - password:', PASSWORD)
