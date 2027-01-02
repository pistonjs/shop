PRAGMA defer_foreign_keys = true;
--> statement-breakpoint
CREATE TABLE `store_listings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`object_id` text NOT NULL,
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
--> statement-breakpoint
DROP TABLE `cart_items`;
--> statement-breakpoint
DROP TABLE `order_items`;
--> statement-breakpoint
DROP TABLE `orders`;
--> statement-breakpoint
DROP TABLE `carts`;
--> statement-breakpoint
DROP TABLE `products`;
--> statement-breakpoint
DROP TABLE `categories`;
--> statement-breakpoint
DROP TABLE `stores`;
