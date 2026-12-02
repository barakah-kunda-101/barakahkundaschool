import os
import uuid
from flask import Blueprint, request, jsonify, current_app, send_from_directory, session, abort
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash

from extensions import db
from models import (UserAccount, StaffAttendance, Payslip, StaffDocument, STAFF_ROLES,
                    ClassRoom, TimetableEntry, SubjectTeacherAssignment, DutyAssignment,
                    Message, SystemSetting)
from routes.helpers import api_roles, valid_email, to_amount, fmt_dt

staff_bp = Blueprint('staff', __name__, url_prefix='/api')


def staff_dict(u, with_salary=False):
    data = {
        "id": u.id,
        "full_name": u.display_name,
        "username": u.username,
        "email": u.email,
        "role": u.role,
        "phone": u.phone or '',
        "position": u.position or '',
    }
    if with_salary:
        data["base_salary"] = u.base_salary
    return data


@staff_bp.route('/staff', methods=['GET'])
@api_roles('Admin', 'Management', 'HR', 'Principal', 'Vice Principal', 'IT Admin')
def list_staff():
    users = (UserAccount.query.filter(UserAccount.role.in_(STAFF_ROLES))
             .order_by(UserAccount.full_name, UserAccount.username).all())
    show_salary = session.get('role') in ('HR', 'Management')
    return jsonify([staff_dict(u, with_salary=show_salary) for u in users])


@staff_bp.route('/staff', methods=['POST'])
@api_roles('Admin', 'Management', 'HR')
def add_staff():
    data = request.json or {}
    full_name = (data.get('full_name') or '').strip()
    username = (data.get('username') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    role = data.get('role')

    if session.get('role') == 'Admin' and role != 'HR':
        return jsonify({"message": "The School Admin may create the first HR account. HR registers other staff."}), 403
    if session.get('role') == 'Management' and role != 'HR':
        return jsonify({"message": "Management can set up the HR account. HR registers other staff."}), 403

    if not full_name or not username or not password or (role != 'HR' and not email):
        return jsonify({"message": "Full name, username, password, and (for non-HR staff) email are required."}), 400
    if role not in STAFF_ROLES:
        return jsonify({"message": "Choose a valid staff role."}), 400
    if email and not valid_email(email):
        return jsonify({"message": "Please enter a valid email address."}), 400
    strong_passwords = db.session.get(SystemSetting, 'strong_passwords')
    min_length = 8 if strong_passwords and strong_passwords.value == 'true' else 6
    if len(password) < min_length:
        return jsonify({"message": f"Password must be at least {min_length} characters."}), 400
    if UserAccount.query.filter_by(username=username).first():
        return jsonify({"message": "That username is already taken."}), 409
    if email and UserAccount.query.filter_by(email=email).first():
        return jsonify({"message": "That email is already registered."}), 409

    try:
        salary = to_amount(data.get('base_salary'), 'Base salary') if data.get('base_salary') not in (None, '') else None
    except ValueError as err:
        return jsonify({"message": str(err)}), 400

    user = UserAccount(
        username=username, email=email, role=role, full_name=full_name,
        phone=(data.get('phone') or '').strip() or None,
        position=(data.get('position') or '').strip() or None,
        base_salary=salary,
        password_hash=generate_password_hash(password),
        must_change_password=True,
    )
    db.session.add(user)
    db.session.commit()
    return jsonify({"message": f"{full_name} added as {role}.", "id": user.id}), 201


@staff_bp.route('/staff/<int:user_id>', methods=['GET'])
@api_roles('Admin', 'Management', 'HR')
def staff_detail(user_id):
    user = db.session.get(UserAccount, user_id)
    if not user or user.role not in STAFF_ROLES:
        return jsonify({"message": "Staff member not found."}), 404

    show_salary = session.get('role') in ('HR', 'Management')
    data = staff_dict(user, with_salary=show_salary)
    recent = (StaffAttendance.query.filter_by(user_id=user.id)
              .order_by(StaffAttendance.clock_in.desc()).limit(5).all())
    data["recent_attendance"] = [{
        "clock_in": fmt_dt(r.clock_in), "clock_out": fmt_dt(r.clock_out),
    } for r in recent]
    data["payslip_count"] = Payslip.query.filter_by(staff_id=user.id).count()
    data["joined"] = user.created_at.strftime('%Y-%m-%d') if user.created_at else None
    return jsonify(data)


@staff_bp.route('/staff/<int:user_id>', methods=['PUT'])
@api_roles('HR')
def edit_staff(user_id):
    user = db.session.get(UserAccount, user_id)
    if not user or user.role not in STAFF_ROLES:
        return jsonify({"message": "Staff member not found."}), 404
    data = request.get_json(silent=True) or {}
    full_name = (data.get('full_name') or '').strip()
    username = (data.get('username') or '').strip()
    email = (data.get('email') or '').strip().lower()
    role = data.get('role')
    if not full_name or not username or role not in STAFF_ROLES or (role != 'HR' and not email):
        return jsonify({"message": "Name, username, valid staff role, and (for non-HR roles) email are required."}), 400
    if email and not valid_email(email):
        return jsonify({"message": "Please enter a valid email address."}), 400
    if UserAccount.query.filter(UserAccount.username == username, UserAccount.id != user.id).first():
        return jsonify({"message": "That username is already taken."}), 409
    if email and UserAccount.query.filter(UserAccount.email == email, UserAccount.id != user.id).first():
        return jsonify({"message": "That email is already registered."}), 409
    password = (data.get('password') or '').strip()
    strong_passwords = db.session.get(SystemSetting, 'strong_passwords')
    min_length = 8 if strong_passwords and strong_passwords.value == 'true' else 6
    if password and len(password) < min_length:
        return jsonify({"message": f"Password must be at least {min_length} characters."}), 400
    try:
        salary = to_amount(data.get('base_salary'), 'Base salary') if data.get('base_salary') not in (None, '') else None
    except ValueError as err:
        return jsonify({"message": str(err)}), 400
    user.full_name = full_name
    user.username = username
    user.email = email or None
    user.role = role
    user.position = (data.get('position') or '').strip() or None
    user.phone = (data.get('phone') or '').strip() or None
    user.base_salary = salary
    if password:
        user.password_hash = generate_password_hash(password)
        user.must_change_password = True
    db.session.commit()
    return jsonify({"message": f"{full_name}'s staff account updated."})


@staff_bp.route('/staff/<int:user_id>/reset-password', methods=['POST'])
@api_roles('IT Admin')
def reset_staff_password(user_id):
    user = db.session.get(UserAccount, user_id)
    if not user or user.role not in (*STAFF_ROLES, 'Parent'):
        return jsonify({"message": "Account not found."}), 404
    password = (request.get_json(silent=True) or {}).get('password') or ''
    setting = db.session.get(SystemSetting, 'strong_passwords')
    minimum = 8 if setting and setting.value == 'true' else 6
    if len(password) < minimum:
        return jsonify({"message": f"Password must be at least {minimum} characters."}), 400
    user.password_hash = generate_password_hash(password)
    user.must_change_password = True
    db.session.commit()
    return jsonify({"message": f"Password reset for {user.display_name}. They must choose a new password at their next sign-in."})


@staff_bp.route('/system/parent-accounts', methods=['GET'])
@api_roles('IT Admin')
def parent_accounts():
    users = UserAccount.query.filter_by(role='Parent').order_by(UserAccount.full_name, UserAccount.username).all()
    return jsonify([{"id": user.id, "full_name": user.display_name, "email": user.email or '',
                     "phone": user.parent_phone or user.phone or ''} for user in users])


@staff_bp.route('/staff/<int:user_id>', methods=['DELETE'])
@api_roles('HR')
def delete_staff(user_id):
    user = db.session.get(UserAccount, user_id)
    if not user or user.role not in STAFF_ROLES:
        return jsonify({"message": "Staff member not found."}), 404
    if user.id == session.get('user_id'):
        return jsonify({"message": "You cannot delete your own HR account."}), 409
    if user.role == 'HR' and UserAccount.query.filter_by(role='HR').count() <= 1:
        return jsonify({"message": "The last HR account cannot be deleted."}), 409
    # Unlink teaching allocations while removing the account and its private records.
    ClassRoom.query.filter_by(teacher_id=user.id).update({ClassRoom.teacher_id: None}, synchronize_session=False)
    TimetableEntry.query.filter_by(teacher_id=user.id).update(
        {TimetableEntry.teacher_id: None, TimetableEntry.teacher_name: None}, synchronize_session=False)
    SubjectTeacherAssignment.query.filter_by(teacher_id=user.id).delete(synchronize_session=False)
    DutyAssignment.query.filter_by(teacher_id=user.id).delete(synchronize_session=False)
    StaffAttendance.query.filter_by(user_id=user.id).delete(synchronize_session=False)
    Payslip.query.filter_by(staff_id=user.id).delete(synchronize_session=False)
    documents = StaffDocument.query.filter_by(staff_id=user.id).all()
    for document in documents:
        path = os.path.join(current_app.instance_path, 'private_staff_documents', document.file_name)
        if os.path.isfile(path):
            os.remove(path)
    StaffDocument.query.filter_by(staff_id=user.id).delete(synchronize_session=False)
    Message.query.filter((Message.sender_id == user.id) | (Message.recipient_id == user.id)).delete(synchronize_session=False)
    name = user.display_name
    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": f"{name}'s account and linked payroll, document, attendance, message and duty records were deleted. Class and timetable links were cleared."})


@staff_bp.route('/staff-documents', methods=['GET', 'POST'])
@api_roles('HR', 'Management')
def staff_documents():
    if request.method == 'POST':
        if session.get('role') != 'HR':
            return jsonify({"message": "Only HR can add staff documents."}), 403
        staff_id = request.form.get('staff_id', type=int)
        staff = db.session.get(UserAccount, staff_id) if staff_id else None
        file = request.files.get('document')
        kind = (request.form.get('document_type') or '').strip()
        if not staff or staff.role not in STAFF_ROLES or not kind or not file or not file.filename:
            return jsonify({"message": "Choose a staff member, document type and file."}), 400
        safe = secure_filename(file.filename)
        ext = safe.rsplit('.', 1)[-1].lower() if '.' in safe else ''
        if ext not in {'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'}:
            return jsonify({"message": "Use a PDF, image or Word document."}), 400
        folder = os.path.join(current_app.instance_path, 'private_staff_documents')
        os.makedirs(folder, exist_ok=True)
        stored = f'{uuid.uuid4().hex}.{ext}'
        file.save(os.path.join(folder, stored))
        record = StaffDocument(staff_id=staff.id, document_type=kind[:80], file_name=stored, uploaded_by=session['user_id'])
        db.session.add(record)
        db.session.commit()
        return jsonify({"message": "Staff document saved to the private staff file.", "id": record.id}), 201
    rows = StaffDocument.query.order_by(StaffDocument.uploaded_at.desc()).limit(300).all()
    return jsonify([{"id": d.id, "staff_id": d.staff_id, "staff_name": d.staff.display_name,
        "document_type": d.document_type, "uploaded_at": d.uploaded_at.strftime('%Y-%m-%d') if d.uploaded_at else ''}
        for d in rows])


@staff_bp.route('/staff-documents/<int:document_id>', methods=['GET'])
@api_roles('HR', 'Management')
def download_staff_document(document_id):
    record = db.session.get(StaffDocument, document_id)
    if not record:
        abort(404)
    folder = os.path.join(current_app.instance_path, 'private_staff_documents')
    return send_from_directory(folder, record.file_name, as_attachment=True)
