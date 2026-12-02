import os

_basedir = os.path.abspath(os.path.dirname(__file__))
_data_dir = os.environ.get('BKS_DATA_DIR')


class Config:
    """
    Central configuration. Every value can be overridden with an
    environment variable so the same code runs unchanged on another machine.
    """

    APP_ENV = os.environ.get('APP_ENV', 'development').lower()
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'
    SESSION_COOKIE_SECURE = APP_ENV == 'production'

    # --- SQL Server connection (your original setup) ---
    DB_SERVER = os.environ.get('DB_SERVER', r'DESKTOP-Q0J5U81\SQLEXPRESS')
    DB_NAME = os.environ.get('DB_NAME', 'school_system_db')
    DB_DRIVER = os.environ.get('DB_DRIVER', 'ODBC Driver 18 for SQL Server')
    DB_USER = os.environ.get('DB_USER', '')
    DB_PASSWORD = os.environ.get('DB_PASSWORD', '')

    _driver_param = DB_DRIVER.replace(' ', '+')

    if DB_USER:
        _sqlserver_uri = (
            f'mssql+pyodbc://{DB_USER}:{DB_PASSWORD}@{DB_SERVER}/{DB_NAME}'
            f'?driver={_driver_param}&TrustServerCertificate=yes'
        )
    else:
        _sqlserver_uri = (
            f'mssql+pyodbc://@{DB_SERVER}/{DB_NAME}'
            f'?driver={_driver_param}&trusted_connection=yes&TrustServerCertificate=yes'
        )

    # Set DATABASE_URL (e.g. sqlite:///school.db) to run without SQL Server.
    _database_uri = os.environ.get('DATABASE_URL')
    if _database_uri and _database_uri.startswith(('postgres://', 'postgresql://')):
        # Use the psycopg 3 driver with hosting services that provide the legacy URL scheme.
        _database_uri = _database_uri.replace('postgres://', 'postgresql+psycopg://', 1)
        _database_uri = _database_uri.replace('postgresql://', 'postgresql+psycopg://', 1)
    # SQL Server is only a fallback for the original Windows PC. A hosted (production)
    # deployment must always be given DATABASE_URL, otherwise it would silently try to
    # reach a SQL Server that does not exist on the internet.
    if APP_ENV == 'production' and not _database_uri:
        raise RuntimeError(
            'DATABASE_URL is not set. In production the app needs a hosted database, e.g. '
            'postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require'
        )
    SQLALCHEMY_DATABASE_URI = _database_uri or _sqlserver_uri
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {'pool_pre_ping': True}

    # --- Student passport photos ---
    _static_upload_root = os.environ.get('BKS_STATIC_DIR') or os.path.join(_basedir, 'static')
    UPLOAD_FOLDER = os.path.join(_static_upload_root, 'uploads', 'students')
    EVENT_UPLOAD_FOLDER = os.path.join(_static_upload_root, 'uploads', 'events')
    MAX_CONTENT_LENGTH = 3 * 1024 * 1024          # 3 MB per request
    ALLOWED_PHOTO_EXTENSIONS = {'jpg', 'jpeg', 'png', 'webp'}

    # --- Staff GPS attendance ---
    # Put your school's coordinates here (or in env vars) to make clock-in
    # only work when the staff member is physically at school.
    # Barakah Kunda School coordinates (north is positive, west is negative).
    SCHOOL_LAT = float(os.environ.get('SCHOOL_LAT', '13.276625'))
    SCHOOL_LNG = float(os.environ.get('SCHOOL_LNG', '-16.651875'))
    SCHOOL_RADIUS_M = float(os.environ.get('SCHOOL_RADIUS_M', '200'))
