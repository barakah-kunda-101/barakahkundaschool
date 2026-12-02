from flask import Blueprint, request, jsonify, session
from sqlalchemy import or_
from datetime import datetime

from extensions import db
from models import Message, UserAccount, STAFF_ROLES
from routes.helpers import api_roles, body_ints, get_or_none

messaging_bp = Blueprint('messaging', __name__, url_prefix='/api')


@messaging_bp.route('/staff-directory', methods=['GET'])
@api_roles(*STAFF_ROLES)
def staff_directory():
    """Everyone on staff except the current user (the 'send to' dropdown)."""
    users = (UserAccount.query
             .filter(UserAccount.id != session['user_id'], UserAccount.role.in_(STAFF_ROLES))
             .order_by(UserAccount.full_name, UserAccount.username).all())
    return jsonify([{"id": u.id, "username": u.display_name, "role": u.role} for u in users])


@messaging_bp.route('/messages', methods=['POST'])
@api_roles(*STAFF_ROLES)
def send_message():
    data = body_ints(request.json, 'recipient_id')
    subject = str(data.get('subject') or '').strip()
    body = str(data.get('body') or '').strip()
    if not data.get('recipient_id') or not subject or not body:
        return jsonify({"message": "Recipient, subject and message are required."}), 400

    recipient = get_or_none(UserAccount, data['recipient_id'])
    sender = get_or_none(UserAccount, session['user_id'])
    if not sender or not recipient or recipient.id == session['user_id']:
        return jsonify({"message": "Choose a staff member to message."}), 400
    if len(subject) > 150 or len(body) > 4000:
        return jsonify({"message": "Subject must be 150 characters or fewer and message 4,000 characters or fewer."}), 400
    if recipient.role == 'Parent':
        has_parent_thread = Message.query.filter(or_(
            (Message.sender_id == recipient.id) & (Message.recipient_id == sender.id),
            (Message.sender_id == sender.id) & (Message.recipient_id == recipient.id),
        )).first()
        if sender.role not in ('Admin', 'Principal', 'Vice Principal') or not has_parent_thread:
            return jsonify({"message": "Only the school office can reply to a parent who contacted the school."}), 403
    elif recipient.role not in STAFF_ROLES:
        return jsonify({"message": "Choose a staff member to message."}), 400

    db.session.add(Message(sender_id=session['user_id'], recipient_id=recipient.id,
                           subject=subject, body=body))
    db.session.commit()
    return jsonify({"message": "Message sent."}), 201


@messaging_bp.route('/messages/broadcast', methods=['POST'])
@api_roles('Principal')
def broadcast_message():
    data = request.get_json(silent=True) or {}
    subject = (data.get('subject') or '').strip()
    body = (data.get('body') or '').strip()
    if not subject or not body:
        return jsonify({"message": "Subject and message are required."}), 400
    recipients = UserAccount.query.filter(UserAccount.role.in_(STAFF_ROLES),
                                           UserAccount.id != session['user_id']).all()
    db.session.add_all([Message(sender_id=session['user_id'], recipient_id=user.id,
        subject=subject[:150], body=body, is_broadcast=True) for user in recipients])
    db.session.commit()
    return jsonify({"message": f"Broadcast notification sent to {len(recipients)} staff member(s)."}), 201


@messaging_bp.route('/messages/inbox', methods=['GET'])
@api_roles(*STAFF_ROLES)
def inbox():
    messages = (Message.query.filter_by(recipient_id=session['user_id'], recipient_deleted_at=None)
                .order_by(Message.sent_at.desc()).all())
    return jsonify([{
        "id": m.id, "from": m.sender.display_name, "sender_id": m.sender_id,
        "from_role": m.sender.role, "subject": m.subject, "body": m.body,
        "sent_at": m.sent_at.strftime('%Y-%m-%d %H:%M'), "is_read": m.is_read,
    } for m in messages])


@messaging_bp.route('/messages/sent', methods=['GET'])
@api_roles(*STAFF_ROLES)
def sent():
    messages = (Message.query.filter_by(sender_id=session['user_id'], sender_deleted_at=None)
                .order_by(Message.sent_at.desc()).all())
    return jsonify([{
        "id": m.id, "to": 'All staff' if m.is_broadcast else m.recipient.display_name, "subject": m.subject, "body": m.body,
        "sent_at": m.sent_at.strftime('%Y-%m-%d %H:%M'),
    } for m in messages])


@messaging_bp.route('/messages/unread-count', methods=['GET'])
@api_roles(*STAFF_ROLES)
def unread_count():
    n = Message.query.filter_by(recipient_id=session['user_id'], recipient_deleted_at=None, is_read=False).count()
    return jsonify({"unread": n})


@messaging_bp.route('/messages/<int:message_id>/read', methods=['POST'])
@api_roles(*STAFF_ROLES)
def mark_read(message_id):
    message = db.session.get(Message, message_id)
    if not message or message.recipient_id != session['user_id'] or message.recipient_deleted_at is not None:
        return jsonify({"message": "Message not found."}), 404
    message.is_read = True
    db.session.commit()
    return jsonify({"message": "Marked as read."}), 200


@messaging_bp.route('/messages/<int:message_id>', methods=['DELETE'])
@api_roles(*STAFF_ROLES)
def delete_message(message_id):
    """Hide a user's own copy; retain the message for recovery by IT."""
    message = db.session.get(Message, message_id)
    user_id = session['user_id']
    if not message or user_id not in (message.sender_id, message.recipient_id):
        return jsonify({"message": "Message not found."}), 404
    now = datetime.now()
    if message.sender_id == user_id:
        message.sender_deleted_at = message.sender_deleted_at or now
    if message.recipient_id == user_id:
        message.recipient_deleted_at = message.recipient_deleted_at or now
    db.session.commit()
    return jsonify({"message": "Message moved to the recycle bin. IT can restore it."}), 200


@messaging_bp.route('/messages/recycle-bin', methods=['GET'])
@api_roles('IT Admin')
def recycle_bin():
    messages = (Message.query.filter(or_(Message.sender_deleted_at.isnot(None),
                                         Message.recipient_deleted_at.isnot(None)))
                .order_by(Message.sent_at.desc()).all())
    return jsonify([{
        "id": m.id, "from": m.sender.display_name, "from_role": m.sender.role,
        "to": m.recipient.display_name, "subject": m.subject, "body": m.body,
        "sent_at": m.sent_at.strftime('%Y-%m-%d %H:%M') if m.sent_at else '',
        "sender_deleted": m.sender_deleted_at is not None,
        "recipient_deleted": m.recipient_deleted_at is not None,
    } for m in messages])


@messaging_bp.route('/messages/<int:message_id>/restore', methods=['POST'])
@api_roles('IT Admin')
def restore_message(message_id):
    message = db.session.get(Message, message_id)
    if not message:
        return jsonify({"message": "Message not found."}), 404
    message.sender_deleted_at = None
    message.recipient_deleted_at = None
    db.session.commit()
    return jsonify({"message": "Message restored to the sender's Sent folder and recipient's Inbox."}), 200
