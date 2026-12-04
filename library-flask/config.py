import os


class Config:
    # Untuk praktikum lokal. Ganti SECRET_KEY sebelum aplikasi dipublikasikan.
    SECRET_KEY = os.environ.get('SECRET_KEY', 'kunci-rahasia-lokal-ganti-sebelum-deploy')

    DB_HOST = os.environ.get('DB_HOST', 'localhost')
    DB_USER = os.environ.get('DB_USER', 'root')
    DB_PASSWORD = os.environ.get('DB_PASSWORD', '')
    DB_NAME = os.environ.get('DB_NAME', 'db_perpustakaan')
