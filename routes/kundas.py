from flask import Blueprint, jsonify, request, session

from extensions import db
from models import KUNDAS, Student, UserAccount, TeacherKunda
from routes.helpers import api_roles

kundas_bp = Blueprint('kundas', __name__, url_prefix='/api/kundas')


@kundas_bp.route('', methods=['GET'])
@api_roles('Admin', 'Teacher')
def list_kundas():
    assigned = {row.kunda for row in TeacherKunda.query.filter_by(teacher_id=session['user_id']).all()}
    visible = KUNDAS if session['role'] == 'Admin' else tuple(k for k in KUNDAS if k in assigned)
    return jsonify({
        'assigned_kundas': list(assigned),
        'kundas': [{'name': k, 'students': [
            {'id': s.id, 'student_code': s.student_code, 'full_name': s.full_name,
             'gender': s.gender, 'class_name': s.class_room.class_name if s.class_room else None,
             'status': s.status}
            for s in Student.query.filter_by(kunda=k).order_by(Student.full_name).all()
        ]} for k in visible]
    })


@kundas_bp.route('/teachers', methods=['GET'])
@api_roles('Admin')
def list_teacher_kundas():
    teachers = UserAccount.query.filter_by(role='Teacher').order_by(UserAccount.full_name, UserAccount.username).all()
    return jsonify([{'id': t.id, 'name': t.display_name,
                     'kundas': sorted(row.kunda for row in t.kundas)} for t in teachers])


@kundas_bp.route('/teachers/<int:teacher_id>', methods=['PUT'])
@api_roles('Admin')
def set_teacher_kundas(teacher_id):
    teacher = db.session.get(UserAccount, teacher_id)
    if not teacher or teacher.role != 'Teacher':
        return jsonify({'message': 'Choose an account with the Teacher role.'}), 404
    data = request.get_json(silent=True) or {}
    kundas = data.get('kundas')
    if not isinstance(kundas, list) or not kundas or any(not isinstance(k, str) or k not in KUNDAS for k in kundas):
        return jsonify({'message': 'Select one or more of the four valid Kundas.'}), 400
    for row in list(teacher.kundas):
        db.session.delete(row)
    for kunda in dict.fromkeys(kundas):
        db.session.add(TeacherKunda(teacher_id=teacher.id, kunda=kunda))
    db.session.commit()
    return jsonify({'message': f'Kunda assignments updated for {teacher.display_name}.'})
