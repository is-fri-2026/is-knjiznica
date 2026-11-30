CREATE TYPE "agent_step_kind" AS ENUM('user_message', 'model_message', 'tool_call', 'plan');--> statement-breakpoint
CREATE TYPE "agent_step_status" AS ENUM('ok', 'failed', 'pending_confirmation', 'confirmed', 'rejected');--> statement-breakpoint
CREATE TYPE "copy_status" AS ENUM('available', 'on_loan', 'on_hold', 'lost', 'withdrawn');--> statement-breakpoint
CREATE TYPE "library_role" AS ENUM('member', 'curator', 'admin');--> statement-breakpoint
CREATE TYPE "membership_status" AS ENUM('active', 'blocked');--> statement-breakpoint
CREATE TYPE "notification_kind" AS ENUM('reservation_ready', 'reservation_expired', 'loan_due_soon', 'loan_overdue');--> statement-breakpoint
CREATE TYPE "reservation_status" AS ENUM('waiting', 'ready', 'fulfilled', 'cancelled', 'expired');--> statement-breakpoint
CREATE TABLE "agent_steps" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "agent_steps_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"conversation_id" uuid NOT NULL,
	"user_id" integer NOT NULL,
	"library_id" integer,
	"step" integer NOT NULL,
	"kind" "agent_step_kind" NOT NULL,
	"status" "agent_step_status" DEFAULT 'ok'::"agent_step_status" NOT NULL,
	"tool_name" text,
	"content" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_steps_conversation_step_unique" UNIQUE("conversation_id","step"),
	CONSTRAINT "agent_steps_step_positive" CHECK ("step" > 0),
	CONSTRAINT "agent_steps_tool_name" CHECK (("kind" = 'tool_call') = ("tool_name" is not null)),
	CONSTRAINT "agent_steps_confirmation_only_for_plans" CHECK ("kind" = 'plan' or "status" in ('ok', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "books" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "books_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"library_id" integer NOT NULL,
	"isbn" text,
	"title" text NOT NULL,
	"authors" text NOT NULL,
	"genre" text,
	"language" text,
	"published_year" integer,
	"description" text,
	"cover_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "books_library_isbn_unique" UNIQUE("library_id","isbn"),
	CONSTRAINT "books_id_library_unique" UNIQUE("id","library_id"),
	CONSTRAINT "books_isbn_format" CHECK ("isbn" ~ '^([0-9]{9}[0-9X]|[0-9]{13})$'),
	CONSTRAINT "books_title_not_blank" CHECK (length(trim("title")) > 0),
	CONSTRAINT "books_language_format" CHECK ("language" ~ '^[a-z]{2}$'),
	CONSTRAINT "books_published_year_range" CHECK ("published_year" between 0 and 3000)
);
--> statement-breakpoint
CREATE TABLE "copies" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "copies_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"book_id" integer NOT NULL,
	"library_id" integer NOT NULL,
	"label" text NOT NULL,
	"status" "copy_status" DEFAULT 'available'::"copy_status" NOT NULL,
	"note" text,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "copies_library_label_unique" UNIQUE("library_id","label"),
	CONSTRAINT "copies_id_library_unique" UNIQUE("id","library_id"),
	CONSTRAINT "copies_label_not_blank" CHECK (length(trim("label")) > 0)
);
--> statement-breakpoint
CREATE TABLE "libraries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "libraries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"slug" text NOT NULL UNIQUE,
	"description" text,
	"loan_days" integer DEFAULT 21 NOT NULL,
	"max_loans" integer DEFAULT 3 NOT NULL,
	"max_renewals" integer DEFAULT 2 NOT NULL,
	"hold_days" integer DEFAULT 3 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "libraries_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "libraries_name_not_blank" CHECK (length(trim("name")) > 0),
	CONSTRAINT "libraries_loan_days_positive" CHECK ("loan_days" > 0),
	CONSTRAINT "libraries_max_loans_positive" CHECK ("max_loans" > 0),
	CONSTRAINT "libraries_max_renewals_non_negative" CHECK ("max_renewals" >= 0),
	CONSTRAINT "libraries_hold_days_positive" CHECK ("hold_days" > 0)
);
--> statement-breakpoint
CREATE TABLE "loans" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "loans_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"library_id" integer NOT NULL,
	"copy_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"checked_out_by" integer,
	"checked_out_at" timestamp with time zone DEFAULT now() NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"returned_at" timestamp with time zone,
	"returned_to" integer,
	"renew_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "loans_due_after_checkout" CHECK ("due_at" > "checked_out_at"),
	CONSTRAINT "loans_returned_after_checkout" CHECK ("returned_at" >= "checked_out_at"),
	CONSTRAINT "loans_renew_count_non_negative" CHECK ("renew_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"user_id" integer,
	"library_id" integer,
	"role" "library_role" DEFAULT 'member'::"library_role" NOT NULL,
	"status" "membership_status" DEFAULT 'active'::"membership_status" NOT NULL,
	"blocked_reason" text,
	"blocked_at" timestamp with time zone,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memberships_pkey" PRIMARY KEY("user_id","library_id"),
	CONSTRAINT "memberships_blocked_consistent" CHECK (("status" = 'blocked') = ("blocked_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "notifications_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"library_id" integer NOT NULL,
	"kind" "notification_kind" NOT NULL,
	"loan_id" integer,
	"reservation_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "push_subscriptions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "push_subscriptions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"endpoint" text NOT NULL UNIQUE,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "reservations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"library_id" integer NOT NULL,
	"book_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"copy_id" integer,
	"status" "reservation_status" DEFAULT 'waiting'::"reservation_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_at" timestamp with time zone,
	"ready_until" timestamp with time zone,
	"closed_at" timestamp with time zone,
	CONSTRAINT "reservations_ready_has_copy" CHECK ("status" <> 'ready' or ("copy_id" is not null and "ready_at" is not null and "ready_until" is not null)),
	CONSTRAINT "reservations_waiting_has_no_copy" CHECK ("status" <> 'waiting' or "copy_id" is null),
	CONSTRAINT "reservations_closed_consistent" CHECK (("status" in ('waiting', 'ready')) = ("closed_at" is null))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"email" text NOT NULL UNIQUE,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_lower" CHECK ("email" = lower("email")),
	CONSTRAINT "users_name_not_blank" CHECK (length(trim("name")) > 0)
);
--> statement-breakpoint
CREATE INDEX "agent_steps_user_idx" ON "agent_steps" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "books_search_idx" ON "books" USING gin (to_tsvector('simple', "title" || ' ' || "authors" || ' ' || coalesce("genre", '') || ' ' || coalesce("description", '')));--> statement-breakpoint
CREATE INDEX "books_title_trgm_idx" ON "books" USING gin (lower("title") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "books_authors_trgm_idx" ON "books" USING gin (lower("authors") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "books_library_genre_idx" ON "books" ("library_id","genre");--> statement-breakpoint
CREATE INDEX "copies_book_status_idx" ON "copies" ("book_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "loans_one_active_per_copy" ON "loans" ("copy_id") WHERE "returned_at" is null;--> statement-breakpoint
CREATE INDEX "loans_user_active_idx" ON "loans" ("user_id","library_id") WHERE "returned_at" is null;--> statement-breakpoint
CREATE INDEX "loans_library_due_idx" ON "loans" ("library_id","due_at") WHERE "returned_at" is null;--> statement-breakpoint
CREATE INDEX "loans_copy_idx" ON "loans" ("copy_id","checked_out_at");--> statement-breakpoint
CREATE INDEX "memberships_library_idx" ON "memberships" ("library_id","role");--> statement-breakpoint
CREATE INDEX "notifications_user_unread_idx" ON "notifications" ("user_id","created_at") WHERE "read_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_once_per_loan" ON "notifications" ("kind","loan_id") WHERE "loan_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_once_per_reservation" ON "notifications" ("kind","reservation_id") WHERE "reservation_id" is not null;--> statement-breakpoint
CREATE INDEX "push_subscriptions_user_idx" ON "push_subscriptions" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reservations_one_open_per_member" ON "reservations" ("book_id","user_id") WHERE "status" in ('waiting', 'ready');--> statement-breakpoint
CREATE UNIQUE INDEX "reservations_one_ready_per_copy" ON "reservations" ("copy_id") WHERE "status" = 'ready';--> statement-breakpoint
CREATE INDEX "reservations_queue_idx" ON "reservations" ("book_id","created_at") WHERE "status" = 'waiting';--> statement-breakpoint
CREATE INDEX "reservations_ready_until_idx" ON "reservations" ("ready_until") WHERE "status" = 'ready';--> statement-breakpoint
CREATE INDEX "reservations_user_idx" ON "reservations" ("user_id","status");--> statement-breakpoint
ALTER TABLE "agent_steps" ADD CONSTRAINT "agent_steps_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "agent_steps" ADD CONSTRAINT "agent_steps_library_id_libraries_id_fkey" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "books" ADD CONSTRAINT "books_library_id_libraries_id_fkey" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "copies" ADD CONSTRAINT "copies_book_fk" FOREIGN KEY ("book_id","library_id") REFERENCES "books"("id","library_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "loans" ADD CONSTRAINT "loans_library_id_libraries_id_fkey" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "loans" ADD CONSTRAINT "loans_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "loans" ADD CONSTRAINT "loans_checked_out_by_users_id_fkey" FOREIGN KEY ("checked_out_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "loans" ADD CONSTRAINT "loans_returned_to_users_id_fkey" FOREIGN KEY ("returned_to") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "loans" ADD CONSTRAINT "loans_copy_fk" FOREIGN KEY ("copy_id","library_id") REFERENCES "copies"("id","library_id");--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_library_id_libraries_id_fkey" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_library_id_libraries_id_fkey" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_loan_id_loans_id_fkey" FOREIGN KEY ("loan_id") REFERENCES "loans"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_reservation_id_reservations_id_fkey" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_book_fk" FOREIGN KEY ("book_id","library_id") REFERENCES "books"("id","library_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_copy_fk" FOREIGN KEY ("copy_id","library_id") REFERENCES "copies"("id","library_id");