"""Check that the app can reach its database (works for PostgreSQL, SQL Server or SQLite).

Usage:   python test_db.py
Reads DATABASE_URL (or the DB_* settings) exactly like the app does.
"""
from sqlalchemy import create_engine, text

from config import Config

uri = Config.SQLALCHEMY_DATABASE_URI
safe = uri.split('@')[-1] if '@' in uri else uri   # never print the password
print(f"Testing connection to {safe} ...")
try:
    with create_engine(uri).connect() as conn:
        print("SUCCESS:", conn.execute(text("SELECT 1")).scalar() == 1)
except Exception as e:
    print(f"Connection failed: {e}")
