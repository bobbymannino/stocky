CREATE TABLE "table_sort" (
	"user_id" text NOT NULL,
	"table_id" text NOT NULL,
	"column" text NOT NULL,
	"direction" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "table_sort_user_id_table_id_pk" PRIMARY KEY("user_id","table_id")
);
--> statement-breakpoint
ALTER TABLE "table_sort" ADD CONSTRAINT "table_sort_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;