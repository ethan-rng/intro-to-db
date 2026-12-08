-- Business rules from the case that span tables, so a CHECK constraint cannot hold them.
-- Note: MySQL does not fire triggers for foreign-key cascades, so deleting a user account
-- (which cascades to its competitor row) or a team (which cascades to its presentations)
-- is not stopped here.

-- Every team must have at least one competitor: the last member can't be removed or moved.
DROP TRIGGER IF EXISTS `team_keeps_competitor_delete`;--> statement-breakpoint
CREATE TRIGGER `team_keeps_competitor_delete` BEFORE DELETE ON `competitor` FOR EACH ROW
BEGIN
  IF (SELECT COUNT(*) FROM `competitor` WHERE `team_id` = OLD.`team_id`) <= 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every team must have at least one competitor';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `team_keeps_competitor_update`;--> statement-breakpoint
CREATE TRIGGER `team_keeps_competitor_update` BEFORE UPDATE ON `competitor` FOR EACH ROW
BEGIN
  IF NEW.`team_id` <> OLD.`team_id`
     AND (SELECT COUNT(*) FROM `competitor` WHERE `team_id` = OLD.`team_id`) <= 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every team must have at least one competitor';
  END IF;
END;--> statement-breakpoint

-- Every round contains at least one presentation.
DROP TRIGGER IF EXISTS `round_keeps_presentation_delete`;--> statement-breakpoint
CREATE TRIGGER `round_keeps_presentation_delete` BEFORE DELETE ON `presentation` FOR EACH ROW
BEGIN
  IF (SELECT COUNT(*) FROM `presentation` WHERE `round_id` = OLD.`round_id`) <= 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every round must contain at least one presentation';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `round_keeps_presentation_update`;--> statement-breakpoint
CREATE TRIGGER `round_keeps_presentation_update` BEFORE UPDATE ON `presentation` FOR EACH ROW
BEGIN
  IF NEW.`round_id` <> OLD.`round_id`
     AND (SELECT COUNT(*) FROM `presentation` WHERE `round_id` = OLD.`round_id`) <= 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every round must contain at least one presentation';
  END IF;
END;--> statement-breakpoint

-- A sponsor's contribution must meet the minimum of the tier it is classified in.
DROP TRIGGER IF EXISTS `sponsor_amount_meets_tier_insert`;--> statement-breakpoint
CREATE TRIGGER `sponsor_amount_meets_tier_insert` BEFORE INSERT ON `sponsor` FOR EACH ROW
BEGIN
  IF NEW.`amount` < (SELECT `min_amount` FROM `sponsor_tier` WHERE `tier_id` = NEW.`tier_id`) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sponsor amount is below its tier minimum';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `sponsor_amount_meets_tier_update`;--> statement-breakpoint
CREATE TRIGGER `sponsor_amount_meets_tier_update` BEFORE UPDATE ON `sponsor` FOR EACH ROW
BEGIN
  IF NEW.`amount` < (SELECT `min_amount` FROM `sponsor_tier` WHERE `tier_id` = NEW.`tier_id`) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sponsor amount is below its tier minimum';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `tier_minimum_keeps_sponsors`;--> statement-breakpoint
CREATE TRIGGER `tier_minimum_keeps_sponsors` BEFORE UPDATE ON `sponsor_tier` FOR EACH ROW
BEGIN
  IF NEW.`min_amount` > OLD.`min_amount` AND EXISTS (
       SELECT 1 FROM `sponsor` WHERE `tier_id` = NEW.`tier_id` AND `amount` < NEW.`min_amount`) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A sponsor in this tier contributed less than the new minimum';
  END IF;
END;--> statement-breakpoint

-- Placed (first/second/third) prizes are decided by final scores, so only a team that
-- presented in the final round can win one.
DROP TRIGGER IF EXISTS `prize_placed_to_finalist_insert`;--> statement-breakpoint
CREATE TRIGGER `prize_placed_to_finalist_insert` BEFORE INSERT ON `prize` FOR EACH ROW
BEGIN
  IF NEW.`placement` IS NOT NULL AND NEW.`winning_team_id` IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM `presentation` p JOIN `round` r ON r.`round_id` = p.`round_id`
       WHERE p.`team_id` = NEW.`winning_team_id`
         AND r.`round_number` = (SELECT MAX(`round_number`) FROM `round`)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Placed prizes can only be won by a finalist';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `prize_placed_to_finalist_update`;--> statement-breakpoint
CREATE TRIGGER `prize_placed_to_finalist_update` BEFORE UPDATE ON `prize` FOR EACH ROW
BEGIN
  IF NEW.`placement` IS NOT NULL AND NEW.`winning_team_id` IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM `presentation` p JOIN `round` r ON r.`round_id` = p.`round_id`
       WHERE p.`team_id` = NEW.`winning_team_id`
         AND r.`round_number` = (SELECT MAX(`round_number`) FROM `round`)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Placed prizes can only be won by a finalist';
  END IF;
END;
