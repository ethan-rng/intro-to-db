-- Case: only the first-, second- and third-place prizes carry a placement, one prize each.
-- Existing rows may repeat a placement, so keep it on the earliest prize and clear the rest
-- before the constraint is added.
UPDATE `prize` p
JOIN (SELECT `placement`, MIN(`prize_id`) AS keep_id FROM `prize`
      WHERE `placement` IS NOT NULL GROUP BY `placement`) k ON k.`placement` = p.`placement`
SET p.`placement` = NULL
WHERE p.`prize_id` <> k.keep_id;--> statement-breakpoint
UPDATE `prize` SET `placement` = NULL WHERE `placement` NOT IN (1, 2, 3);--> statement-breakpoint
ALTER TABLE `prize` ADD CONSTRAINT `prize_placement_once` UNIQUE(`placement`);--> statement-breakpoint
ALTER TABLE `room` ADD CONSTRAINT `room_building_number` UNIQUE(`building`,`room_number`);--> statement-breakpoint
ALTER TABLE `competitor` ADD CONSTRAINT `year_of_study_range` CHECK (`competitor`.`year_of_study` BETWEEN 1 AND 6);--> statement-breakpoint
ALTER TABLE `judge_assignment` ADD CONSTRAINT `submission_complete` CHECK ((`judge_assignment`.`score` IS NULL AND `judge_assignment`.`submitted_at` IS NULL AND `judge_assignment`.`comment` IS NULL) OR (`judge_assignment`.`score` IS NOT NULL AND `judge_assignment`.`submitted_at` IS NOT NULL));--> statement-breakpoint
ALTER TABLE `prize` ADD CONSTRAINT `prize_placement_podium` CHECK (`prize`.`placement` IN (1, 2, 3));--> statement-breakpoint
ALTER TABLE `prize` ADD CONSTRAINT `prize_cash_nonnegative` CHECK (`prize`.`cash_value` >= 0);--> statement-breakpoint
ALTER TABLE `room` ADD CONSTRAINT `room_capacity_positive` CHECK (`room`.`capacity` > 0);--> statement-breakpoint
ALTER TABLE `round` ADD CONSTRAINT `round_number_positive` CHECK (`round`.`round_number` >= 1);--> statement-breakpoint
ALTER TABLE `sponsor` ADD CONSTRAINT `sponsor_amount_positive` CHECK (`sponsor`.`amount` > 0);--> statement-breakpoint
ALTER TABLE `sponsor_tier` ADD CONSTRAINT `tier_min_nonnegative` CHECK (`sponsor_tier`.`min_amount` >= 0);--> statement-breakpoint
ALTER TABLE `sponsor_tier` ADD CONSTRAINT `tier_seats_nonnegative` CHECK (`sponsor_tier`.`judge_seats` >= 0);--> statement-breakpoint
ALTER TABLE `user_account` ADD CONSTRAINT `email_format` CHECK (`user_account`.`email` LIKE '%_@_%._%');--> statement-breakpoint
ALTER TABLE `user_account` ADD CONSTRAINT `login_after_creation` CHECK (`user_account`.`last_login` IS NULL OR `user_account`.`last_login` >= `user_account`.`created_at`);