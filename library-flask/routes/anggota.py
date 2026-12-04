import re
from datetime import date

import pymysql
from flask import Blueprint, flash, redirect, render_template, request, url_for, abort

from db import get_db

bp = Blueprint('anggota', __name__, url_prefix='/anggota')


def ambil_form():
    return {
        'id_anggota': request.form.get('id_anggota', '').strip().upper(),
        'nama': request.form.get('nama', '').strip(),
        'alamat': request.form.get('alamat', '').strip(),
    }


def validasi(data):
    errors = []
    if not re.fullmatch(r'A\d{3}', data['id_anggota']):
        errors.append('ID anggota harus berformat Axxx, contoh A007.')
    if not data['nama']:
        errors.append('Nama wajib diisi.')
    if len(data['nama']) > 50:
        errors.append('Nama maksimal 50 karakter.')
    if len(data['alamat']) > 100:
        errors.append('Alamat maksimal 100 karakter.')
    return errors


@bp.route('/')
def index():
    q = request.args.get('q', '').strip()
    with get_db().cursor() as cur:
        if q:
            cur.execute(
                'SELECT id_anggota, nama, alamat, tgl_daftar FROM anggota '
                'WHERE id_anggota LIKE %s OR nama LIKE %s ORDER BY id_anggota',
                (f'%{q}%', f'%{q}%'),
            )
        else:
            cur.execute('SELECT id_anggota, nama, alamat, tgl_daftar FROM anggota ORDER BY id_anggota')
        daftar = cur.fetchall()
    return render_template('anggota/index.html', daftar=daftar, q=q)


@bp.route('/tambah', methods=['GET', 'POST'])
def tambah():
    data = {'id_anggota': '', 'nama': '', 'alamat': ''}
    errors = []
    if request.method == 'POST':
        data = ambil_form()
        errors = validasi(data)
        if not errors:
            conn = get_db()
            try:
                with conn.cursor() as cur:
                    cur.execute(
                        'INSERT INTO anggota (id_anggota, nama, alamat, tgl_daftar) '
                        'VALUES (%s, %s, %s, %s)',
                        (data['id_anggota'], data['nama'], data['alamat'] or None, date.today()),
                    )
                conn.commit()
                flash('Anggota berhasil ditambahkan.', 'success')
                return redirect(url_for('anggota.index'))
            except pymysql.err.IntegrityError as e:
                conn.rollback()
                if e.args and e.args[0] == 1062:
                    errors.append('ID anggota sudah digunakan.')
                else:
                    raise
    return render_template('anggota/form.html', data=data, errors=errors, mode='tambah')


@bp.route('/<id_anggota>/edit', methods=['GET', 'POST'])
def edit(id_anggota):
    conn = get_db()
    with conn.cursor() as cur:
        cur.execute('SELECT id_anggota, nama, alamat, tgl_daftar FROM anggota WHERE id_anggota = %s',
                    (id_anggota,))
        anggota = cur.fetchone()
    if anggota is None:
        abort(404)

    data = {'id_anggota': anggota['id_anggota'], 'nama': anggota['nama'],
            'alamat': anggota['alamat'] or ''}
    errors = []
    if request.method == 'POST':
        data = ambil_form()
        data['id_anggota'] = id_anggota
        errors = validasi(data)
        if not errors:
            try:
                with conn.cursor() as cur:
                    cur.execute('UPDATE anggota SET nama = %s, alamat = %s WHERE id_anggota = %s',
                                (data['nama'], data['alamat'] or None, id_anggota))
                conn.commit()
                flash('Data anggota berhasil diperbarui.', 'success')
                return redirect(url_for('anggota.index'))
            except Exception:
                conn.rollback()
                raise
    return render_template('anggota/form.html', data=data, errors=errors, mode='edit')


@bp.route('/<id_anggota>/hapus', methods=['POST'])
def hapus(id_anggota):
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute('DELETE FROM anggota WHERE id_anggota = %s', (id_anggota,))
        conn.commit()
        flash('Anggota berhasil dihapus.', 'success')
    except pymysql.err.IntegrityError as e:
        conn.rollback()
        if e.args and e.args[0] == 1451:
            flash('Anggota tidak dapat dihapus karena memiliki riwayat peminjaman.', 'danger')
        else:
            raise
    return redirect(url_for('anggota.index'))
