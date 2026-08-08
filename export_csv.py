import sqlite3
import csv
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, 'lifepulse.db')

def export_tables_to_csv():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    tables = ['donors', 'requests', 'hospitals', 'activity_logs']

    for table in tables:
        csv_file_path = os.path.join(BASE_DIR, f"{table}.csv")
        cursor.execute(f"SELECT * FROM {table}")
        rows = cursor.fetchall()
        
        if rows:
            headers = rows[0].keys()
            with open(csv_file_path, 'w', newline='', encoding='utf-8') as f:
                writer = csv.writer(f)
                writer.writerow(headers)
                for row in rows:
                    writer.writerow(list(row))
            print(f"[+] Exported {len(rows)} records to {table}.csv")

    conn.close()

if __name__ == '__main__':
    export_tables_to_csv()
