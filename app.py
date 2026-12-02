import os

from flask import Flask, jsonify
from sqlalchemy import inspect, text

from config import Config
from extensions import db


def ensure_columns():
    """db.create_all() creates missing TABLES but never adds new COLUMNS to a
    table that already exists. This adds them, so upgrading from the earlier
    version of the project keeps your existing data. All new columns are
    nullable, so this is safe on tables that already contain rows."""
    engine = db.engine
    inspector = inspect(engine)
    preparer = engine.dialect.identifier_preparer
    add_kw = 'ADD' if engine.dialect.name == 'mssql' else 'ADD COLUMN'

    for table in db.metadata.sorted_tables:
        if not inspector.has_table(table.name):
            continue
        existing = {c['name'] for c in inspector.get_columns(table.name)}
        for col in table.columns:
            if col.name in existing:
                continue
            ddl = (f'ALTER TABLE {preparer.quote(table.name)} {add_kw} '
                   f'{preparer.quote(col.name)} {col.type.compile(dialect=engine.dialect)} NULL')
            with engine.begin() as conn:
                conn.execute(text(ddl))
            print(f'[upgrade] added column {table.name}.{col.name}')

    # Refresh reflected table columns after automatic ALTER TABLE operations.
    inspector = inspect(engine)

    # Backfill fields introduced for the new workflows so older records remain visible.
    if inspector.has_table('attendance') and 'session' in {c['name'] for c in inspector.get_columns('attendance')}:
        with engine.begin() as conn:
            conn.execute(text("UPDATE attendance SET session = 'morning' WHERE session IS NULL"))
    if inspector.has_table('subject') and 'is_core' in {c['name'] for c in inspector.get_columns('subject')}:
        with engine.begin() as conn:
            conn.execute(text('UPDATE subject SET is_core = :false_value WHERE is_core IS NULL'),
                         {'false_value': False})
    if inspector.has_table('subject') and 'school_section' in {c['name'] for c in inspector.get_columns('subject')}:
        with engine.begin() as conn:
            if all(inspector.has_table(t) for t in ('subject_teacher_assignment', 'class_room', 'grade')):
                conn.execute(text("""
                    UPDATE subject SET school_section = CASE
                      WHEN EXISTS (
                        SELECT 1 FROM subject_teacher_assignment sta
                        JOIN class_room c ON c.id = sta.class_id
                        JOIN grade g ON g.id = c.grade_id
                        WHERE sta.subject_id = subject.id AND g.grade_level BETWEEN 10 AND 12
                      ) AND NOT EXISTS (
                        SELECT 1 FROM subject_teacher_assignment sta
                        JOIN class_room c ON c.id = sta.class_id
                        JOIN grade g ON g.id = c.grade_id
                        WHERE sta.subject_id = subject.id AND g.grade_level BETWEEN 7 AND 9
                      ) THEN 'Senior' ELSE 'Junior' END
                    WHERE school_section IS NULL OR school_section = ''
                """))
            else:
                conn.execute(text("UPDATE subject SET school_section = 'Junior' WHERE school_section IS NULL OR school_section = ''"))


def ensure_requested_classes():
    """Create the requested Grade 7–10 structure without duplicating existing classes."""
    from models import Grade, ClassRoom

    requested = {
        7: ('Sofanyama', 'Bintang', 'Sandugu', 'Miniminiyang'),
        8: ('Sofanyama', 'Bintang', 'Sandugu'),
        9: ('Sofanyama', 'Bintang'),
        10: ('Science',),
        11: (),
        12: (),
    }
    for level, class_names in requested.items():
        grade = Grade.query.filter_by(grade_level=level).first()
        if grade is None:
            grade = Grade(grade_level=level, grade_name=f'Grade {level}')
            db.session.add(grade)
            db.session.flush()
        existing = {name.casefold() for name, in ClassRoom.query.filter_by(grade_id=grade.id).with_entities(ClassRoom.class_name).all()}
        for class_name in class_names:
            if class_name.casefold() not in existing:
                db.session.add(ClassRoom(class_name=class_name, grade_id=grade.id))
    db.session.commit()


def create_app():
    instance_path = os.environ.get('BKS_DATA_DIR')
    if instance_path:
        os.makedirs(instance_path, exist_ok=True)
    static_folder = os.environ.get('BKS_STATIC_DIR') or 'static'
    app = Flask(__name__, instance_path=instance_path, static_folder=static_folder)
    app.config.from_object(Config)
    if app.config['APP_ENV'] == 'production' and (
            not app.config['SECRET_KEY'] or app.config['SECRET_KEY'] == 'dev-secret-key-change-in-production'):
        raise RuntimeError('Set a unique SECRET_KEY before starting in production.')

    db.init_app(app)

    @app.get('/health')
    def health_check():
        """Container readiness endpoint; only report ready after the DB responds."""
        db.session.execute(text('SELECT 1'))
        return jsonify({'status': 'ok'})

    from routes.auth import auth_bp
    from routes.api import api_bp
    from routes.pages import pages_bp
    from routes.academics import academics_bp
    from routes.messaging import messaging_bp
    from routes.staff_attendance import staff_attendance_bp
    from routes.students import students_bp
    from routes.staff import staff_bp
    from routes.payroll import payroll_bp
    from routes.search import search_bp
    from routes.parent import parent_bp
    from routes.kundas import kundas_bp

    for bp in (auth_bp, api_bp, pages_bp, academics_bp, messaging_bp, staff_attendance_bp,
               students_bp, staff_bp, payroll_bp, search_bp, parent_bp, kundas_bp):
        app.register_blueprint(bp)

    @app.errorhandler(413)
    def too_large(_err):
        return jsonify({"message": "That file is too large (maximum 3 MB)."}), 413

    with app.app_context():
        import models  # noqa: F401  (make sure every table is registered)
        db.create_all()
        ensure_columns()
        from models import Student, KUNDAS, GradeBand, AcademicResult, DEFAULT_GRADE_BANDS
        existing_bands = GradeBand.query.all()
        if {band.letter for band in existing_bands} != {letter for letter, _score in DEFAULT_GRADE_BANDS}:
            # Upgrade the earlier six-band scale to the requested nine-band scale.
            GradeBand.query.delete()
            db.session.add_all([GradeBand(letter=letter, min_score=score)
                                for letter, score in DEFAULT_GRADE_BANDS])
            db.session.flush()
            from routes.services import grade_letter
            for result in AcademicResult.query.all():
                result.grade_letter = grade_letter(result.score)
            db.session.commit()
        import random
        unassigned = Student.query.filter((Student.kunda.is_(None)) | (Student.kunda == '')).order_by(Student.id).all()
        random.SystemRandom().shuffle(unassigned)
        for index, student in enumerate(unassigned):
            student.kunda = KUNDAS[index % len(KUNDAS)]
        for student in Student.query.filter(Student.student_code.is_(None)).order_by(Student.id).all():
            year = (student.created_at.year if student.created_at else 2026) % 100
            student.student_code = f'BKS{year:02d}{student.id:03d}'
        for student in Student.query.filter(Student.registration_year.is_(None)).all():
            code = student.student_code or ''
            if code.startswith('BKS') and len(code) >= 5 and code[3:5].isdigit():
                student.registration_year = 2000 + int(code[3:5])
            else:
                student.registration_year = student.created_at.year if student.created_at else 2026
        db.session.commit()
        ensure_requested_classes()

    return app


app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', '5000')),
            debug=os.environ.get('FLASK_DEBUG', '').lower() in ('1', 'true', 'yes'))
