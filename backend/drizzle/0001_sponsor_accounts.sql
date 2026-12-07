-- Sponsors become user accounts: sponsor is now a role subtype of user_account,
-- keyed by account_id like competitor, organizer and judge. Existing rows are kept:
-- each sponsor gets an account for its contact, and judge.sponsor_id / prize.sponsor_id
-- are repointed at that account. Re-seed afterwards for realistic contact names.
ALTER TABLE `judge` DROP FOREIGN KEY `judge_sponsor_id_sponsor_sponsor_id_fk`;
--> statement-breakpoint
ALTER TABLE `prize` DROP FOREIGN KEY `prize_sponsor_id_sponsor_sponsor_id_fk`;
--> statement-breakpoint
ALTER TABLE `sponsor` ADD `account_id` int NULL FIRST;
--> statement-breakpoint
INSERT INTO `user_account` (`username`, `email`, `password_hash`, `first_name`, `last_name`)
SELECT CONCAT('sponsor', s.`sponsor_id`),
       CASE
         WHEN s.`contact_email` IS NULL
           OR (SELECT COUNT(*) FROM `sponsor` s2 WHERE s2.`contact_email` = s.`contact_email`) > 1
           OR EXISTS (SELECT 1 FROM `user_account` u WHERE u.`email` = s.`contact_email`)
         THEN CONCAT('sponsor', s.`sponsor_id`, '@example.com')
         ELSE s.`contact_email`
       END,
       '$2b$10$seedseedseedseedseedseOq8mR0yq3Vt1Hk2QmT5x9cJ7bN4aW6e',
       'Sponsor',
       LEFT(s.`company_name`, 100)
FROM `sponsor` s
ORDER BY s.`sponsor_id`;
--> statement-breakpoint
UPDATE `sponsor` s JOIN `user_account` u ON u.`username` = CONCAT('sponsor', s.`sponsor_id`)
SET s.`account_id` = u.`account_id`;
--> statement-breakpoint
UPDATE `judge` j JOIN `sponsor` s ON s.`sponsor_id` = j.`sponsor_id`
SET j.`sponsor_id` = s.`account_id`;
--> statement-breakpoint
UPDATE `prize` p JOIN `sponsor` s ON s.`sponsor_id` = p.`sponsor_id`
SET p.`sponsor_id` = s.`account_id`;
--> statement-breakpoint
ALTER TABLE `sponsor` MODIFY `sponsor_id` int NOT NULL;
--> statement-breakpoint
ALTER TABLE `sponsor` DROP PRIMARY KEY;
--> statement-breakpoint
ALTER TABLE `sponsor` DROP COLUMN `sponsor_id`, DROP COLUMN `contact_email`;
--> statement-breakpoint
ALTER TABLE `sponsor` MODIFY `account_id` int NOT NULL;
--> statement-breakpoint
ALTER TABLE `sponsor` ADD CONSTRAINT `sponsor_account_id` PRIMARY KEY(`account_id`);
--> statement-breakpoint
ALTER TABLE `sponsor` ADD CONSTRAINT `sponsor_account_id_user_account_account_id_fk` FOREIGN KEY (`account_id`) REFERENCES `user_account`(`account_id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `judge` ADD CONSTRAINT `judge_sponsor_id_sponsor_account_id_fk` FOREIGN KEY (`sponsor_id`) REFERENCES `sponsor`(`account_id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `prize` ADD CONSTRAINT `prize_sponsor_id_sponsor_account_id_fk` FOREIGN KEY (`sponsor_id`) REFERENCES `sponsor`(`account_id`) ON DELETE no action ON UPDATE no action;
