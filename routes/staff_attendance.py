from datetime import datetime, date, timedelta

from flask import Blueprint, request, jsonify, session, current_app

from extensions import db
from models import StaffAttendance, STAFF_ROLES, SystemSetting
from routes.helpers import api_roles, check_on_site, fmt_dt, parse_date

staff_attendance_bp = Blueprint('staff_attendance', __name__, url_prefix='/api')
CLOCK_ROLES = tuple(role for role in STAFF_ROLES if role != 'Management')


def _coords(data):
    try:
        lat = float(data.get('lat'))
        lng = float(data.get('lng'))
    except (TypeError, ValueError):
        return None
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return None
    return lat, lng


def _todays_open_record(user_id):
    start = datetime.combine(date.today(), datetime.min.time())
    return (StaffAttendance.query
            .filter(StaffAttendance.user_id == user_id,
                    StaffAttendance.clock_in >= start,
                    StaffAttendance.clock_out.is_(None))
            .order_by(StaffAttendance.clock_in.desc()).first())


def _offsite_message(distance):
    setting = db.session.get(SystemSetting, 'gps_radius_m')
    radius = float(setting.value) if setting else current_app.config.get('SCHOOL_RADIUS_M', 200)
    return (f"Your device is about {round(distance)} m from the saved school location; the allowed radius is {round(radius)} m. "
            "If you are on campus, ask the IT Admin to update the school GPS point or radius.")


@staff_attendance_bp.route('/staff/clock/status', methods=['GET'])
@api_roles(*CLOCK_ROLES)
def clock_status():
    rec = _todays_open_record(session['user_id'])
    return jsonify({
        "clocked_in": bool(rec),
        "since": rec.clock_in.strftime('%H:%M') if rec else None,
        "gps_enforced": check_on_site(0, 0)[0] is not None,
    })


@staff_attendance_bp.route('/staff/clock-in', methods=['POST'])
@api_roles(*CLOCK_ROLES)
def clock_in():
    coords = _coords(request.json or {})
    if not coords:
        return jsonify({"message": "We could not read your GPS location. Allow location access and try again."}), 400

    existing = _todays_open_record(session['user_id'])
    if existing:
        return jsonify({"message": f"You are already clocked in since {existing.clock_in.strftime('%H:%M')}."}), 409

    on_site, distance = check_on_site(*coords)
    if on_site is False:
        return jsonify({"message": _offsite_message(distance)}), 403

    rec = StaffAttendance(user_id=session['user_id'], clock_in=datetime.now(),
                          in_lat=coords[0], in_lng=coords[1], in_on_site=on_site)
    db.session.add(rec)
    db.session.commit()
    return jsonify({"message": f"Clocked in at {rec.clock_in.strftime('%H:%M')}. Location recorded."}), 201


@staff_attendance_bp.route('/staff/clock-out', methods=['POST'])
@api_roles(*CLOCK_ROLES)
def clock_out():
    coords = _coords(request.json or {})
    if not coords:
        return jsonify({"message": "We could not read your GPS location. Allow location access and try again."}), 400

    rec = _todays_open_record(session['user_id'])
    if not rec:
        return jsonify({"message": "You are not clocked in today."}), 409

    on_site, distance = check_on_site(*coords)
    if on_site is False:
        return jsonify({"message": _offsite_message(distance)}), 403
    rec.clock_out = datetime.now()
    rec.out_lat, rec.out_lng, rec.out_on_site = coords[0], coords[1], on_site
    db.session.commit()

    hours = round((rec.clock_out - rec.clock_in).total_seconds() / 3600, 2)
    return jsonify({"message": f"Clocked out at {rec.clock_out.strftime('%H:%M')}. Hours worked: {hours}."})


def _site_label(value):
    if value is None:
        return 'Not checked'
    return 'On site' if value else 'Off site'


@staff_attendance_bp.route('/staff-attendance', methods=['GET'])
@api_roles('HR', 'Management', 'Principal', 'IT Admin')
def get_staff_attendance():
    query = StaffAttendance.query
    day = parse_date(request.args.get('date'))
    if day:
        query = query.filter(StaffAttendance.clock_in >= datetime.combine(day, datetime.min.time()),
                             StaffAttendance.clock_in < datetime.combine(day + timedelta(days=1), datetime.min.time()))
    staff_id = request.args.get('staff_id', type=int)
    if staff_id:
        query = query.filter_by(user_id=staff_id)

    output = []
    for r in query.order_by(StaffAttendance.clock_in.desc()).limit(500).all():
        hours = round((r.clock_out - r.clock_in).total_seconds() / 3600, 2) if r.clock_out else None
        output.append({
            "id": r.id,
            "staff_id": r.user_id,
            "username": r.user.display_name,
            "role": r.user.role,
            "clock_in": fmt_dt(r.clock_in),
            "clock_out": fmt_dt(r.clock_out),
            "hours_worked": hours,
            "in_location": _site_label(r.in_on_site),
            "out_location": _site_label(r.out_on_site) if r.clock_out else None,
            "in_map": f"https://www.google.com/maps?q={r.in_lat},{r.in_lng}" if r.in_lat is not None else None,
            "out_map": f"https://www.google.com/maps?q={r.out_lat},{r.out_lng}" if r.out_lat is not None else None,
        })
    return jsonify(output)
