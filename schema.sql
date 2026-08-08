-- ============================================================================
-- LIFEPULSE FILE DATABASE SCHEMA & INITIAL SEED DATA (SQLite3)
-- ============================================================================

-- 1. Donors Table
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
);

-- 2. Emergency Blood Requests Table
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
);

-- 3. Hospitals & Blood Banks Table
CREATE TABLE IF NOT EXISTS hospitals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    stock_json TEXT NOT NULL
);

-- 4. Activity Logs & Audit Trail Table
CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT DEFAULT 'EVENT',
    actor TEXT DEFAULT 'SYSTEM',
    message TEXT NOT NULL,
    timestamp TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Initial Seed Data: Hospitals
INSERT OR IGNORE INTO hospitals (id, name, city, lat, lng, address, phone, stock_json) VALUES
('hosp-1', 'Metro Emergency Medical Center', 'mumbai', 19.0825, 72.8800, 'Bandra-Kurla Complex, Mumbai', '+91 22 5551 9000', '{"O-": 2, "O+": 18, "A-": 4, "A+": 22, "B-": 1, "B+": 15, "AB-": 3, "AB+": 9}'),
('hosp-2', 'St. Jude Blood Bank & Research Institute', 'mumbai', 19.0550, 72.8320, 'Hill Road, Bandra West, Mumbai', '+91 22 5552 4100', '{"O-": 8, "O+": 25, "A-": 6, "A+": 30, "B-": 5, "B+": 28, "AB-": 4, "AB+": 12}'),
('hosp-3', 'Apex Trauma & Critical Care Center', 'mumbai', 19.1100, 72.9050, 'Powai Central, Mumbai', '+91 22 5558 7722', '{"O-": 1, "O+": 9, "A-": 2, "A+": 14, "B-": 0, "B+": 8, "AB-": 1, "AB+": 4}'),
('hosp-4', 'Delhi AIIMS Emergency Wing', 'delhi', 28.5672, 77.2100, 'Ansari Nagar, New Delhi', '+91 11 2658 8500', '{"O-": 3, "O+": 40, "A-": 5, "A+": 35, "B-": 2, "B+": 45, "AB-": 2, "AB+": 18}'),
('hosp-5', 'Bengaluru Manipal Hospital Blood Bank', 'bangalore', 12.9592, 77.6444, 'HAL Old Airport Rd, Bengaluru', '+91 80 2502 4444', '{"O-": 4, "O+": 28, "A-": 3, "A+": 19, "B-": 2, "B+": 22, "AB-": 1, "AB+": 10}');

-- Initial Seed Data: Volunteer Donors
INSERT OR IGNORE INTO donors (id, first_name, last_name, date_of_birth, gender, phone, email, blood_group, city, state, pincode, latitude, longitude, weight, previous_donor, last_donation_date, total_donations, availability, eligibility_status, verified) VALUES
(1, 'Aarav', 'Sharma', '1995-04-12', 'Male', '+91 98200 11223', 'aarav.sharma@lifepulse.org', 'O-', 'Mumbai', 'Maharashtra', '400051', 19.0850, 72.8820, 72.0, 1, '2026-04-01', 6, 'available', 'eligible', 1),
(2, 'Priya', 'Patel', '1998-08-20', 'Female', '+91 98190 44556', 'priya.patel@lifepulse.org', 'O-', 'Mumbai', 'Maharashtra', '400050', 19.0580, 72.8340, 58.0, 1, '2026-03-15', 5, 'available', 'eligible', 1),
(3, 'Dr. Ananya', 'Deshmukh', '1992-11-05', 'Female', '+91 98300 77889', 'ananya.d@lifepulse.org', 'A-', 'Mumbai', 'Maharashtra', '400076', 19.1020, 72.8980, 62.0, 1, '2026-02-10', 12, 'available', 'eligible', 1),
(4, 'Vikram', 'Rao', '1989-01-30', 'Male', '+91 98400 33445', 'vikram.rao@lifepulse.org', 'B+', 'Mumbai', 'Maharashtra', '400051', 19.0620, 72.8410, 80.0, 1, '2026-01-05', 3, 'available', 'eligible', 1),
(5, 'Rohan', 'Gupta', '1994-06-18', 'Male', '+91 98765 11223', 'rohan.g@lifepulse.org', 'O-', 'Mumbai', 'Maharashtra', '400051', 19.0880, 72.8850, 74.0, 1, '2026-03-20', 8, 'available', 'eligible', 1),
(6, 'Siddharth', 'Nair', '1996-09-14', 'Male', '+91 98111 22334', 'siddharth@lifepulse.org', 'O+', 'Delhi', 'Delhi', '110029', 28.5690, 77.2140, 76.0, 1, '2026-04-02', 4, 'available', 'eligible', 1),
(7, 'Kavya', 'Reddy', '1997-03-25', 'Female', '+91 98450 99887', 'kavya.r@lifepulse.org', 'AB+', 'Bengaluru', 'Karnataka', '560017', 12.9610, 77.6460, 60.0, 1, '2026-02-28', 9, 'available', 'eligible', 1);

-- Initial Seed Data: Emergency Blood Requests
INSERT OR IGNORE INTO requests (id, patient_name, blood_type, units_needed, units_fulfilled, hospital_name, city, lat, lng, urgency, phone, notes) VALUES
(1, 'Priya Sharma (ICU Bed 14)', 'O-', 3, 1, 'Metro Emergency Medical Center', 'mumbai', 19.0810, 72.8790, 'CRITICAL', '+91 98200 11223', 'Severe trauma recovery, universal donor urgently required.'),
(2, 'Rahul Verma (Cardiac Surgery)', 'A-', 2, 0, 'Apex Trauma & Critical Care Center', 'mumbai', 19.1080, 72.9020, 'URGENT', '+91 98190 44556', 'Open heart bypass surgery scheduled at 2:30 PM.'),
(3, 'Karan Mehta (Trauma ICU)', 'O-', 2, 0, 'Delhi AIIMS Emergency Wing', 'delhi', 28.5680, 77.2120, 'CRITICAL', '+91 98111 55667', 'Immediate transfusion required post emergency procedure.');

-- Initial Seed Data: Activity Logs
INSERT OR IGNORE INTO activity_logs (id, event_type, actor, message) VALUES
(1, 'SYSTEM_INIT', 'SYSTEM', 'LifePulse database file initialized successfully.'),
(2, 'RADAR_ACTIVE', 'DISPATCH', 'Live Geolocation Radar connected across Mumbai, Delhi, and Bengaluru zones.');
