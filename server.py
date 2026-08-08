import http.server
import socketserver
import json
import sqlite3
import os
import urllib.parse
import mimetypes
from datetime import datetime

PORT = 8080
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, 'lifepulse.db')

def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    
    # 1. Donors Table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS donors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT,
        date_of_birth TEXT,
        gender TEXT,
        phone TEXT,
        email TEXT,
        blood_group TEXT NOT NULL,
        city TEXT,
        state TEXT,
        pincode TEXT,
        latitude REAL,
        longitude REAL,
        weight REAL,
        previous_donor INTEGER DEFAULT 1,
        last_donation_date TEXT,
        total_donations INTEGER DEFAULT 1,
        availability TEXT DEFAULT 'available',
        eligibility_status TEXT DEFAULT 'eligible',
        verified INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    # 2. Emergency Requests Table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_name TEXT NOT NULL,
        blood_type TEXT NOT NULL,
        units_needed INTEGER NOT NULL,
        units_fulfilled INTEGER DEFAULT 0,
        hospital_name TEXT NOT NULL,
        city TEXT DEFAULT 'mumbai',
        lat REAL,
        lng REAL,
        urgency TEXT DEFAULT 'CRITICAL',
        phone TEXT NOT NULL,
        notes TEXT,
        status TEXT DEFAULT 'ACTIVE',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    # 3. Hospitals Table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS hospitals (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        city TEXT NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        address TEXT NOT NULL,
        phone TEXT NOT NULL,
        stock_json TEXT NOT NULL
    )
    ''')

    # 4. Activity Logs Table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT DEFAULT 'EVENT',
        actor TEXT DEFAULT 'SYSTEM',
        message TEXT NOT NULL,
        timestamp TEXT DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    try:
        cursor.execute('ALTER TABLE activity_logs ADD COLUMN event_type TEXT DEFAULT "EVENT"')
    except Exception:
        pass
    try:
        cursor.execute('ALTER TABLE activity_logs ADD COLUMN actor TEXT DEFAULT "SYSTEM"')
    except Exception:
        pass
    try:
        cursor.execute('ALTER TABLE activity_logs ADD COLUMN message TEXT DEFAULT ""')
    except Exception:
        pass

    # Seed Default Data if database is empty
    cursor.execute('SELECT COUNT(*) FROM hospitals')
    if cursor.fetchone()[0] == 0:
        cursor.execute('''
        INSERT INTO hospitals (id, name, city, lat, lng, address, phone, stock_json) VALUES
        ('hosp-1', 'Metro Emergency Medical Center', 'mumbai', 19.0825, 72.8800, 'Bandra-Kurla Complex, Mumbai', '+91 22 5551 9000', '{"O-": 2, "O+": 18, "A-": 4, "A+": 22, "B-": 1, "B+": 15, "AB-": 3, "AB+": 9}'),
        ('hosp-2', 'St. Jude Blood Bank & Research Institute', 'mumbai', 19.0550, 72.8320, 'Hill Road, Bandra West, Mumbai', '+91 22 5552 4100', '{"O-": 8, "O+": 25, "A-": 6, "A+": 30, "B-": 5, "B+": 28, "AB-": 4, "AB+": 12}'),
        ('hosp-3', 'Apex Trauma & Critical Care Center', 'mumbai', 19.1100, 72.9050, 'Powai Central, Mumbai', '+91 22 5558 7722', '{"O-": 1, "O+": 9, "A-": 2, "A+": 14, "B-": 0, "B+": 8, "AB-": 1, "AB+": 4}'),
        ('hosp-4', 'Delhi AIIMS Emergency Wing', 'delhi', 28.5672, 77.2100, 'Ansari Nagar, New Delhi', '+91 11 2658 8500', '{"O-": 3, "O+": 40, "A-": 5, "A+": 35, "B-": 2, "B+": 45, "AB-": 2, "AB+": 18}')
        ''')

    cursor.execute('SELECT COUNT(*) FROM donors')
    if cursor.fetchone()[0] == 0:
        cursor.execute('''
        INSERT INTO donors (first_name, last_name, date_of_birth, gender, phone, email, blood_group, city, state, pincode, latitude, longitude, weight, previous_donor, last_donation_date, total_donations, availability, eligibility_status, verified) VALUES
        ('Aarav', 'Sharma', '1995-04-12', 'Male', '+91 98200 11223', 'aarav@example.com', 'O-', 'Mumbai', 'Maharashtra', '400051', 19.0850, 72.8820, 72.0, 1, '2026-04-01', 6, 'available', 'eligible', 1),
        ('Priya', 'Patel', '1998-08-20', 'Female', '+91 98190 44556', 'priya@example.com', 'O-', 'Mumbai', 'Maharashtra', '400050', 19.0580, 72.8340, 58.0, 1, '2026-03-15', 5, 'available', 'eligible', 1),
        ('Ananya', 'Deshmukh', '1992-11-05', 'Female', '+91 98300 77889', 'ananya@example.com', 'A-', 'Mumbai', 'Maharashtra', '400076', 19.1020, 72.8980, 62.0, 1, '2026-02-10', 12, 'available', 'eligible', 1),
        ('Vikram', 'Rao', '1989-01-30', 'Male', '+91 98400 33445', 'vikram@example.com', 'B+', 'Mumbai', 'Maharashtra', '400051', 19.0620, 72.8410, 80.0, 1, '2026-01-05', 3, 'available', 'eligible', 1)
        ''')

    cursor.execute('SELECT COUNT(*) FROM requests')
    if cursor.fetchone()[0] == 0:
        cursor.execute('''
        INSERT INTO requests (patient_name, blood_type, units_needed, units_fulfilled, hospital_name, city, lat, lng, urgency, phone, notes) VALUES
        ('Priya Sharma (ICU Bed 14)', 'O-', 3, 1, 'Metro Emergency Medical Center', 'mumbai', 19.0810, 72.8790, 'CRITICAL', '+91 98200 11223', 'Severe trauma recovery, universal donor urgently required.'),
        ('Rahul Verma (Cardiac Surgery)', 'A-', 2, 0, 'Apex Trauma & Critical Care Center', 'mumbai', 19.1080, 72.9020, 'URGENT', '+91 98190 44556', 'Open heart bypass surgery scheduled at 2:30 PM.')
        ''')

    conn.commit()
    conn.close()

def log_activity(event_type, actor, message):
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('INSERT INTO activity_logs (event_type, actor, message) VALUES (?, ?, ?)', (event_type, actor, message))
        conn.commit()
        conn.close()
    except Exception:
        try:
            conn = get_db()
            cursor = conn.cursor()
            cursor.execute('INSERT INTO activity_logs (message) VALUES (?)', (f"{event_type} - {actor}: {message}",))
            conn.commit()
            conn.close()
        except Exception:
            pass

class LifePulseFullStackHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def send_json(self, data, status=200):
        body = json.dumps(data).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        if path.startswith('/api/'):
            conn = get_db()
            cursor = conn.cursor()

            # 1. GET /api/donors
            if path == '/api/donors':
                bg_filter = query.get('blood_group', [None])[0] or query.get('blood_type', [None])[0]
                sql = 'SELECT * FROM donors WHERE 1=1'
                params = []
                if bg_filter and bg_filter != 'ALL':
                    sql += ' AND blood_group = ?'
                    params.append(bg_filter)
                sql += ' ORDER BY id DESC'
                
                cursor.execute(sql, params)
                rows = cursor.fetchall()
                donors_list = []
                for r in rows:
                    d = dict(r)
                    fname = d.get('first_name', 'Volunteer')
                    lname = d.get('last_name', '')
                    d['name'] = f"{fname} {lname}".strip()
                    d['display_name'] = f"{fname} {lname[0] if lname else ''}."
                    d['bloodType'] = d.get('blood_group', 'O-')
                    d['lat'] = float(d.get('latitude') or 19.0760)
                    d['lng'] = float(d.get('longitude') or 72.8777)
                    d['donationsCount'] = d.get('total_donations', 1)
                    d['livesSaved'] = d.get('total_donations', 1) * 3
                    donors_list.append(d)

                conn.close()
                self.send_json(donors_list)
                return

            # 2. GET /api/requests
            elif path == '/api/requests':
                cursor.execute('SELECT * FROM requests ORDER BY id DESC')
                rows = [dict(r) for r in cursor.fetchall()]
                for req in rows:
                    req['patientName'] = req.get('patient_name', '')
                    req['bloodType'] = req.get('blood_type', 'O-')
                    req['unitsNeeded'] = req.get('units_needed', 1)
                    req['unitsFulfilled'] = req.get('units_fulfilled', 0)
                    req['hospitalName'] = req.get('hospital_name', '')
                    req['lat'] = float(req.get('lat') or 19.0825)
                    req['lng'] = float(req.get('lng') or 72.8800)
                conn.close()
                self.send_json(rows)
                return

            # 3. GET /api/hospitals
            elif path == '/api/hospitals':
                cursor.execute('SELECT * FROM hospitals')
                rows = [dict(r) for r in cursor.fetchall()]
                for r in rows:
                    r['stock'] = json.loads(r['stock_json']) if r.get('stock_json') else {}
                    r['lat'] = float(r.get('lat') or 19.0825)
                    r['lng'] = float(r.get('lng') or 72.8800)
                conn.close()
                self.send_json(rows)
                return

            # 4. GET /api/logs
            elif path == '/api/logs':
                cursor.execute('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 20')
                rows = [dict(r) for r in cursor.fetchall()]
                conn.close()
                self.send_json(rows)
                return

            conn.close()

        # Serve static files
        if path == '/' or path == '':
            filepath = os.path.join(BASE_DIR, 'index.html')
        else:
            filepath = os.path.join(BASE_DIR, path.lstrip('/'))

        if os.path.exists(filepath) and os.path.isfile(filepath):
            self.send_response(200)
            mime, _ = mimetypes.guess_type(filepath)
            self.send_header('Content-Type', mime or 'text/html')
            self.end_headers()
            with open(filepath, 'rb') as f:
                self.wfile.write(f.read())
        else:
            self.send_error(404, "File Not Found")

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')
        payload = json.loads(body) if body else {}

        conn = get_db()
        cursor = conn.cursor()

        # POST /api/donors - Register Donor
        if path == '/api/donors':
            fn = payload.get('first_name', 'Volunteer').strip() or 'Volunteer'
            bg = payload.get('blood_group', 'O-').strip() or 'O-'
            phone = payload.get('phone', '').strip()
            email = payload.get('email', '').strip()

            ts = int(datetime.now().timestamp())
            if not phone:
                phone = f"+91 98000{ts % 100000}"
            if not email:
                email = f"donor_{ts}@lifepulse.org"

            # Check if donor with this phone or email already exists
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
                self.send_json({
                    "success": True, "donor_id": donor_id,
                    "message": "Donor profile updated successfully", "eligibility_status": "eligible"
                })
                return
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
                self.send_json({
                    "success": True, "donor_id": donor_id,
                    "message": "Donor registered successfully", "eligibility_status": "eligible"
                })
                return

        # POST /api/requests - Create SOS
        elif path == '/api/requests':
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

            cursor.execute('''
            INSERT INTO requests (patient_name, blood_type, units_needed, units_fulfilled, hospital_name, city, lat, lng, urgency, phone, notes)
            VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)
            ''', (pn, bg, needed, hosp, city, lat, lng, urgency, phone, notes))
            conn.commit()
            req_id = cursor.lastrowid
            conn.close()

            log_activity('SOS_CREATED', 'PATIENT_SYSTEM', f"Emergency SOS created for {needed} units of {bg} at {hosp}.")
            self.send_json({
                "success": True,
                "request": {
                    "id": req_id, "patient_name": pn, "blood_type": bg,
                    "units_needed": needed, "hospital_name": hosp, "city": city,
                    "lat": lat, "lng": lng, "urgency": urgency, "phone": phone, "notes": notes
                }
            })
            return

        # POST /api/requests/<id>/fulfill
        elif path.startswith('/api/requests/') and path.endswith('/fulfill'):
            req_id = path.split('/')[3]
            cursor.execute('UPDATE requests SET units_fulfilled = units_needed, status = "FULFILLED" WHERE id = ?', (req_id,))
            conn.commit()
            conn.close()
            log_activity('SOS_FULFILLED', 'DONOR_SYSTEM', f"Emergency Request #{req_id} fulfilled cleanly.")
            self.send_json({"success": True})
            return

        # POST /api/hospitals/update
        elif path == '/api/hospitals/update':
            h_id = payload.get('id')
            stock_updates = payload.get('stock', {})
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
            self.send_json({"success": True, "stock": current_stock})
            return

        # POST /api/screener
        elif path == '/api/screener':
            conn.close()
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
            self.send_json({"success": True, "status": status, "message": msg})
            return

        # POST /api/send-sms - Trigger SMS & Voice Call Alerts
        elif path == '/api/send-sms':
            phone = payload.get('phone', '+91 98200 99887')
            donor_name = payload.get('donor_name', 'Volunteer Donor')
            message = payload.get('message', '🚨 URGENT EMERGENCY: Blood donation requested nearby!')
            alert_type = payload.get('alert_type', 'SMS')

            # Optional Twilio API Integration
            account_sid = os.environ.get('TWILIO_ACCOUNT_SID')
            auth_token = os.environ.get('TWILIO_AUTH_TOKEN')
            twilio_number = os.environ.get('TWILIO_PHONE_NUMBER')

            dispatch_status = "SIMULATED_DISPATCH"
            if account_sid and auth_token and twilio_number:
                try:
                    from twilio.rest import Client
                    client = Client(account_sid, auth_token)
                    if alert_type == 'VOICE_CALL':
                        client.calls.create(
                            twiml=f'<Response><Say voice="alice">{message}</Say></Response>',
                            to=phone, from_=twilio_number
                        )
                    else:
                        client.messages.create(body=message, from_=twilio_number, to=phone)
                    dispatch_status = "REAL_TWILIO_DISPATCH"
                except Exception as err:
                    print(f"[!] Twilio Gateway error: {err}")

            conn.close()
            log_activity('ALERT_DISPATCHED', 'ALERT_SYSTEM', f"{alert_type} sent to {donor_name} ({phone}): {message[:40]}...")
            self.send_json({
                "success": True,
                "dispatch_status": dispatch_status,
                "phone": phone,
                "alert_type": alert_type,
                "message": message
            })
            return

        # POST /api/ai
        elif path == '/api/ai':
            conn.close()
            q = payload.get('query', '').lower()
            if 'o-' in q or 'universal' in q:
                ans = "O Negative (O-) is the universal red blood cell donor. O- blood can be safely transfused to patients of any blood group in critical trauma cases."
            elif 'gap' in q or '56' in q or 'frequently' in q:
                ans = "Whole blood donors must wait at least 56 days (8 weeks) between donations to allow red blood cell count replenishment."
            else:
                ans = "LifePulse Medical AI: Please ensure you weigh at least 50 kg (110 lbs), are between 18-65 years old, and feel healthy before donating."

            self.send_json({"response": ans})
            return

        # POST /api/reset
        elif path == '/api/reset':
            conn.close()
            if os.path.exists(DB_FILE):
                os.remove(DB_FILE)
            init_db()
            log_activity('DB_RESET', 'SYSTEM', 'Reset database records cleanly.')
            self.send_json({"success": True})
            return

        conn.close()
        self.send_json({"success": True})

if __name__ == '__main__':
    init_db()
    socketserver.TCPServer.allow_reuse_address = True
    class ThreadedHTTPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
        daemon_threads = True

    for p in [8080, 5000, 8081]:
        try:
            httpd = ThreadedHTTPServer(('127.0.0.1', p), LifePulseFullStackHandler)
            print(f"LifePulse Backend Listening on http://localhost:{p}")
            httpd.serve_forever()
            break
        except Exception as e:
            continue
