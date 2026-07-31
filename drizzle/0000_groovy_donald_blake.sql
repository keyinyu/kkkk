CREATE TABLE `experts` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`hospital` text NOT NULL,
	`department` text NOT NULL,
	`title` text NOT NULL,
	`tag` text NOT NULL,
	`focus` text NOT NULL,
	`visits` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `records` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`kind` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`expert` text NOT NULL,
	`hospital` text NOT NULL,
	`department` text NOT NULL,
	`title` text NOT NULL,
	`goal` text NOT NULL,
	`content` text NOT NULL,
	`insight` text NOT NULL,
	`insight_tag` text NOT NULL,
	`visit_no` integer DEFAULT 1 NOT NULL,
	`duration` text NOT NULL,
	`audio_key` text,
	`transcript_status` text DEFAULT 'not_required' NOT NULL,
	`created_at` text NOT NULL
);
