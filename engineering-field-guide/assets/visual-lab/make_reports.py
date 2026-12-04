"""Read the fictional practice database and export the three versions of report R42.
Run with Python 3 from any folder. Output is written beside this script.
"""
import csv
import json
import sqlite3
from pathlib import Path

folder = Path(__file__).resolve().parent
start_day = '2026-04-01'
first_day_of_may = '2026-05-01'


def report(connection, end_test):
    # The operator is a fixed part of the query. The three data values use placeholders.
    if end_test not in ('<', '<='):
        raise ValueError('Choose either before or on-or-before for this example.')
    sql = f"""SELECT day, clicks FROM daily_clicks
WHERE client_id = ? AND day >= ? AND day {end_test} ?
ORDER BY day"""
    rows = [dict(row) for row in connection.execute(sql, ('C17', start_day, first_day_of_may))]
    return {'report_id': 'R42', 'client_id': 'C17', 'rows': rows, 'total': sum(row['clicks'] for row in rows)}


def save(name, answer):
    (folder / (name + '.json')).write_text(json.dumps(answer, indent=2) + '\n')
    with (folder / (name + '.csv')).open('w', newline='') as stream:
        writer = csv.writer(stream, lineterminator='\n')
        writer.writerow(['day', 'clicks'])
        writer.writerows((row['day'], row['clicks']) for row in answer['rows'])
        writer.writerow(['Total', answer['total']])


if __name__ == '__main__':
    with sqlite3.connect((folder / 'practice.sqlite').as_uri() + '?mode=ro', uri=True) as db:
        db.row_factory = sqlite3.Row
        dashboard = report(db, '<')
        export = report(db, '<=')
        fixed_export = report(db, '<')
        save('dashboard', dashboard)
        save('export', export)
        save('fixed-export', fixed_export)
        rows = db.execute("SELECT row_id, client_id, day, clicks, prior_clicks FROM daily_clicks ORDER BY day")
        (folder / 'source-rows.json').write_text(json.dumps([dict(row) for row in rows], indent=2) + '\n')
