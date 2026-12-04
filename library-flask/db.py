import pymysql
from flask import current_app, g


def get_db():
    """Mengembalikan koneksi database untuk request saat ini."""
    if 'db' not in g:
        cfg = current_app.config
        g.db = pymysql.connect(
            host=cfg['DB_HOST'],
            user=cfg['DB_USER'],
            password=cfg['DB_PASSWORD'],
            database=cfg['DB_NAME'],
            charset='utf8mb4',
            cursorclass=pymysql.cursors.DictCursor,
            autocommit=False,
        )
    return g.db


def close_db(error=None):
    db = g.pop('db', None)
    if db is not None:
        # Pastikan transaksi yang belum di-commit tidak tertinggal.
        try:
            db.rollback()
        finally:
            db.close()


def init_app(app):
    app.teardown_appcontext(close_db)
