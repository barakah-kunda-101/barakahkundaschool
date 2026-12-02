from flask import Blueprint, jsonify, request, session
from sqlalchemy import or_

from extensions import db
from models import SystemSetting, Message, UserAccount
from routes.helpers import api_roles, current_user, parent_children
from routes.services import (
    student_basic, attendance_summary, behavior_summary, build_report_card,
    timetable_for_class, exams_for_class,
)

parent_bp = Blueprint('parent', __name__, url_prefix='/api')


@parent_bp.route('/parent/overview', methods=['GET'])
@api_roles('Parent')
def parent_overview():
    """Everything a parent may see, for every child linked to their e-mail."""
    user = current_user()
    settings = {s.key: s.value == 'true' for s in SystemSetting.query.filter(
        SystemSetting.key.in_(('parent_attendance', 'parent_results'))).all()}
    children = []
    for s in parent_children(user.email, user.parent_phone):
        info = student_basic(s)
        info.update({
            "attendance": attendance_summary(s.id) if settings.get('parent_attendance', True) else None,
            "report": build_report_card(s) if settings.get('parent_results', False) else None,
            "timetable": timetable_for_class(s.class_id) if s.class_id else [],
            "exams": exams_for_class(s.class_id, upcoming_only=True) if s.class_id else [],
        })
        children.append(info)
    return jsonify({"phone": user.parent_phone, "children": children,
                    "reports_released": settings.get('parent_results', False)})


@parent_bp.route('/parent/contact', methods=['POST'])
@api_roles('Parent')
def parent_contact_school():
    data = request.get_json(silent=True) or {}
    subject = str(data.get('subject') or '').strip()
    body = str(data.get('body') or '').strip()
    if not subject or not body:
        return jsonify({"message": "Enter a subject and message."}), 400
    if len(subject) > 150 or len(body) > 4000:
        return jsonify({"message": "Subject must be 150 characters or fewer and message 4,000 characters or fewer."}), 400
    office = (UserAccount.query.filter_by(role='Admin').order_by(UserAccount.id).first()
              or UserAccount.query.filter_by(role='Principal').order_by(UserAccount.id).first()
              or UserAccount.query.filter_by(role='Vice Principal').order_by(UserAccount.id).first())
    if not office:
        return jsonify({"message": "The school has not set up an office contact account yet."}), 503
    db.session.add(Message(sender_id=session['user_id'], recipient_id=office.id,
                           subject=subject, body=body))
    db.session.commit()
    return jsonify({"message": "Your message was sent to the school office."}), 201


@parent_bp.route('/parent/messages', methods=['GET'])
@api_roles('Parent')
def parent_messages():
    user_id = session['user_id']
    rows = (Message.query.filter(or_(Message.sender_id == user_id, Message.recipient_id == user_id))
            .order_by(Message.sent_at.desc(), Message.id.desc()).limit(100).all())
    output = []
    for message in rows:
        other = message.sender if message.recipient_id == user_id else message.recipient
        if not other or other.role not in ('Admin', 'Principal', 'Vice Principal'):
            continue
        output.append({"id": message.id, "from": message.sender.display_name,
                       "from_role": message.sender.role, "to": message.recipient.display_name,
                       "subject": message.subject, "body": message.body,
                       "sent_at": message.sent_at.strftime('%Y-%m-%d %H:%M') if message.sent_at else '',
                       "incoming": message.recipient_id == user_id, "is_read": message.is_read})
    return jsonify(output)


@parent_bp.route('/parent/messages/<int:message_id>/read', methods=['POST'])
@api_roles('Parent')
def parent_mark_message_read(message_id):
    message = db.session.get(Message, message_id)
    if not message or message.recipient_id != session['user_id'] or message.sender.role not in ('Admin', 'Principal', 'Vice Principal'):
        return jsonify({"message": "Message not found."}), 404
    message.is_read = True
    db.session.commit()
    return jsonify({"message": "Marked as read."})
