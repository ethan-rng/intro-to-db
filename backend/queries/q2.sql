-- Q2. Are our sponsorship tiers delivering what we promised, and what do sponsors get back?
SELECT st.tier_name,
       COUNT(*)                        AS sponsors,
       SUM(s.amount)                   AS total_contributed,
       SUM(st.judge_seats)             AS judge_seats_promised,
       SUM(COALESCE(j.judges, 0))      AS judges_supplied,
       SUM(COALESCE(pz.prize_cash, 0)) AS prize_cash,
       ROUND(100 * SUM(COALESCE(pz.prize_cash, 0)) / SUM(s.amount), 1) AS pct_back_as_prizes
FROM sponsor s
JOIN sponsor_tier st ON st.tier_id = s.tier_id
LEFT JOIN (SELECT sponsor_id, COUNT(*) AS judges FROM judge GROUP BY sponsor_id) j
       ON j.sponsor_id = s.account_id
LEFT JOIN (SELECT sponsor_id, SUM(cash_value) AS prize_cash FROM prize GROUP BY sponsor_id) pz
       ON pz.sponsor_id = s.account_id
GROUP BY st.tier_id, st.tier_name, st.min_amount
ORDER BY st.min_amount DESC;
