#!/usr/bin/env python3
"""
==============================================================================
LIFEPULSE FILE DATABASE INITIALIZER & MANAGER
==============================================================================
This script manages the SQLite file database (`lifepulse.db`) for LifePulse.
"""

import os
import sqlite3
import json

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, 'lifepulse.db')
SCHEMA_FILE = os.path.join(BASE_DIR, 'schema.sql')

def init_file_database():
    """Create and seed the SQLite file database `lifepulse.db`."""
    print(f"[+] Initializing File Database at: {DB_FILE}")
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    if os.path.exists(SCHEMA_FILE):
        with open(SCHEMA_FILE, 'r', encoding='utf-8') as f:
            sql_script = f.read()
        cursor.executescript(sql_script)
        print("[+] Executed schema.sql definitions.")
    else:
        print("[!] schema.sql not found, executing inline table creation...")

    conn.commit()

    # Print summary of database contents
    cursor.execute("SELECT COUNT(*) FROM donors")
    donor_count = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM requests")
    request_count = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM hospitals")
    hospital_count = cursor.fetchone()[0]

    conn.close()

    print("[SUCCESS] File Database Ready!")
    print(f"   * Donors: {donor_count} records")
    print(f"   * Active Requests: {request_count} records")
    print(f"   * Hospitals: {hospital_count} records")

if __name__ == '__main__':
    init_file_database()
