from flask import Blueprint, request, jsonify, session
from sqlalchemy import or_

from models import Student, UserAccount, STAFF_ROLES
from routes.helpers import api_roles, teacher_class_ids, photo_url

search_bp = Blueprint('search', __name__, url_prefix='/api')


@search_bp.route('/search', methods=['GET'])
@api_roles('Admin', 'Management', 'HR', 'Teacher', 'Principal', 'Vice Principal', 'IT Admin')
def search():
    """Overview search: find students and staff by name, e-mail, class, etc.
    Teachers only get students from their own classes; HR only gets staff."""
    q = (request.args.get('q') or '').strip()
    if len(q) < 2:
        return jsonify({"students": [], "staff": []})
    like = f'%{q}%'
    role = session['role']

    students, staff = [], []

    if role in ('Admin', 'Management', 'Teacher', 'Principal', 'Vice Principal', 'IT Admin'):
        sq = Student.query.filter(or_(Student.full_name.ilike(like),
                                      Student.parent_link.ilike(like),
                                      Student.address.ilike(like)))
        if role == 'Teacher':
            sq = sq.filter(Student.class_id.in_(list(teacher_class_ids(session["user_id"])) or [0]))
        for s in sq.order_by(Student.full_name).limit(10).all():
            students.append({
                "id": s.id, "full_name": s.full_name, "photo_url": photo_url(s),
                "class_name": s.class_room.class_name if s.class_room else 'No class yet',
                "parent_link": s.parent_link,
            })

    if role in ('Admin', 'Management', 'HR', 'Principal', 'Vice Principal', 'IT Admin'):
        uq = UserAccount.query.filter(
            UserAccount.role.in_(STAFF_ROLES),
            or_(UserAccount.full_name.ilike(like), UserAccount.username.ilike(like),
                UserAccount.email.ilike(like), UserAccount.position.ilike(like),
                UserAccount.role.ilike(like)))
        for u in uq.order_by(UserAccount.full_name).limit(10).all():
            staff.append({"id": u.id, "full_name": u.display_name, "role": u.role,
                          "position": u.position or '', "email": u.email})

    return jsonify({"students": students, "staff": staff})
