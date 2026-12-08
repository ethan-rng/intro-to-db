-- Each account has exactly one type, naming the one role table it may appear in.
-- Added as nullable, filled in from the role tables, then made NOT NULL (this fails if an
-- existing account has no role record yet, rather than guessing one).
ALTER TABLE `user_account` ADD `account_type` enum('competitor','judge','organizer','sponsor');--> statement-breakpoint
UPDATE `user_account` u JOIN `competitor` r ON r.`account_id` = u.`account_id` SET u.`account_type` = 'competitor';--> statement-breakpoint
UPDATE `user_account` u JOIN `judge` r ON r.`account_id` = u.`account_id` SET u.`account_type` = 'judge';--> statement-breakpoint
UPDATE `user_account` u JOIN `organizer` r ON r.`account_id` = u.`account_id` SET u.`account_type` = 'organizer';--> statement-breakpoint
UPDATE `user_account` u JOIN `sponsor` r ON r.`account_id` = u.`account_id` SET u.`account_type` = 'sponsor';--> statement-breakpoint
ALTER TABLE `user_account` MODIFY `account_type` enum('competitor','judge','organizer','sponsor') NOT NULL;--> statement-breakpoint
-- A role record can only belong to an account of that type. With account_type holding one
-- value, an account can never have two role records.
DROP TRIGGER IF EXISTS `competitor_matches_account_type_insert`;--> statement-breakpoint
CREATE TRIGGER `competitor_matches_account_type_insert` BEFORE INSERT ON `competitor` FOR EACH ROW
BEGIN
  IF (SELECT `account_type` FROM `user_account` WHERE `account_id` = NEW.`account_id`) <> 'competitor' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account''s account_type is not competitor';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `competitor_matches_account_type_update`;--> statement-breakpoint
CREATE TRIGGER `competitor_matches_account_type_update` BEFORE UPDATE ON `competitor` FOR EACH ROW
BEGIN
  IF (SELECT `account_type` FROM `user_account` WHERE `account_id` = NEW.`account_id`) <> 'competitor' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account''s account_type is not competitor';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `judge_matches_account_type_insert`;--> statement-breakpoint
CREATE TRIGGER `judge_matches_account_type_insert` BEFORE INSERT ON `judge` FOR EACH ROW
BEGIN
  IF (SELECT `account_type` FROM `user_account` WHERE `account_id` = NEW.`account_id`) <> 'judge' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account''s account_type is not judge';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `judge_matches_account_type_update`;--> statement-breakpoint
CREATE TRIGGER `judge_matches_account_type_update` BEFORE UPDATE ON `judge` FOR EACH ROW
BEGIN
  IF (SELECT `account_type` FROM `user_account` WHERE `account_id` = NEW.`account_id`) <> 'judge' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account''s account_type is not judge';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `organizer_matches_account_type_insert`;--> statement-breakpoint
CREATE TRIGGER `organizer_matches_account_type_insert` BEFORE INSERT ON `organizer` FOR EACH ROW
BEGIN
  IF (SELECT `account_type` FROM `user_account` WHERE `account_id` = NEW.`account_id`) <> 'organizer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account''s account_type is not organizer';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `organizer_matches_account_type_update`;--> statement-breakpoint
CREATE TRIGGER `organizer_matches_account_type_update` BEFORE UPDATE ON `organizer` FOR EACH ROW
BEGIN
  IF (SELECT `account_type` FROM `user_account` WHERE `account_id` = NEW.`account_id`) <> 'organizer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account''s account_type is not organizer';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `sponsor_matches_account_type_insert`;--> statement-breakpoint
CREATE TRIGGER `sponsor_matches_account_type_insert` BEFORE INSERT ON `sponsor` FOR EACH ROW
BEGIN
  IF (SELECT `account_type` FROM `user_account` WHERE `account_id` = NEW.`account_id`) <> 'sponsor' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account''s account_type is not sponsor';
  END IF;
END;--> statement-breakpoint
DROP TRIGGER IF EXISTS `sponsor_matches_account_type_update`;--> statement-breakpoint
CREATE TRIGGER `sponsor_matches_account_type_update` BEFORE UPDATE ON `sponsor` FOR EACH ROW
BEGIN
  IF (SELECT `account_type` FROM `user_account` WHERE `account_id` = NEW.`account_id`) <> 'sponsor' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account''s account_type is not sponsor';
  END IF;
END;--> statement-breakpoint
-- An account's type can't change while it still has a role record of the old type.
DROP TRIGGER IF EXISTS `account_type_locked_by_role`;--> statement-breakpoint
CREATE TRIGGER `account_type_locked_by_role` BEFORE UPDATE ON `user_account` FOR EACH ROW
BEGIN
  IF NEW.`account_type` <> OLD.`account_type` AND (
       EXISTS (SELECT 1 FROM `competitor` WHERE `account_id` = OLD.`account_id`)
    OR EXISTS (SELECT 1 FROM `judge`      WHERE `account_id` = OLD.`account_id`)
    OR EXISTS (SELECT 1 FROM `organizer`  WHERE `account_id` = OLD.`account_id`)
    OR EXISTS (SELECT 1 FROM `sponsor`    WHERE `account_id` = OLD.`account_id`)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Remove the account''s role record before changing its account_type';
  END IF;
END;
