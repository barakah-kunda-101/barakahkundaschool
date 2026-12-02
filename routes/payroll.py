import re

from flask import Blueprint, request, jsonify, session

from extensions import db
from models import Payslip, UserAccount, STAFF_ROLES
from routes.helpers import api_roles, to_amount, body_ints, get_or_none

payroll_bp = Blueprint('payroll', __name__, url_prefix='/api')


def payslip_dict(p):
    return {
        "id": p.id,
        "staff_id": p.staff_id,
        "staff_name": p.staff.display_name,
        "role": p.staff.role,
        "month": p.month,
        "basic_salary": p.basic_salary,
        "allowances": p.allowances,
        "deductions": p.deductions,
        "net_pay": p.net_pay,
        "notes": p.notes or '',
        "created_at": p.created_at.strftime('%Y-%m-%d') if p.created_at else '',
    }


@payroll_bp.route('/payslips', methods=['POST'])
@api_roles('HR')
def create_payslip():
    data = body_ints(request.json, 'staff_id')
    staff = get_or_none(UserAccount, data.get('staff_id'))
    if not staff or staff.role not in STAFF_ROLES:
        return jsonify({"message": "Choose a staff member."}), 400

    month = (data.get('month') or '').strip()
    if not re.fullmatch(r'\d{4}-(0[1-9]|1[0-2])', month):
        return jsonify({"message": "Choose a valid month."}), 400

    try:
        basic = to_amount(data.get('basic_salary') if data.get('basic_salary') not in (None, '') else staff.base_salary,
                          'Basic salary')
        allowances = to_amount(data.get('allowances'), 'Allowances')
        deductions = to_amount(data.get('deductions'), 'Deductions')
    except ValueError as err:
        return jsonify({"message": str(err)}), 400

    if basic <= 0:
        return jsonify({"message": "Enter a basic salary (this staff member has none on file)."}), 400
    net = round(basic + allowances - deductions, 2)
    if net < 0:
        return jsonify({"message": "Deductions cannot be more than salary plus allowances."}), 400

    if Payslip.query.filter_by(staff_id=staff.id, month=month).first():
        return jsonify({"message": f"A payslip for {staff.display_name} in {month} already exists."}), 409

    slip = Payslip(staff_id=staff.id, month=month, basic_salary=basic, allowances=allowances,
                   deductions=deductions, net_pay=net,
                   notes=(data.get('notes') or '').strip()[:300] or None,
                   created_by=session['user_id'])
    db.session.add(slip)
    db.session.commit()
    return jsonify({"message": f"Payslip created for {staff.display_name} ({month}). Net pay: {net:,.2f}", "id": slip.id}), 201


@payroll_bp.route('/payslips', methods=['GET'])
@api_roles('HR')
def list_payslips():
    query = Payslip.query
    if request.args.get('staff_id', type=int):
        query = query.filter_by(staff_id=request.args.get('staff_id', type=int))
    if request.args.get('month'):
        query = query.filter_by(month=request.args['month'])
    slips = query.order_by(Payslip.month.desc(), Payslip.id.desc()).limit(300).all()
    return jsonify([payslip_dict(p) for p in slips])


@payroll_bp.route('/payslips/<int:slip_id>', methods=['DELETE'])
@api_roles('HR')
def delete_payslip(slip_id):
    slip = db.session.get(Payslip, slip_id)
    if not slip:
        return jsonify({"message": "Payslip not found."}), 404
    db.session.delete(slip)
    db.session.commit()
    return jsonify({"message": "Payslip deleted."})


@payroll_bp.route('/my-payslips', methods=['GET'])
@api_roles(*(role for role in STAFF_ROLES if role != 'Management'))
def my_payslips():
    slips = (Payslip.query.filter_by(staff_id=session['user_id'])
             .order_by(Payslip.month.desc()).all())
    return jsonify([payslip_dict(p) for p in slips])
