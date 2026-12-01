CREATE TABLE "membership_requests" (
	"user_id" integer,
	"library_id" integer,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "membership_requests_pkey" PRIMARY KEY("user_id","library_id")
);
--> statement-breakpoint
CREATE INDEX "membership_requests_library_idx" ON "membership_requests" ("library_id","requested_at");--> statement-breakpoint
ALTER TABLE "membership_requests" ADD CONSTRAINT "membership_requests_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "membership_requests" ADD CONSTRAINT "membership_requests_library_id_libraries_id_fkey" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE CASCADE;