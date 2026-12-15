from flask import Blueprint, request, jsonify
from datetime import datetime
import random
import re

from extensions import db
from models import Student, ClassRoom, Attendance, Behavior, AcademicResult, KUNDAS, STAFF_ROLES
from routes.helpers import (
    api_roles, teacher_class_ids, can_view_student, save_student_photo,
    delete_student_photo, valid_email, parse_date, body_ints,
)
from routes.services import student_basic, student_full_detail
from flask import session

students_bp = Blueprint('students', __name__, url_prefix='/api')


def next_student_code(registration_year):
    """Use BKS + selected two-digit year + a school-wide continuous sequence."""
    latest = Student.query.order_by(Student.id.desc()).all()
    sequence = 0
    for row in latest:
        match = re.fullmatch(r'BKS\d{2}(\d+)', row.student_code or '')
        if match:
            sequence = max(sequence, int(match.group(1)))
    return f"BKS{registration_year % 100:02d}{sequence + 1:03d}"


@students_bp.route('/students', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'Principal', 'Vice Principal', 'IT Admin')
def list_students():
    query = Student.query
    class_id = request.args.get('class_id', type=int)

    if session['role'] == 'Teacher':
        allowed = teacher_class_ids(session['user_id'])
        if class_id is not None and class_id not in allowed:
            return jsonify({"message": "That is not one of your classes."}), 403
        query = query.filter(Student.class_id.in_(list(allowed) or [0]))

    if class_id is not None:
        query = query.filter_by(class_id=class_id)
    if request.args.get('unassigned') == '1':
        query = query.filter(Student.class_id.is_(None))

    return jsonify([student_basic(s) for s in query.order_by(Student.full_name).all()])


@students_bp.route('/student-directory', methods=['GET'])
@api_roles(*STAFF_ROLES)
def student_directory():
    """A low-detail school roster available to staff for class organization."""
    query = Student.query
    if request.args.get('unassigned') == '1':
        query = query.filter(Student.class_id.is_(None))
    rows = query.order_by(Student.full_name).all()
    return jsonify([{
        "id": student.id,
        "student_code": student.student_code or '',
        "full_name": student.full_name,
        "status": student.status or 'active',
        "class_id": student.class_id,
        "class_name": student.class_room.class_name if student.class_room else None,
        "grade_name": student.class_room.grade.grade_name if student.class_room else None,
        "grade_level": student.class_room.grade.grade_level if student.class_room else None,
    } for student in rows])


@students_bp.route('/students', methods=['POST'])
@api_roles('Admin')
def add_student():
    """Student registration form. Sent as multipart/form-data so the
    passport photo can be attached."""
    form = request.form
    required = ['full_name', 'dob', 'address', 'parent_link', 'gender', 'registration_year']
    if not all((form.get(k) or '').strip() for k in required):
        return jsonify({"message": "Full name, date of birth, address and parent phone are required."}), 400
    if form.get('gender') not in ('Female', 'Male', 'Other'):
        return jsonify({"message": "Choose a valid gender."}), 400
    try:
        registration_year = int(form.get('registration_year'))
    except (TypeError, ValueError):
        return jsonify({"message": "Choose a valid registration year."}), 400
    if not 1900 <= registration_year <= 2100:
        return jsonify({"message": "Registration year must be between 1900 and 2100."}), 400

    parent_contact = form['parent_link'].strip()
    if '@' in parent_contact and not valid_email(parent_contact):
        return jsonify({"message": "Enter a valid parent phone number or email address."}), 400
    if '@' not in parent_contact and len(''.join(ch for ch in parent_contact if ch.isdigit())) < 7:
        return jsonify({"message": "Parent phone number must contain at least 7 digits."}), 400

    dob = parse_date(form['dob'])
    if dob is None:
        return jsonify({"message": "Date of birth is not a valid date."}), 400

    class_id = form.get('class_id', type=int)
    if class_id and not db.session.get(ClassRoom, class_id):
        return jsonify({"message": "Selected class does not exist."}), 400

    try:
        photo_name = save_student_photo(request.files.get('photo'))
    except ValueError as err:
        return jsonify({"message": str(err)}), 400

    kunda = (form.get('kunda') or '').strip()
    if not kunda:
        kunda = random.SystemRandom().choice(KUNDAS)
    if kunda not in KUNDAS:
        return jsonify({"message": "Choose one of the four valid Kundas."}), 400
    student = Student(
        student_code=next_student_code(registration_year),
        registration_year=registration_year,
        kunda=kunda,
        full_name=form['full_name'].strip(),
        gender=form['gender'].strip(),
        dob=dob.isoformat(),
        address=form['address'].strip(),
        health_condition=(form.get('health_condition') or '').strip(),
        parent_link=parent_contact.lower() if '@' in parent_contact else parent_contact,
        class_id=class_id or None,
        photo=photo_name,
    )
    db.session.add(student)
    db.session.commit()
    return jsonify({"message": f"{student.full_name} registered successfully as {student.student_code}.", "id": student.id, "student_code": student.student_code}), 201


@students_bp.route('/students/<int:student_id>', methods=['GET'])
@api_roles('Admin', 'Management', 'Teacher', 'Principal', 'Vice Principal', 'IT Admin')
def student_detail(student_id):
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"message": "Student not found."}), 404
    if not can_view_student(student):
        return jsonify({"message": "That student is not in one of your classes."}), 403
    return jsonify(student_full_detail(student))


@students_bp.route('/students/<int:student_id>', methods=['PUT'])
@api_roles('Admin', 'IT Admin')
def edit_student(student_id):
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"message": "Student not found."}), 404
    data = request.get_json(silent=True) or {}
    required = ('full_name', 'dob', 'address', 'parent_link', 'gender', 'registration_year')
    if not all(str(data.get(k, '')).strip() for k in required):
        return jsonify({"message": "Full name, date of birth, address and parent phone are required."}), 400
    if data.get('gender') not in ('Female', 'Male', 'Other'):
        return jsonify({"message": "Choose a valid gender."}), 400
    try:
        registration_year = int(data.get('registration_year'))
    except (TypeError, ValueError):
        return jsonify({"message": "Choose a valid registration year."}), 400
    if not 1900 <= registration_year <= 2100:
        return jsonify({"message": "Registration year must be between 1900 and 2100."}), 400
    dob = parse_date(data.get('dob'))
    if not dob:
        return jsonify({"message": "Date of birth is not a valid date."}), 400
    class_id = body_ints(data, 'class_id').get('class_id') if 'class_id' in data else student.class_id
    if class_id and not db.session.get(ClassRoom, class_id):
        return jsonify({"message": "Selected class does not exist."}), 400
    parent_contact = str(data['parent_link']).strip()
    if '@' in parent_contact and not valid_email(parent_contact):
        return jsonify({"message": "Enter a valid parent phone number or email address."}), 400
    if '@' not in parent_contact and len(''.join(ch for ch in parent_contact if ch.isdigit())) < 7:
        return jsonify({"message": "Parent phone number must contain at least 7 digits."}), 400
    student.full_name = str(data['full_name']).strip()
    student.gender = data['gender']
    if registration_year != student.registration_year:
        match = re.fullmatch(r'BKS\d{2}(\d+)', student.student_code or '')
        serial = match.group(1) if match else str(student.id).zfill(3)
        student.student_code = f'BKS{registration_year % 100:02d}{serial}'
    student.registration_year = registration_year
    kunda = str(data.get('kunda', student.kunda or '')).strip()
    if kunda not in KUNDAS:
        return jsonify({"message": "Choose one of the four valid Kundas."}), 400
    student.kunda = kunda
    student.dob = dob.isoformat()
    student.address = str(data['address']).strip()
    student.parent_link = parent_contact.lower() if '@' in parent_contact else parent_contact
    student.health_condition = str(data.get('health_condition') or '').strip()
    student.class_id = class_id
    if data.get('status') in ('active', 'inactive'):
        student.status = data['status']
    db.session.commit()
    return jsonify({"message": f"{student.full_name}'s record updated."})


@students_bp.route('/students/<int:student_id>', methods=['DELETE'])
@api_roles('Admin', 'IT Admin')
def delete_student(student_id):
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"message": "Student not found."}), 404
    # Remove student-owned rows first to satisfy databases with FK enforcement.
    Attendance.query.filter_by(student_id=student.id).delete(synchronize_session=False)
    Behavior.query.filter_by(student_id=student.id).delete(synchronize_session=False)
    AcademicResult.query.filter_by(student_id=student.id).delete(synchronize_session=False)
    deleted_name = student.full_name
    delete_student_photo(student.photo)
    db.session.delete(student)
    db.session.commit()
    return jsonify({"message": f"{deleted_name}'s record and linked attendance, behavior and marks were deleted."})


@students_bp.route('/students/<int:student_id>/class', methods=['PUT'])
@api_roles('Admin', 'Principal', 'Vice Principal')
def allocate_student_to_class(student_id):
    """Principal: promote, move, or allocate a student to a class."""
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"message": "Student not found."}), 404
    class_id = body_ints(request.json, 'class_id')['class_id']
    room = db.session.get(ClassRoom, class_id) if class_id else None
    if not room:
        return jsonify({"message": "Please choose a valid class."}), 400
    student.class_id = room.id
    db.session.commit()
    return jsonify({"message": f"{student.full_name} allocated to {room.class_name}."})


@students_bp.route('/students/<int:student_id>/photo', methods=['POST'])
@api_roles('Admin')
def replace_student_photo(student_id):
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"message": "Student not found."}), 404
    try:
        name = save_student_photo(request.files.get('photo'))
    except ValueError as err:
        return jsonify({"message": str(err)}), 400
    if not name:
        return jsonify({"message": "Please choose a photo."}), 400
    delete_student_photo(student.photo)
    student.photo = name
    db.session.commit()
    return jsonify({"message": "Photo updated."})
