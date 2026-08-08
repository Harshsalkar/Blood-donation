#!/usr/bin/env python3
"""
==============================================================================
LIFEPULSE FLASK REST API BACKEND SERVER
==============================================================================
Production-grade Flask REST API backend connected to SQLite3 database.
Run: `python app.py` (Default Port: 5000)
"""

import os
import json
import sqlite3
from datetime import datetime
from flask import Flask, jsonify, request, send_from_directory, render_template_string

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, 'lifepulse.db')
SCHEMA_FILE = os.path.join(BASE_DIR, 'schema.sql')

app = Flask(__name__, static_folder=BASE_DIR, static_url_path='')

def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def get_json_body():
    """Safely parse the JSON body regardless of the Content-Type header the
    client sent (defensive: the canonical frontend now always sends the
    correct header, but this keeps the API robust for any client)."""
    data = request.get_json(silent=True, force=True)
    return data or {}

def init_db_if_needed():
    """Create/seed the SQLite database from schema.sql if it doesn't exist yet
    or is missing its tables, so the backend always has a working database to
    connect to."""
    is_new = not os.path.exists(DB_FILE)
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='donors'")
    has_tables = cursor.fetchone() is not None
    if (is_new or not has_tables) and os.path.exists(SCHEMA_FILE):
        with open(SCHEMA_FILE, 'r', encoding='utf-8') as f:
            cursor.executescript(f.read())
        conn.commit()
        print(f"[+] Initialized database at {DB_FILE} from schema.sql")
    conn.close()

def log_activity(event_type, actor, message):
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('INSERT INTO activity_logs (event_type, actor, message) VALUES (?, ?, ?)', (event_type, actor, message))
        conn.commit()
        conn.close()
    except Exception:
        pass

# CORS headers fallback middleware
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

# Serve Web Application Static Files
@app.route('/')
def index():
    return send_from_directory(BASE_DIR, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    if os.path.exists(os.path.join(BASE_DIR, path)):
        return send_from_directory(BASE_DIR, path)
    return send_from_directory(BASE_DIR, 'index.html')

# ============================================================================
# REST API ENDPOINTS
# ============================================================================

# 1. GET /api/donors
@app.route('/api/donors', methods=['GET'])
def get_donors():
    bg_filter = request.args.get('blood_group') or request.args.get('blood_type')
    conn = get_db()
    cursor = conn.cursor()

    sql = 'SELECT * FROM donors WHERE 1=1'
    params = []
    if bg_filter and bg_filter != 'ALL':
        sql += ' AND blood_group = ?'
        params.append(bg_filter)
    sql += ' ORDER BY id DESC'

    cursor.execute(sql, params)
    rows = cursor.fetchall()
    donors = []
    for r in rows:
        d = dict(r)
        d['display_name'] = f"{d['first_name']} {d['last_name'][0] if d['last_name'] else ''}."
        d['phone'] = 'XXXXXXXXXX'
        d['email'] = 'XXXXX@XXXXX.com'
        donors.append(d)

    conn.close()
    return jsonify(donors)

# 2. POST /api/donors
@app.route('/api/donors', methods=['POST'])
def register_donor():
    payload = get_json_body()
    fn = payload.get('first_name', 'Volunteer').strip() or 'Volunteer'
    bg = payload.get('blood_group', 'O-').strip() or 'O-'
    phone = payload.get('phone', '').strip()
    email = payload.get('email', '').strip()

    ts = int(datetime.now().timestamp())
    if not phone:
        phone = f"+91 98000{ts % 100000}"
    if not email:
        email = f"donor_{ts}@lifepulse.org"

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT id FROM donors WHERE phone = ? OR email = ?', (phone, email))
    existing = cursor.fetchone()

    if existing:
        donor_id = existing['id']
        cursor.execute('''
        UPDATE donors SET first_name=?, last_name=?, date_of_birth=?, gender=?, blood_group=?, city=?, state=?, pincode=?, latitude=?, longitude=?, weight=?, last_donation_date=?, availability=?
        WHERE id=?
        ''', (
            fn, payload.get('last_name', ''), payload.get('date_of_birth', '1998-05-10'),
            payload.get('gender', 'Other'), bg, payload.get('city', 'Mumbai'),
            payload.get('state', 'Maharashtra'), payload.get('pincode', '400001'),
            float(payload.get('latitude', 19.0760)), float(payload.get('longitude', 72.8777)),
            float(payload.get('weight', 65.0)), payload.get('last_donation_date', '2026-04-01'),
            payload.get('availability', 'available'), donor_id
        ))
        conn.commit()
        conn.close()
        log_activity('DONOR_UPDATED', 'DONOR_SYSTEM', f"Donor #{donor_id} ({fn}) updated profile.")
        return jsonify({
            "success": True, "donor_id": donor_id,
            "message": "Donor profile updated successfully", "eligibility_status": "eligible"
        })
    else:
        cursor.execute('''
        INSERT INTO donors (first_name, last_name, date_of_birth, gender, phone, email, blood_group, city, state, pincode, latitude, longitude, weight, previous_donor, last_donation_date, total_donations, availability, eligibility_status, verified)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            fn, payload.get('last_name', ''), payload.get('date_of_birth', '1998-05-10'),
            payload.get('gender', 'Other'), phone, email, bg, payload.get('city', 'Mumbai'),
            payload.get('state', 'Maharashtra'), payload.get('pincode', '400001'),
            float(payload.get('latitude', 19.0760)), float(payload.get('longitude', 72.8777)),
            float(payload.get('weight', 65.0)), 1 if payload.get('previous_donor') else 0,
            payload.get('last_donation_date', '2026-04-01'), int(payload.get('total_donations', 1)),
            payload.get('availability', 'available'), 'eligible', 1
        ))
        conn.commit()
        donor_id = cursor.lastrowid
        conn.close()
        log_activity('DONOR_REGISTERED', 'DONOR_SYSTEM', f"Donor {fn} ({bg}) registered in {payload.get('city', 'Mumbai')}.")
        return jsonify({
            "success": True, "donor_id": donor_id,
            "message": "Donor registered successfully", "eligibility_status": "eligible"
        })

# 3. GET /api/requests
@app.route('/api/requests', methods=['GET'])
def get_requests():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM requests ORDER BY id DESC')
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return jsonify(rows)

# 4. POST /api/requests
@app.route('/api/requests', methods=['POST'])
def create_request():
    payload = get_json_body()
    pn = payload.get('patientName') or payload.get('patient_name') or 'Emergency Patient'
    bg = payload.get('bloodType') or payload.get('blood_group') or 'O-'
    needed = int(payload.get('unitsNeeded') or payload.get('units_needed') or 2)
    hosp = payload.get('hospitalName') or payload.get('hospital_name') or 'Metro Emergency Medical Center'
    city = payload.get('city', 'mumbai')
    lat = float(payload.get('lat', 19.0825))
    lng = float(payload.get('lng', 72.8800))
    urgency = payload.get('urgency', 'CRITICAL')
    phone = payload.get('phone', '+91 98200 99887')
    notes = payload.get('notes', 'Emergency blood transfusion required.')

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
    INSERT INTO requests (patient_name, blood_type, units_needed, units_fulfilled, hospital_name, city, lat, lng, urgency, phone, notes)
    VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)
    ''', (pn, bg, needed, hosp, city, lat, lng, urgency, phone, notes))
    conn.commit()
    req_id = cursor.lastrowid
    conn.close()

    log_activity('SOS_CREATED', 'PATIENT_SYSTEM', f"Emergency SOS created for {needed} units of {bg} at {hosp}.")
    return jsonify({
        "success": True,
        "request": {
            "id": req_id, "patient_name": pn, "blood_type": bg,
            "units_needed": needed, "hospital_name": hosp, "city": city,
            "lat": lat, "lng": lng, "urgency": urgency, "phone": phone, "notes": notes
        }
    })

# 5. POST /api/requests/<id>/fulfill
@app.route('/api/requests/<req_id>/fulfill', methods=['POST'])
def fulfill_request(req_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('UPDATE requests SET units_fulfilled = units_needed, status = "FULFILLED" WHERE id = ?', (req_id,))
    conn.commit()
    conn.close()
    log_activity('SOS_FULFILLED', 'DONOR_SYSTEM', f"Emergency Request #{req_id} fulfilled cleanly.")
    return jsonify({"success": True})

# 6. GET /api/hospitals
@app.route('/api/hospitals', methods=['GET'])
def get_hospitals():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM hospitals')
    rows = [dict(r) for r in cursor.fetchall()]
    for r in rows:
        r['stock'] = json.loads(r['stock_json'])
    conn.close()
    return jsonify(rows)

# 7. POST /api/hospitals/update
@app.route('/api/hospitals/update', methods=['POST'])
def update_hospital_stock():
    payload = get_json_body()
    h_id = payload.get('id')
    stock_updates = payload.get('stock', {})
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT stock_json FROM hospitals WHERE id = ?', (h_id,))
    row = cursor.fetchone()
    current_stock = {}
    if row:
        current_stock = json.loads(row['stock_json'])
        for btype, delta in stock_updates.items():
            current_stock[btype] = max(0, current_stock.get(btype, 0) + delta)
        cursor.execute('UPDATE hospitals SET stock_json = ? WHERE id = ?', (json.dumps(current_stock), h_id))
        conn.commit()
    conn.close()
    log_activity('HOSPITAL_STOCK_UPDATED', 'HOSPITAL_ADMIN', f"Updated blood inventory for Hospital {h_id}.")
    return jsonify({"success": True, "stock": current_stock})

# 8. POST /api/screener
@app.route('/api/screener', methods=['POST'])
def health_screener():
    payload = get_json_body()
    q1 = payload.get('q1', 'no')
    q2 = payload.get('q2', 'no')
    q3 = payload.get('q3', 'no')

    if q1 == 'yes' or q2 == 'yes' or q3 == 'yes':
        status = "deferred"
        msg = "Based on screening criteria, temporary deferral is recommended. Please consult blood bank medical staff."
    else:
        status = "eligible"
        msg = "Great news! You meet initial health guidelines for whole blood donation."

    log_activity('DONOR_SCREENING_COMPLETED', 'HEALTH_SCREENER', f"Screener evaluation result: {status.upper()}.")
    return jsonify({"status": status, "message": msg})

# 9. POST /api/ai
@app.route('/api/ai', methods=['POST'])
def ai_assistant():
    payload = get_json_body()
    q = payload.get('query', '').lower()
    if 'o-' in q or 'universal' in q:
        ans = "O Negative (O-) is the universal red blood cell donor. O- blood can be safely transfused to patients of any blood group in critical trauma cases."
    elif 'gap' in q or '56' in q or 'frequently' in q:
        ans = "Whole blood donors must wait at least 56 days (8 weeks) between donations to allow red blood cell count replenishment."
    else:
        ans = "LifePulse Medical AI: Please ensure you weigh at least 50 kg (110 lbs), are between 18-65 years old, and feel healthy before donating."

    return jsonify({"response": ans})

# 10. GET /api/logs
@app.route('/api/logs', methods=['GET'])
def get_logs():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 20')
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return jsonify(rows)

# 11. POST /api/reset
@app.route('/api/reset', methods=['POST'])
def reset_db():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM donors WHERE id > 7')
    cursor.execute('DELETE FROM requests WHERE id > 3')
    cursor.execute('DELETE FROM activity_logs WHERE id > 2')
    conn.commit()
    conn.close()
    log_activity('DB_RESET', 'SYSTEM', 'Reset database records to initial seed state.')
    return jsonify({"success": True})

if __name__ == '__main__':
    init_db_if_needed()
    port = int(os.environ.get('PORT', 5000))
    print(f"🚀 LifePulse Flask REST API Backend running on http://localhost:{port}")
    app.run(host='0.0.0.0', port=port, debug=True)
