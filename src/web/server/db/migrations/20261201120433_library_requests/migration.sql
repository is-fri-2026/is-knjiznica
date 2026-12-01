CREATE TYPE "library_request_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "library_requests" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "library_requests_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"reason" text NOT NULL,
	"loan_days" integer DEFAULT 21 NOT NULL,
	"max_loans" integer DEFAULT 3 NOT NULL,
	"max_renewals" integer DEFAULT 2 NOT NULL,
	"hold_days" integer DEFAULT 3 NOT NULL,
	"status" "library_request_status" DEFAULT 'pending'::"library_request_status" NOT NULL,
	"decision_note" text,
	"reviewed_by" integer,
	"reviewed_at" timestamp with time zone,
	"library_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_requests_name_not_blank" CHECK (length(trim("name")) > 0),
	CONSTRAINT "library_requests_reason_not_blank" CHECK (length(trim("reason")) > 0),
	CONSTRAINT "library_requests_reviewed_consistent" CHECK (("status" = 'pending') = ("reviewed_at" is null)),
	CONSTRAINT "library_requests_loan_days_positive" CHECK ("loan_days" > 0),
	CONSTRAINT "library_requests_max_loans_positive" CHECK ("max_loans" > 0),
	CONSTRAINT "library_requests_max_renewals_non_negative" CHECK ("max_renewals" >= 0),
	CONSTRAINT "library_requests_hold_days_positive" CHECK ("hold_days" > 0)
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_site_admin" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "library_requests_status_idx" ON "library_requests" ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "library_requests_one_pending_per_user" ON "library_requests" ("user_id") WHERE "status" = 'pending';--> statement-breakpoint
ALTER TABLE "library_requests" ADD CONSTRAINT "library_requests_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "library_requests" ADD CONSTRAINT "library_requests_reviewed_by_users_id_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "library_requests" ADD CONSTRAINT "library_requests_library_id_libraries_id_fkey" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE SET NULL;