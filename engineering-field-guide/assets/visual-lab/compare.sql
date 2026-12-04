-- Open practice.sqlite and run these SELECT statements one at a time.
-- The first table is the data as stored.
SELECT row_id, client_id, day, clicks, prior_clicks FROM daily_clicks ORDER BY day;

-- A calendar month ends just before the first day of the following month.
SELECT day, clicks FROM daily_clicks
WHERE client_id = 'C17' AND day >= '2026-04-01' AND day < '2026-05-01'
ORDER BY day;

-- This version accidentally includes May 1.
SELECT day, clicks FROM daily_clicks
WHERE client_id = 'C17' AND day >= '2026-04-01' AND day <= '2026-05-01'
ORDER BY day;

-- Joining reports only by client matches every daily row to TWO reports.
SELECT d.row_id, d.day, d.clicks, r.report_id
FROM daily_clicks AS d JOIN reports AS r ON r.client_id = d.client_id
WHERE d.client_id = 'C17' AND d.day >= '2026-04-01' AND d.day < '2026-05-01'
ORDER BY d.day, r.report_id;
