from functools import wraps

from flask import Blueprint, render_template, session, redirect, url_for, abort, request

from extensions import db
from models import Payslip, UserAccount, STAFF_ROLES

pages_bp = Blueprint('pages', __name__)


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('pages.login_page'))
        if session.get('must_change_password') and request.endpoint != 'pages.change_password_page':
            return redirect(url_for('pages.change_password_page'))
        return view(*args, **kwargs)
    return wrapped


def role_required(*allowed_roles):
    """Restrict a page to specific roles. The matching /api/ endpoints are
    protected separately, so hiding a link is never the only defence."""
    def decorator(view):
        @wraps(view)
        def wrapped(*args, **kwargs):
            if 'user_id' not in session:
                return redirect(url_for('pages.login_page'))
            if session.get('must_change_password') and request.endpoint != 'pages.change_password_page':
                return redirect(url_for('pages.change_password_page'))
            if session.get('role') not in allowed_roles:
                return redirect(url_for('pages.overview'))
            return view(*args, **kwargs)
        return wrapped
    return decorator


@pages_bp.route('/login')
def login_page():
    if 'user_id' in session:
        if session.get('must_change_password'):
            return redirect(url_for('pages.change_password_page'))
        return redirect(url_for('pages.overview'))
    return render_template('login.html', first_run=UserAccount.query.filter(UserAccount.role.in_(STAFF_ROLES)).count() == 0)


@pages_bp.route('/change-password')
@login_required
def change_password_page():
    return render_template('change_password.html', must_change=bool(session.get('must_change_password')))


@pages_bp.route('/')
@login_required
def overview():
    if session.get('role') == 'Parent':
        return redirect(url_for('pages.parent'))
    return render_template('overview.html', active_page='overview')


@pages_bp.route('/admin')
@role_required('Admin')
def admin():
    return render_template('admin.html', active_page='admin')


@pages_bp.route('/academics')
@role_required('Admin', 'Management', 'Teacher', 'HR', 'Principal', 'Vice Principal', 'IT Admin')
def academics():
    # Use a dedicated template so this page cannot accidentally render the
    # student-registration screen from the Admin Portal.
    return render_template('classes_timetable.html', active_page='academics')


@pages_bp.route('/marks')
@role_required('Admin', 'Vice Principal', 'Principal', 'Management', 'IT Admin', 'Teacher')
def marks_records():
    """Assessment marks and Exam marks, kept apart and organised by term."""
    return render_template('marks.html', active_page='marks_' + ('exam' if request.args.get('type') == 'exam' else 'assessment'))


@pages_bp.route('/vice-principal/reports')
@role_required('Vice Principal')
def vice_principal_reports():
    return render_template('vp_reports.html', active_page='vp_reports')


@pages_bp.route('/vice-principal/grading')
@role_required('Vice Principal')
def vice_principal_grading():
    return render_template('grading_system.html', active_page='grading_system')


@pages_bp.route('/teacher-allocations')
@role_required('Principal', 'Vice Principal')
def teacher_allocations():
    return render_template('teacher_allocations.html', active_page='teacher_allocations')


@pages_bp.route('/management')
@role_required('Admin', 'Management', 'Principal', 'IT Admin')
def management():
    return render_template('management.html', active_page='management')


@pages_bp.route('/teacher')
@role_required('Teacher', 'Admin')
def teacher():
    return render_template('teacher.html', active_page='teacher')


@pages_bp.route('/kundas')
@role_required('Admin', 'Teacher')
def kundas_page():
    return render_template('kundas.html', active_page='kundas')


@pages_bp.route('/hr')
@role_required('HR')
def hr():
    return render_template('hr.html', active_page='hr')


@pages_bp.route('/parent')
@role_required('Parent')
def parent():
    return render_template('parent.html', active_page='parent')


@pages_bp.route('/messages')
@role_required(*STAFF_ROLES)
def messages_page():
    return render_template('messages.html', active_page='messages')


@pages_bp.route('/my-payslips')
@role_required(*(role for role in STAFF_ROLES if role != 'Management'))
def my_payslips_page():
    return render_template('my_payslips.html', active_page='my_payslips')


@pages_bp.route('/payslip/<int:slip_id>')
@role_required(*(role for role in STAFF_ROLES if role != 'Management'))
def payslip_print(slip_id):
    """Printable payslip: HR sees any; other staff only their own."""
    slip = db.session.get(Payslip, slip_id)
    if not slip:
        abort(404)
    if session.get('role') != 'HR' and slip.staff_id != session['user_id']:
        abort(403)
    return render_template('payslip.html', slip=slip)


@pages_bp.route('/favicon.ico')
def favicon():
    return '', 204
    
def academics():
    return render_template('academics.html', active_page='academics')
