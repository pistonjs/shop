CREATE TABLE `products` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`store_id` integer NOT NULL,
	`category_id` integer,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text NOT NULL,
	`price` integer NOT NULL,
	`stock` integer NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`pattern_motif` text DEFAULT 'quarrel' NOT NULL,
	`pattern_color1` text NOT NULL,
	`pattern_color2` text NOT NULL,
	`pattern_color3` text,
	`pattern_color4` text,
	`pattern_scale` integer DEFAULT 64 NOT NULL,
	`pattern_rotation` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `products_store_id_index` ON `products` (`store_id`);
--> statement-breakpoint
CREATE INDEX `products_category_id_index` ON `products` (`category_id`);
