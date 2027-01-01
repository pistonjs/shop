CREATE UNIQUE INDEX `cart_items_cart_id_product_id_unique` ON `cart_items` (`cart_id`, `product_id`);
--> statement-breakpoint
CREATE TRIGGER `products_non_negative_stock_update`
BEFORE UPDATE ON `products`
FOR EACH ROW
WHEN NEW.stock < 0
BEGIN
  SELECT RAISE(ABORT, 'Insufficient stock');
END;
