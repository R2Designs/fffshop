CREATE TABLE "price_snapshots" (
	"product_id" text NOT NULL,
	"checked_at" timestamp with time zone NOT NULL,
	"price" integer NOT NULL,
	"mrp" integer,
	CONSTRAINT "price_snapshots_product_id_checked_at_pk" PRIMARY KEY("product_id","checked_at")
);
--> statement-breakpoint
CREATE TABLE "price_watches" (
	"user_id" text NOT NULL,
	"product_id" text NOT NULL,
	"target_price" integer,
	"min_drop_pct" integer,
	"last_notified_price" integer,
	"last_notified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_watches_user_id_product_id_pk" PRIMARY KEY("user_id","product_id")
);
--> statement-breakpoint
ALTER TABLE "price_watches" ADD CONSTRAINT "price_watches_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_watches" ADD CONSTRAINT "price_watches_wishlist_item_fk" FOREIGN KEY ("user_id","product_id") REFERENCES "public"."wishlist_items"("user_id","product_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "price_watches_product_id_idx" ON "price_watches" USING btree ("product_id");