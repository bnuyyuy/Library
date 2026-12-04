import math
import re
from datetime import date

import pymysql
from flask import Blueprint, flash, redirect, render_template, request, url_for, abort

from db import get_db

bp = Blueprint('buku', __name__, url_prefix='/buku')
PER_PAGE = 5


def ambil_form():
    f = request.form
    return {
        'id_buku': f.get('id_buku', '').strip().upper(),
        'judul': f.get('judul', '').strip(),
        'pengarang': f.get('pengarang', '').strip(),
        'penerbit': f.get('penerbit', '').strip(),
        'tahun_terbit': f.get('tahun_terbit', '').strip(),
        'stok': f.get('stok', '0').strip(),
    }


def validasi(b, cek_id=True):
    err = []
    if cek_id and not re.fullmatch(r'B\d{3}', b['id_buku']):
        err.append('ID buku harus berformat Bxxx, contoh B008.')
    if not b['judul']:
        err.append('Judul wajib diisi.')
    if len(b['judul']) > 100:
        err.append('Judul maksimal 100 karakter.')
    if not b['pengarang']:
        err.append('Pengarang wajib diisi.')
    if len(b['pengarang']) > 50:
        err.append('Pengarang maksimal 50 karakter.')
    if len(b['penerbit']) > 50:
        err.append('Penerbit maksimal 50 karakter.')
    if b['tahun_terbit']:
        if not b['tahun_terbit'].isdigit():
            err.append('Tahun terbit harus berupa angka.')
        elif int(b['tahun_terbit']) > date.today().year:
            err.append('Tahun terbit tidak boleh melebihi tahun berjalan.')
    if not b['stok'].isdigit():
        err.append('Stok harus bilangan bulat >= 0.')
    return err


def nilai(b):
    return (
        b['judul'],
        b['pengarang'],
        b['penerbit'] or None,
        int(b['tahun_terbit']) if b['tahun_terbit'] else None,
        int(b['stok']),
        b['id_buku'],
    )


@bp.route('/')
def index():
    q = request.args.get('q', '').strip()
    page = max(request.args.get('page', 1, type=int), 1)
    conn = get_db()

    with conn.cursor() as cur:
        if q:
            like_q = f'%{q}%'
            cur.execute(
                'SELECT COUNT(*) AS total FROM buku WHERE judul LIKE %s OR pengarang LIKE %s',
                (like_q, like_q),
            )
        else:
            cur.execute('SELECT COUNT(*) AS total FROM buku')
        total = cur.fetchone()['total']

        total_pages = max(1, math.ceil(total / PER_PAGE))
        page = min(page, total_pages)
        offset = (page - 1) * PER_PAGE

        if q:
            cur.execute(
                'SELECT * FROM buku WHERE judul LIKE %s OR pengarang LIKE %s '
                'ORDER BY id_buku LIMIT %s OFFSET %s',
                (like_q, like_q, PER_PAGE, offset),
            )
        else:
            cur.execute(
                'SELECT * FROM buku ORDER BY id_buku LIMIT %s OFFSET %s',
                (PER_PAGE, offset),
            )
        daftar = cur.fetchall()

    return render_template(
        'buku/index.html', daftar=daftar, q=q, page=page,
        total_pages=total_pages, total=total,
    )


@bp.route('/tambah', methods=['GET', 'POST'])
def tambah():
    buku = {'id_buku': '', 'judul': '', 'pengarang': '',
            'penerbit': '', 'tahun_terbit': '', 'stok': '0'}
    errors = []

    if request.method == 'POST':
        buku = ambil_form()
        errors = validasi(buku)
        if not errors:
            conn = get_db()
            try:
                with conn.cursor() as cur:
                    cur.execute(
                        'INSERT INTO buku (id_buku, judul, pengarang, penerbit, tahun_terbit, stok) '
                        'VALUES (%s, %s, %s, %s, %s, %s)',
                        (buku['id_buku'], buku['judul'], buku['pengarang'], buku['penerbit'] or None,
                         int(buku['tahun_terbit']) if buku['tahun_terbit'] else None, int(buku['stok'])),
                    )
                conn.commit()
                flash('Buku berhasil ditambahkan.', 'success')
                return redirect(url_for('buku.index'))
            except pymysql.err.IntegrityError as e:
                conn.rollback()
                if e.args and e.args[0] == 1062:
                    errors.append('ID buku sudah digunakan.')
                else:
                    raise

    return render_template('buku/form.html', buku=buku, errors=errors, mode='tambah', today_year=date.today().year)


@bp.route('/<id_buku>/edit', methods=['GET', 'POST'])
def edit(id_buku):
    conn = get_db()
    with conn.cursor() as cur:
        cur.execute('SELECT * FROM buku WHERE id_buku = %s', (id_buku,))
        buku_lama = cur.fetchone()
    if buku_lama is None:
        abort(404)

    buku = dict(buku_lama)
    errors = []
    if request.method == 'POST':
        buku = ambil_form()
        buku['id_buku'] = id_buku  # ID tidak dapat diubah.
        errors = validasi(buku, cek_id=False)
        if not errors:
            try:
                with conn.cursor() as cur:
                    cur.execute(
                        'UPDATE buku SET judul = %s, pengarang = %s, penerbit = %s, '
                        'tahun_terbit = %s, stok = %s WHERE id_buku = %s',
                        (buku['judul'], buku['pengarang'], buku['penerbit'] or None,
                         int(buku['tahun_terbit']) if buku['tahun_terbit'] else None,
                         int(buku['stok']), id_buku),
                    )
                conn.commit()
                flash('Data buku berhasil diperbarui.', 'success')
                return redirect(url_for('buku.index'))
            except Exception:
                conn.rollback()
                raise

    return render_template('buku/form.html', buku=buku, errors=errors, mode='edit', today_year=date.today().year)


@bp.route('/<id_buku>/hapus', methods=['POST'])
def hapus(id_buku):
    conn = get_db()
    try:
        with conn.cursor() as cur:
            jumlah = cur.execute('DELETE FROM buku WHERE id_buku = %s', (id_buku,))
        conn.commit()
        if jumlah:
            flash(f'Buku {id_buku} berhasil dihapus.', 'success')
        else:
            flash('Buku tidak ditemukan.', 'warning')
    except pymysql.err.IntegrityError as e:
        conn.rollback()
        if e.args and e.args[0] == 1451:
            flash('Buku tidak dapat dihapus karena memiliki riwayat peminjaman.', 'danger')
        else:
            raise
    return redirect(url_for('buku.index'))
