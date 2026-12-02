CREATE TABLE `ingredient_shop_sections` (
	`ingredient_id` int NOT NULL,
	`shop_id` int NOT NULL,
	`section_id` int NOT NULL,
	CONSTRAINT `ingredient_shop_sections_ingredient_id_shop_id_pk` PRIMARY KEY(`ingredient_id`,`shop_id`)
);
--> statement-breakpoint
CREATE TABLE `shop_sections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_id` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`position` int NOT NULL,
	CONSTRAINT `shop_sections_id` PRIMARY KEY(`id`),
	CONSTRAINT `shop_sections_shop_name_unique` UNIQUE(`shop_id`,`name`)
);
--> statement-breakpoint
CREATE TABLE `shops` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `shops_id` PRIMARY KEY(`id`),
	CONSTRAINT `shops_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
ALTER TABLE `ingredient_shop_sections` ADD CONSTRAINT `ingredient_shop_sections_ingredient_id_ingredients_id_fk` FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ingredient_shop_sections` ADD CONSTRAINT `ingredient_shop_sections_shop_id_shops_id_fk` FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ingredient_shop_sections` ADD CONSTRAINT `ingredient_shop_sections_section_id_shop_sections_id_fk` FOREIGN KEY (`section_id`) REFERENCES `shop_sections`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `shop_sections` ADD CONSTRAINT `shop_sections_shop_id_shops_id_fk` FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON DELETE cascade ON UPDATE no action;