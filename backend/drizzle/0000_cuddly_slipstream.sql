CREATE TABLE "slack_activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" varchar(255) NOT NULL,
	"type" varchar(100) NOT NULL,
	"is_unread" boolean DEFAULT true NOT NULL,
	"feed_ts" varchar(50) NOT NULL,
	"channel_id" varchar(50),
	"thread_ts" varchar(50),
	"message_ts" varchar(50),
	"author_user_id" varchar(50),
	"reaction" varchar(100),
	"unread_count" integer,
	"raw_payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "slack_activities_key_unique" UNIQUE("key")
);
