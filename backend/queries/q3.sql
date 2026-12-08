-- Q3. Which judges are scoring out of line with their panels?
-- Harshness rating (Exhibit 4): the average of a judge's score minus their co-panelists'
-- average on the same presentation, leaving the judge's own score out. Adjusted = raw - rating.
WITH panel AS (
  SELECT presentation_id, SUM(score) AS total, COUNT(score) AS n
  FROM judge_assignment
  GROUP BY presentation_id
)
SELECT CONCAT(u.first_name, ' ', u.last_name)                    AS judge,
       COALESCE(s.company_name, 'Independent')                    AS affiliation,
       COUNT(*)                                                   AS assigned,
       COUNT(*) - COUNT(ja.score)                                 AS pending,
       ROUND(AVG(ja.score), 1)                                    AS avg_given,
       ROUND(AVG(ja.score - (pa.total - ja.score) / (pa.n - 1)), 1) AS harshness_rating
FROM judge_assignment ja
JOIN judge j          ON j.account_id = ja.judge_id
JOIN user_account u   ON u.account_id = j.account_id
LEFT JOIN sponsor s   ON s.account_id = j.sponsor_id
LEFT JOIN panel pa    ON pa.presentation_id = ja.presentation_id AND pa.n > 1
GROUP BY j.account_id, u.first_name, u.last_name, s.company_name
HAVING COUNT(ja.score) >= 5
ORDER BY ABS(AVG(ja.score - (pa.total - ja.score) / (pa.n - 1))) DESC
LIMIT 10;
