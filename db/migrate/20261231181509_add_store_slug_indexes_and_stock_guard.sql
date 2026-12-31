CREATE UNIQUE INDEX `categories_store_id_slug_unique` ON `categories` (`store_id`, `slug`);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_store_id_slug_unique` ON `products` (`store_id`, `slug`);
--> statement-breakpoint
CREATE UNIQUE INDEX `cart_items_cart_id_product_id_unique` ON `cart_items` (`cart_id`, `product_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_store_id_order_number_unique` ON `orders` (`store_id`, `order_number`);
--> statement-breakpoint
CREATE TRIGGER `products_non_negative_stock_insert`
BEFORE INSERT ON `products`
FOR EACH ROW
WHEN NEW.stock < 0
BEGIN
  SELECT RAISE(ABORT, 'Insufficient stock');
END;
--> statement-breakpoint
CREATE TRIGGER `products_non_negative_stock_update`
BEFORE UPDATE ON `products`
FOR EACH ROW
WHEN NEW.stock < 0
BEGIN
  SELECT RAISE(ABORT, 'Insufficient stock');
END;
