"""Copy all school data from one database to another (e.g. SQL Server -> PostgreSQL).

Usage (run from the project folder, on the PC that can reach the OLD database):

    python migrate_data.py --source "<old database URL>" --target "<new database URL>"

Examples of URLs
    old SQL Server (Windows login):
        mssql+pyodbc://@DESKTOP-Q0J5U81\\SQLEXPRESS/school_system_db?driver=ODBC+Driver+18+for+SQL+Server&trusted_connection=yes&TrustServerCertificate=yes
    old SQLite file:
        sqlite:///instance/school.db
    new PostgreSQL (Neon / Supabase / Render ...):
        postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require

How it works
    1. Creates any missing tables in the target (using the definitions in models.py).
    2. Copies every table in an order that respects foreign keys, keeping the same ids.
    3. Fixes PostgreSQL's id counters so new records do not clash with copied ones.
    4. Prints row counts for the old and new database so you can compare them.

It refuses to run if the target already contains data, so you cannot accidentally
copy twice. The old database is only read, never changed.
"""
import argparse
import sys

from sqlalchemy import create_engine, inspect, select, text

BATCH = 500


def normalise(url):
    """Accept the legacy postgres:// scheme that some hosts hand out."""
    if url.startswith(('postgres://', 'postgresql://')):
        url = url.replace('postgres://', 'postgresql+psycopg://', 1)
        url = url.replace('postgresql://', 'postgresql+psycopg://', 1)
    return url


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--source', required=True, help='URL of the OLD database')
    parser.add_argument('--target', required=True, help='URL of the NEW (empty) database')
    args = parser.parse_args()

    # Importing the models registers every table on db.metadata. Importing app is
    # avoided on purpose so that the app's start-up code does not touch either database.
    import models  # noqa: F401
    from extensions import db

    source = create_engine(normalise(args.source))
    target = create_engine(normalise(args.target))
    tables = db.metadata.sorted_tables          # parents before children

    db.metadata.create_all(target)

    target_inspector = inspect(target)
    with target.connect() as conn:
        for table in tables:
            if target_inspector.has_table(table.name) and conn.execute(select(table).limit(1)).first():
                sys.exit(f"Target table '{table.name}' already has rows. Use a fresh, empty database.")

    source_inspector = inspect(source)
    copied = {}
    with source.connect() as src, target.begin() as dst:
        for table in tables:
            if not source_inspector.has_table(table.name):
                print(f'  skip   {table.name:28} (not in the old database)')
                continue
            # Only copy columns that exist on both sides (older databases may lack newer columns).
            old_cols = {c['name'] for c in source_inspector.get_columns(table.name)}
            cols = [c for c in table.columns if c.name in old_cols]
            total = 0
            result = src.execute(select(*cols))
            while True:
                rows = result.fetchmany(BATCH)
                if not rows:
                    break
                dst.execute(table.insert(), [dict(zip([c.name for c in cols], row)) for row in rows])
                total += len(rows)
            copied[table.name] = total
            print(f'  copied {table.name:28} {total:>6} rows')

        if target.dialect.name == 'postgresql':
            for table in tables:
                pk = list(table.primary_key.columns)
                if len(pk) == 1 and pk[0].type.python_type is int:
                    col = pk[0].name
                    dst.execute(text(
                        f'SELECT setval(pg_get_serial_sequence(\'"{table.name}"\', \'{col}\'), '
                        f'COALESCE((SELECT MAX("{col}") FROM "{table.name}"), 1), '
                        f'(SELECT MAX("{col}") FROM "{table.name}") IS NOT NULL)'))

    print('\nVerification (old vs new row counts):')
    ok = True
    with source.connect() as src, target.connect() as dst:
        for table in tables:
            if not source_inspector.has_table(table.name):
                continue
            old = src.execute(text(f'SELECT COUNT(*) FROM "{table.name}"' if source.dialect.name != 'mssql'
                                   else f'SELECT COUNT(*) FROM [{table.name}]')).scalar()
            new = dst.execute(text(f'SELECT COUNT(*) FROM "{table.name}"')).scalar()
            flag = 'OK ' if old == new else 'MISMATCH'
            ok &= old == new
            print(f'  {flag} {table.name:28} old={old:<6} new={new}')
    print('\nDone: all counts match.' if ok else '\nSome counts differ - do not go live until this is fixed.')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
