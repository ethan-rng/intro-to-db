-- Q1. Which teams should advance from the preliminary round?
-- The 40 highest preliminary results advance. A result is the harshness-adjusted average of
-- the team's judges' scores minus its total penalty points (each judge's raw score is kept too).
-- Harshness = a judge's average gap from their co-panelists on the same presentations.
WITH panel AS (
  SELECT presentation_id, SUM(score) AS total, COUNT(score) AS n
  FROM judge_assignment
  GROUP BY presentation_id
),
harshness AS (
  SELECT ja.judge_id, AVG(ja.score - (pa.total - ja.score) / (pa.n - 1)) AS rating
  FROM judge_assignment ja
  JOIN panel pa ON pa.presentation_id = ja.presentation_id
  WHERE ja.score IS NOT NULL AND pa.n > 1
  GROUP BY ja.judge_id
),
penalties AS (
  SELECT presentation_id, SUM(points_deducted) AS points
  FROM penalty
  GROUP BY presentation_id
)
SELECT t.team_name,
       COUNT(ja.score)                                                AS scores_in,
       COUNT(*) - COUNT(ja.score)                                     AS scores_missing,
       ROUND(AVG(ja.score), 1)                                        AS raw_avg,
       ROUND(AVG(ja.score - COALESCE(h.rating, 0)), 1)                AS adjusted_avg,
       COALESCE(pen.points, 0)                                        AS penalty_pts,
       ROUND(AVG(ja.score - COALESCE(h.rating, 0)) - COALESCE(pen.points, 0), 1) AS net_score
FROM presentation p
JOIN team t              ON t.team_id = p.team_id
JOIN round r             ON r.round_id = p.round_id
JOIN judge_assignment ja ON ja.presentation_id = p.presentation_id
LEFT JOIN harshness h    ON h.judge_id = ja.judge_id
LEFT JOIN penalties pen  ON pen.presentation_id = p.presentation_id
WHERE r.round_number = 1
GROUP BY p.presentation_id, t.team_name, pen.points
HAVING COUNT(ja.score) > 0
ORDER BY net_score DESC
LIMIT 40;
