CREATE TABLE `invitations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`object_id` text NOT NULL,
	`email` text NOT NULL,
	`accepted_at` integer,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`object_id`) REFERENCES `registered_objects`(`uuid`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`object_id` text NOT NULL,
	`role` text NOT NULL CHECK (role IN ('owner', 'staff')),
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`object_id`) REFERENCES `registered_objects`(`uuid`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `memberships_user_id_index` ON `memberships` (`user_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX memberships_user_store_unique ON memberships (user_id, object_id);
--> statement-breakpoint
CREATE UNIQUE INDEX memberships_store_owner_unique ON memberships (object_id) WHERE role = 'owner';
--> statement-breakpoint
CREATE INDEX memberships_store_index ON memberships (object_id);
--> statement-breakpoint
CREATE INDEX invitations_store_index ON invitations (object_id, accepted_at, expires_at);
--> statement-breakpoint
CREATE TRIGGER memberships_owner_limit
BEFORE INSERT ON memberships
WHEN NEW.role = 'owner' AND (
  SELECT count(*) FROM memberships WHERE user_id = NEW.user_id AND role = 'owner'
) >= 3
BEGIN
  SELECT RAISE(ABORT, 'Shop owner limit');
END;
--> statement-breakpoint
CREATE TRIGGER memberships_owner_limit_on_update
BEFORE UPDATE OF user_id, role ON memberships
WHEN NEW.role = 'owner' AND (OLD.role <> 'owner' OR OLD.user_id <> NEW.user_id) AND (
  SELECT count(*) FROM memberships WHERE user_id = NEW.user_id AND role = 'owner'
) >= 3
BEGIN
  SELECT RAISE(ABORT, 'Shop owner limit');
END;
--> statement-breakpoint
CREATE UNIQUE INDEX invitations_pending_email_unique ON invitations (object_id, email) WHERE accepted_at IS NULL;
