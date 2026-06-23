CREATE TABLE "pull_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"repo" varchar(100) NOT NULL,
	"number" integer NOT NULL,
	"title" varchar(500),
	"url" varchar(500),
	"author_login" varchar(100),
	"author_name" varchar(255),
	"state" varchar(20),
	"labels" jsonb,
	"base_ref_name" varchar(200),
	"head_ref_name" varchar(200),
	"opened_at" timestamp with time zone,
	"github_updated_at" timestamp with time zone,
	"raw_payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "pull_requests_repo_number_idx" ON "pull_requests" USING btree ("repo","number");