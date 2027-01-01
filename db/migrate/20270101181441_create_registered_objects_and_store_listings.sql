CREATE TABLE `store_listings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`object_id` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`tagline` text NOT NULL,
	`currency` text NOT NULL,
	`accent_color` text NOT NULL,
	`product_count` integer DEFAULT 0 NOT NULL,
	`sample_patterns` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `store_listings_object_id_unique` ON `store_listings` (`object_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `store_listings_slug_unique` ON `store_listings` (`slug`);
--> statement-breakpoint
CREATE TABLE `registered_objects` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`object_class` text NOT NULL,
	`uuid` text NOT NULL,
	`lookup` text NOT NULL,
	`lookup_key` text NOT NULL,
	`state` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `registered_objects_uuid_unique` ON `registered_objects` (`uuid`);
--> statement-breakpoint
CREATE UNIQUE INDEX `registered_objects_lookup_key_unique` ON `registered_objects` (`lookup_key`);
