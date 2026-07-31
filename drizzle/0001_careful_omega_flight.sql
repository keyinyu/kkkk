CREATE TABLE `record_deletions` (
	`id` text NOT NULL,
	`owner` text NOT NULL,
	`deleted_at` text NOT NULL,
	PRIMARY KEY(`id`, `owner`)
);
--> statement-breakpoint
CREATE TABLE `record_details` (
	`id` text NOT NULL,
	`owner` text NOT NULL,
	`details_json` text DEFAULT '{}' NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`id`, `owner`)
);
