CREATE TABLE "slack_channels" (
	"id" varchar(50) PRIMARY KEY NOT NULL,
	"name" varchar(255),
	"is_channel" boolean,
	"is_group" boolean,
	"is_im" boolean,
	"is_mpim" boolean,
	"is_private" boolean,
	"is_archived" boolean,
	"user_id" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
