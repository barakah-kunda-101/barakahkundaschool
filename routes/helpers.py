"""Shared helpers: role guards, data scoping, photo upload, GPS maths."""
import math
import os
import uuid
from datetime import date, datetime
from functools import wraps

from flask import session, jsonify, current_app, url_for, request
from sqlalchemy import func

from extensions import db
from models import (
    UserAccount, ClassRoom, Student, TimetableEntry, SubjectTeacherAssignment, STAFF_ROLES, SystemSetting,
)


# ---------------------------------------------------------------- guards
def api_roles(*roles):
    """Protect an API endpoint. With no roles given, any logged-in user passes."""
    def decorator(view):
        @wraps(view)
        def wrapped(*args, **kwargs):
            if 'user_id' not in session:
                return jsonify({"message": "Please log in."}), 401
            if session.get('must_change_password') and request.endpoint != 'auth.change_password':
                return jsonify({"message": "Set a new password before using the school system.",
                                "must_change_password": True}), 403
            if roles and session.get('role') not in roles:
                return jsonify({"message": "You do not have permission to do that."}), 403
            return view(*args, **kwargs)
        return wrapped
    return decorator


def current_user():
    uid = session.get('user_id')
    return db.session.get(UserAccount, uid) if uid else None


# ------------------------------------------------------------ data scope
def teacher_class_ids(user_id):
    """Classes a teacher may work with: the class they were allocated as
    class teacher, plus any class they teach on the timetable."""
    ids = {c.id for c in ClassRoom.query.filter_by(teacher_id=user_id).all()}
    ids |= {e.class_id for e in TimetableEntry.query.filter_by(teacher_id=user_id).all()}
    ids |= {a.class_id for a in SubjectTeacherAssignment.query.filter_by(teacher_id=user_id).all()}
    return ids


def parent_children(email=None, phone=None):
    """Children linked to a parent by the registered phone, with legacy email support."""
    if phone:
        rows = Student.query.filter(func.replace(func.replace(func.replace(Student.parent_link, ' ', ''), '-', ''), '+', '') == phone.strip().replace(' ', '').replace('-', '').replace('+', '')).all()
        if rows:
            return rows
    if not email:
        return []
    return Student.query.filter(func.lower(Student.parent_link) == email.strip().lower()).all()


def can_view_student(student):
    role = session.get('role')
    if role in ('Admin', 'Management', 'Principal', 'Vice Principal', 'IT Admin'):
        return True
    if role == 'Teacher':
        return student.class_id in teacher_class_ids(session['user_id'])
    if role == 'Parent':
        user = current_user()
        return bool(user) and ((user.parent_phone and (student.parent_link or '').strip().replace(' ', '').replace('-', '').replace('+', '') == user.parent_phone.replace(' ', '').replace('-', '').replace('+', '')) or (user.email and (student.parent_link or '').strip().lower() == user.email.lower()))
    return False


def photo_url(student):
    if student.photo:
        return url_for('static', filename='uploads/students/' + student.photo)
    return None


def parse_date(text, default=None):
    if not text:
        return default
    try:
        return datetime.strptime(text, '%Y-%m-%d').date()
    except ValueError:
        return None


def fmt_dt(value):
    return value.strftime('%Y-%m-%d %H:%M:%S') if value else None


# ---------------------------------------------------------------- photos
_MAGIC = {
    'jpg': (b'\xff\xd8\xff',),
    'jpeg': (b'\xff\xd8\xff',),
    'png': (b'\x89PNG\r\n\x1a\n',),
    'webp': (b'RIFF',),
}


def save_student_photo(file_storage):
    """Validate and store an uploaded passport photo. Returns the stored file
    name, or None if no file was sent. Raises ValueError for a bad file."""
    if not file_storage or not file_storage.filename:
        return None

    ext = file_storage.filename.rsplit('.', 1)[-1].lower() if '.' in file_storage.filename else ''
    if ext not in current_app.config['ALLOWED_PHOTO_EXTENSIONS']:
        raise ValueError('Photo must be a JPG, PNG or WEBP image.')

    head = file_storage.stream.read(12)
    file_storage.stream.seek(0)
    if not any(head.startswith(sig) for sig in _MAGIC[ext]):
        raise ValueError('That file is not a valid image.')

    folder = current_app.config['UPLOAD_FOLDER']
    os.makedirs(folder, exist_ok=True)
    name = f'{uuid.uuid4().hex}.{ext}'
    file_storage.save(os.path.join(folder, name))
    return name


def save_event_image(file_storage):
    """Validate and store an optional calendar notice image."""
    if not file_storage or not file_storage.filename:
        return None
    ext = file_storage.filename.rsplit('.', 1)[-1].lower() if '.' in file_storage.filename else ''
    if ext not in current_app.config['ALLOWED_PHOTO_EXTENSIONS']:
        raise ValueError('Event image must be a JPG, PNG or WEBP image.')
    head = file_storage.stream.read(12)
    file_storage.stream.seek(0)
    if not any(head.startswith(sig) for sig in _MAGIC[ext]):
        raise ValueError('That event image is not a valid image.')
    folder = current_app.config['EVENT_UPLOAD_FOLDER']
    os.makedirs(folder, exist_ok=True)
    name = f'{uuid.uuid4().hex}.{ext}'
    file_storage.save(os.path.join(folder, name))
    return name


def delete_event_image(name):
    if not name:
        return
    path = os.path.join(current_app.config['EVENT_UPLOAD_FOLDER'], name)
    if os.path.isfile(path):
        os.remove(path)


def delete_student_photo(name):
    if not name:
        return
    path = os.path.join(current_app.config['UPLOAD_FOLDER'], name)
    if os.path.isfile(path):
        os.remove(path)


# ------------------------------------------------------------------- GPS
def haversine_m(lat1, lng1, lat2, lng2):
    """Distance in metres between two GPS points."""
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def check_on_site(lat, lng):
    """Returns (on_site, distance_m). on_site is None when the school
    location has not been configured, so nothing is enforced."""
    cfg = current_app.config
    enabled = SystemSetting.query.get('gps_enabled')
    if enabled and enabled.value != 'true':
        return None, None
    lat_setting = SystemSetting.query.get('gps_lat')
    lng_setting = SystemSetting.query.get('gps_lng')
    radius_setting = SystemSetting.query.get('gps_radius_m')
    school_lat = float(lat_setting.value) if lat_setting else cfg.get('SCHOOL_LAT')
    school_lng = float(lng_setting.value) if lng_setting else cfg.get('SCHOOL_LNG')
    radius = float(radius_setting.value) if radius_setting else cfg.get('SCHOOL_RADIUS_M', 200)
    if school_lat is None or school_lng is None:
        return None, None
    dist = haversine_m(lat, lng, school_lat, school_lng)
    return dist <= radius, dist


def valid_email(text):
    text = (text or '').strip()
    return '@' in text and '.' in text.split('@')[-1] and ' ' not in text and len(text) <= 120


def to_amount(value, name):
    """Parse a money value; raises ValueError with a friendly message."""
    try:
        amount = round(float(value if value not in (None, '') else 0), 2)
    except (TypeError, ValueError):
        raise ValueError(f'{name} must be a number.')
    if amount < 0:
        raise ValueError(f'{name} cannot be negative.')
    return amount


def body_ints(data, *keys):
    """Return the JSON body as a dict with the given keys converted to int
    (HTML <select> values arrive as strings). Bad values become None."""
    data = dict(data or {})
    for key in keys:
        value = data.get(key)
        if value in (None, ''):
            data[key] = None
            continue
        try:
            data[key] = int(value)
        except (TypeError, ValueError):
            data[key] = None
    return data


def get_or_none(model, pk):
    """db.session.get that tolerates a missing/None primary key."""
    return db.session.get(model, pk) if pk is not None else None
