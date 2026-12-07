-- Q3. Which judges are scoring out of line with their panels?
WITH pres_avg AS (
  SELECT presentation_id, AVG(score) AS avg_score
  FROM judge_assignment
  WHERE score IS NOT NULL
  GROUP BY presentation_id
)
SELECT CONCAT(u.first_name, ' ', u.last_name)   AS judge,
       COALESCE(s.company_name, 'Independent')   AS affiliation,
       COUNT(*)                                  AS assigned,
       COUNT(*) - COUNT(ja.score)                AS pending,
       ROUND(AVG(ja.score), 1)                   AS avg_given,
       ROUND(AVG(ja.score - pa.avg_score), 1)    AS vs_panel
FROM judge_assignment ja
JOIN judge j          ON j.account_id = ja.judge_id
JOIN user_account u   ON u.account_id = j.account_id
LEFT JOIN sponsor s   ON s.account_id = j.sponsor_id
LEFT JOIN pres_avg pa ON pa.presentation_id = ja.presentation_id
GROUP BY j.account_id, u.first_name, u.last_name, s.company_name
HAVING COUNT(ja.score) >= 5
ORDER BY ABS(AVG(ja.score - pa.avg_score)) DESC
LIMIT 10;
