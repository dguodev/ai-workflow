CREATE TABLE "messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"thread_id" integer,
	"channel_id" varchar(50) NOT NULL,
	"ts" varchar(50) NOT NULL,
	"thread_ts" varchar(50),
	"user_id" varchar(50),
	"text" text,
	"type" varchar(50),
	"reply_count" integer,
	"reactions" jsonb,
	"files" jsonb,
	"raw_payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "threads" (
	"id" serial PRIMARY KEY NOT NULL,
	"channel_id" varchar(50) NOT NULL,
	"thread_ts" varchar(50) NOT NULL,
	"parent_message_ts" varchar(50),
	"reply_count" integer,
	"participant_count" integer,
	"unread_count" integer,
	"last_read_ts" varchar(50),
	"raw_payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_thread_id_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "messages_channel_ts_idx" ON "messages" USING btree ("channel_id","ts");--> statement-breakpoint
CREATE UNIQUE INDEX "messages_thread_ts_idx" ON "messages" USING btree ("thread_id","ts");--> statement-breakpoint
CREATE UNIQUE INDEX "threads_channel_thread_ts_idx" ON "threads" USING btree ("channel_id","thread_ts");