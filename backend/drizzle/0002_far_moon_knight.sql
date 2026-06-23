CREATE TABLE "slack_users" (
	"id" varchar(50) PRIMARY KEY NOT NULL,
	"name" varchar(255),
	"real_name" varchar(255),
	"email" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
