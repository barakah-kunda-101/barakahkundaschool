from flask import Blueprint, request, jsonify, session
from sqlalchemy import func
from werkzeug.security import generate_password_hash, check_password_hash

from extensions import db
from models import UserAccount, Student, STAFF_ROLES, SystemSetting
from routes.helpers import valid_email

auth_bp = Blueprint('auth', __name__, url_prefix='/api')


@auth_bp.route('/register', methods=['POST'])
def register():
    """Public self-registration.

    * The very first account ever created becomes the Admin (bootstrap).
    * After that, only PARENTS can self-register, and only with a phone number
      the school office recorded on their child's registration.
    Staff accounts are created by HR (Admin can create the initial HR account).
    """
    data = request.json or {}
    username = (data.get('username') or '').strip()
    email = (data.get('email') or '').strip().lower() or None
    phone = (data.get('phone') or '').strip()
    normalized_phone = phone.replace(' ', '').replace('-', '').replace('+', '')
    password = data.get('password') or ''

    if not username or not password:
        return jsonify({"message": "Username and password are required."}), 400
    if email and not valid_email(email):
        return jsonify({"message": "Please enter a valid email address."}), 400
    strong_passwords = db.session.get(SystemSetting, 'strong_passwords')
    min_length = 8 if strong_passwords and strong_passwords.value == 'true' else 6
    if len(password) < min_length:
        return jsonify({"message": f"Password must be at least {min_length} characters."}), 400

    # Parent accounts may remain after a school reset. Bootstrap a new Admin
    # whenever there are no staff accounts, even if parent logins exist.
    first_account = UserAccount.query.filter(UserAccount.role.in_(STAFF_ROLES)).count() == 0
    if first_account:
        role = 'Admin'
        if not email:
            return jsonify({"message": "A school account email is required for the first account."}), 400
    else:
        role = 'Parent'
        if not phone:
            return jsonify({"message": "Parent phone number is required."}), 400
        linked = next((s for s in Student.query.all() if s.parent_link.replace(' ', '').replace('-', '').replace('+', '') == normalized_phone), None)
        if not linked:
            return jsonify({
                "message": "No student is linked to this phone number. Please give the school office this number so they can link your child."
            }), 400
        # Keep compatibility with older databases whose email column is NOT NULL.
        email = email or f'parent-{normalized_phone}@phone.invalid'
    if role == 'Parent' and any(u.parent_phone and u.parent_phone.replace(' ', '').replace('-', '').replace('+', '') == normalized_phone for u in UserAccount.query.all()):
        return jsonify({"message": "That parent phone number is already registered."}), 409

    if UserAccount.query.filter_by(username=username).first():
        return jsonify({"message": "That username is already taken."}), 409
    if email and UserAccount.query.filter_by(email=email).first():
        return jsonify({"message": "That email is already registered."}), 409

    db.session.add(UserAccount(
        username=username, email=email, parent_phone=normalized_phone or None, role=role,
        password_hash=generate_password_hash(password),
        full_name=(data.get('full_name') or '').strip() or None,
    ))
    db.session.commit()
    extra = " You are the first user, so you are the Admin." if first_account else ""
    return jsonify({"message": "Account created successfully! You can now log in." + extra}), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json or {}
    ident = (data.get('username') or '').strip()
    normalized = ident.replace(' ', '').replace('-', '').replace('+', '')
    user = UserAccount.query.filter(
        (UserAccount.username == ident) | (func.lower(UserAccount.email) == ident.lower()) | (UserAccount.parent_phone == ident)
    ).first()
    if not user:
        user = next((u for u in UserAccount.query.filter(UserAccount.parent_phone.isnot(None)).all() if u.parent_phone.replace(' ', '').replace('-', '').replace('+', '') == normalized), None)
    if user and check_password_hash(user.password_hash, data.get('password', '')):
        session.clear()
        session['user_id'] = user.id
        session['username'] = user.username
        session['role'] = user.role
        session['display_name'] = user.display_name
        session['must_change_password'] = bool(user.must_change_password)
        return jsonify({"message": "Login successful!", "role": user.role,
                        "must_change_password": bool(user.must_change_password)}), 200
    return jsonify({"message": "Invalid credentials"}), 401


@auth_bp.route('/logout', methods=['POST'])
def logout():
    # Attendance is NOT closed here any more: staff use the Clock Out button,
    # which records their GPS position. A forgotten clock-out shows in HR's table.
    session.clear()
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route('/current_user', methods=['GET'])
def current_user_info():
    if 'user_id' in session:
        return jsonify({
            "logged_in": True,
            "username": session.get('username'),
            "display_name": session.get('display_name'),
            "role": session.get('role'),
            "must_change_password": bool(session.get('must_change_password')),
        }), 200
    return jsonify({"logged_in": False}), 401


@auth_bp.route('/change-password', methods=['POST'])
def change_password():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({"message": "Please log in."}), 401
    user = db.session.get(UserAccount, user_id)
    data = request.get_json(silent=True) or {}
    current = data.get('current_password') or ''
    new = data.get('new_password') or ''
    confirm = data.get('confirm_password') or ''
    if not user or not check_password_hash(user.password_hash, current):
        return jsonify({"message": "The current or temporary password is incorrect."}), 400
    setting = db.session.get(SystemSetting, 'strong_passwords')
    minimum = 8 if setting and setting.value == 'true' else 6
    if len(new) < minimum:
        return jsonify({"message": f"New password must be at least {minimum} characters."}), 400
    if new != confirm:
        return jsonify({"message": "The new passwords do not match."}), 400
    if check_password_hash(user.password_hash, new):
        return jsonify({"message": "Choose a password different from the temporary password."}), 400
    user.password_hash = generate_password_hash(new)
    user.must_change_password = False
    db.session.commit()
    session['must_change_password'] = False
    return jsonify({"message": "Password updated successfully."})
