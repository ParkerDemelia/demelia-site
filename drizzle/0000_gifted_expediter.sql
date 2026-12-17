CREATE TABLE "emails" (
	"id" serial PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"resend_broadcast_id" text,
	"post_id" integer,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "episodes" (
	"id" serial PRIMARY KEY NOT NULL,
	"blob_path" text NOT NULL,
	"title" text NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"notes" text,
	"transcript" text,
	"summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "episodes_blob_path_unique" UNIQUE("blob_path")
);
--> statement-breakpoint
CREATE TABLE "login_tokens" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"slug" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"subtitle" text,
	"body_html" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"series" text,
	"labels" text[] DEFAULT '{}'::text[] NOT NULL,
	"cover" text,
	"spine" jsonb,
	"parent_id" integer,
	"substack_url" text
);
--> statement-breakpoint
CREATE UNIQUE INDEX "posts_kind_slug" ON "posts" USING btree ("kind","slug");--> statement-breakpoint
CREATE INDEX "posts_status_published" ON "posts" USING btree ("status","published_at");