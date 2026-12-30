CREATE TABLE "artworks" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "artworks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"location_id" integer NOT NULL,
	"owner_museum_id" integer,
	"name" varchar(200) NOT NULL,
	"type" varchar(20) NOT NULL,
	"author" varchar(150) NOT NULL,
	"conservation_status" varchar(30) NOT NULL,
	"creation_year" smallint NOT NULL,
	"display_date" date,
	"is_owned" boolean NOT NULL,
	"insured_value" numeric(12,2) NOT NULL,
	"artistic_movement" varchar(100) NOT NULL,
	CONSTRAINT "pk_artworks" PRIMARY KEY("id"),
	CONSTRAINT "chk_artworks_type" CHECK (type IN ('painting', 'sculpture', 'photography')),
	CONSTRAINT "chk_artworks_creation_year" CHECK (creation_year BETWEEN 1 AND 9999),
	CONSTRAINT "chk_artworks_insured_value" CHECK (insured_value >= 0),
	CONSTRAINT "chk_artworks_ownership" CHECK ((is_owned AND owner_museum_id IS NULL) OR (NOT is_owned AND owner_museum_id IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "exhibitions" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "exhibitions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" varchar(200) NOT NULL,
	"type" varchar(20) NOT NULL,
	"start_date" date,
	"end_date" date,
	"ticket_price" numeric(10,2) NOT NULL,
	CONSTRAINT "pk_exhibitions" PRIMARY KEY("id"),
	CONSTRAINT "chk_exhibitions_type" CHECK (type IN ('permanent', 'temporary')),
	CONSTRAINT "chk_exhibitions_ticket_price" CHECK (ticket_price >= 0),
	CONSTRAINT "chk_exhibitions_dates" CHECK ((type = 'permanent' AND start_date IS NULL AND end_date IS NULL) OR (type = 'temporary' AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date > start_date))
);
--> statement-breakpoint
CREATE TABLE "exhibitions_artworks" (
	"exhibition_id" integer,
	"artwork_id" integer,
	CONSTRAINT "pk_exhibitions_artworks" PRIMARY KEY("exhibition_id","artwork_id")
);
--> statement-breakpoint
CREATE TABLE "external_museums" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "external_museums_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(150) NOT NULL CONSTRAINT "uq_external_museums_name" UNIQUE,
	CONSTRAINT "pk_external_museums" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "guides" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "guides_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL CONSTRAINT "uq_guides_user_id" UNIQUE,
	"names" varchar(100) NOT NULL,
	"surnames" varchar(100) NOT NULL,
	CONSTRAINT "pk_guides" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "guides_languages" (
	"guide_id" integer,
	"language_id" integer,
	CONSTRAINT "pk_guides_languages" PRIMARY KEY("guide_id","language_id")
);
--> statement-breakpoint
CREATE TABLE "languages" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "languages_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"tag" varchar(30) NOT NULL CONSTRAINT "uq_languages_tag" UNIQUE,
	CONSTRAINT "pk_languages" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "loan_agreements" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "loan_agreements_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"external_museum_id" integer NOT NULL,
	"exhibition_id" integer NOT NULL,
	"status" varchar(20) DEFAULT 'requested' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"signed_at" date,
	CONSTRAINT "pk_loan_agreements" PRIMARY KEY("id"),
	CONSTRAINT "uq_loan_agreements_exhibition_museum" UNIQUE("exhibition_id","external_museum_id"),
	CONSTRAINT "chk_loan_agreements_status" CHECK (status IN ('requested', 'approved', 'rejected', 'formalized', 'closed')),
	CONSTRAINT "chk_loan_agreements_dates" CHECK (end_date > start_date),
	CONSTRAINT "chk_loan_agreements_signed" CHECK ((status IN ('formalized', 'closed') AND signed_at IS NOT NULL) OR (status IN ('requested', 'approved', 'rejected') AND signed_at IS NULL))
);
--> statement-breakpoint
CREATE TABLE "loan_items" (
	"loan_agreement_id" integer,
	"artwork_id" integer,
	"status" varchar(20) DEFAULT 'requested' NOT NULL,
	"received_at" timestamp with time zone,
	"returned_at" timestamp with time zone,
	CONSTRAINT "pk_loan_items" PRIMARY KEY("loan_agreement_id","artwork_id"),
	CONSTRAINT "chk_loan_items_status" CHECK (status IN ('requested', 'in_transit', 'received', 'verified', 'returned', 'rejected')),
	CONSTRAINT "chk_loan_items_state_dates" CHECK ((status IN ('requested', 'in_transit', 'rejected') AND received_at IS NULL AND returned_at IS NULL) OR (status IN ('received', 'verified') AND received_at IS NOT NULL AND returned_at IS NULL) OR (status = 'returned' AND received_at IS NOT NULL AND returned_at IS NOT NULL AND returned_at >= received_at))
);
--> statement-breakpoint
CREATE TABLE "locations" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "locations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(100) NOT NULL CONSTRAINT "uq_locations_name" UNIQUE,
	"type" varchar(20) NOT NULL,
	CONSTRAINT "pk_locations" PRIMARY KEY("id"),
	CONSTRAINT "chk_locations_type" CHECK (type IN ('room', 'vault'))
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "roles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(30) NOT NULL CONSTRAINT "uq_roles_code" UNIQUE,
	"name" varchar(60) NOT NULL,
	"description" varchar(200),
	CONSTRAINT "pk_roles" PRIMARY KEY("id"),
	CONSTRAINT "chk_roles_code" CHECK (code IN ('operator', 'curator', 'inventory_manager', 'guide'))
);
--> statement-breakpoint
CREATE TABLE "schedules" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "schedules_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"day" smallint NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	CONSTRAINT "pk_schedules" PRIMARY KEY("id"),
	CONSTRAINT "chk_schedules_day" CHECK (day BETWEEN 1 AND 7),
	CONSTRAINT "chk_schedules_time" CHECK (end_time > start_time)
);
--> statement-breakpoint
CREATE TABLE "ticket_types" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "ticket_types_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"tag" varchar(50) NOT NULL CONSTRAINT "uq_ticket_types_tag" UNIQUE,
	"discount_percentage" numeric(5,2) NOT NULL,
	CONSTRAINT "pk_ticket_types" PRIMARY KEY("id"),
	CONSTRAINT "chk_ticket_types_discount" CHECK (discount_percentage BETWEEN 0 AND 100)
);
--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "tickets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"exhibition_id" integer NOT NULL,
	"ticket_type_id" integer NOT NULL,
	"tour_id" integer,
	"names" varchar(100) NOT NULL,
	"surnames" varchar(100) NOT NULL,
	"unit_price" numeric(10,2) NOT NULL,
	"final_price" numeric(10,2) NOT NULL,
	"purchased_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"visit_date" date NOT NULL,
	CONSTRAINT "pk_tickets" PRIMARY KEY("id"),
	CONSTRAINT "chk_tickets_prices" CHECK (unit_price >= 0 AND final_price >= 0 AND final_price <= unit_price)
);
--> statement-breakpoint
CREATE TABLE "tours" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "tours_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"guide_id" integer NOT NULL,
	"schedule_id" integer NOT NULL,
	"max_capacity" integer NOT NULL,
	CONSTRAINT "pk_tours" PRIMARY KEY("id"),
	CONSTRAINT "uq_tours_guide_schedule" UNIQUE("guide_id","schedule_id"),
	CONSTRAINT "chk_tours_max_capacity" CHECK (max_capacity > 0)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"email" varchar(150) NOT NULL CONSTRAINT "uq_users_email" UNIQUE,
	"password_hash" varchar(255) NOT NULL,
	"full_name" varchar(200) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"last_login_at" timestamp with time zone,
	CONSTRAINT "pk_users" PRIMARY KEY("id"),
	CONSTRAINT "chk_users_email_normalized" CHECK (email = lower(btrim(email)) AND email <> '')
);
--> statement-breakpoint
CREATE TABLE "users_roles" (
	"user_id" integer,
	"role_id" integer,
	"assigned_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "pk_users_roles" PRIMARY KEY("user_id","role_id")
);
--> statement-breakpoint
CREATE INDEX "idx_artworks_location_id" ON "artworks" ("location_id");--> statement-breakpoint
CREATE INDEX "idx_artworks_owner_museum_id" ON "artworks" ("owner_museum_id");--> statement-breakpoint
CREATE INDEX "idx_exhibitions_artworks_artwork_id" ON "exhibitions_artworks" ("artwork_id");--> statement-breakpoint
CREATE INDEX "idx_guides_languages_language_id" ON "guides_languages" ("language_id");--> statement-breakpoint
CREATE INDEX "idx_loan_agreements_external_museum_id" ON "loan_agreements" ("external_museum_id");--> statement-breakpoint
CREATE INDEX "idx_loan_items_artwork_id" ON "loan_items" ("artwork_id");--> statement-breakpoint
CREATE INDEX "idx_tickets_exhibition_id" ON "tickets" ("exhibition_id");--> statement-breakpoint
CREATE INDEX "idx_tickets_ticket_type_id" ON "tickets" ("ticket_type_id");--> statement-breakpoint
CREATE INDEX "idx_tickets_tour_id" ON "tickets" ("tour_id");--> statement-breakpoint
CREATE INDEX "idx_tours_schedule_id" ON "tours" ("schedule_id");--> statement-breakpoint
CREATE INDEX "idx_users_roles_role_id" ON "users_roles" ("role_id");--> statement-breakpoint
ALTER TABLE "artworks" ADD CONSTRAINT "fk_artworks_location" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "artworks" ADD CONSTRAINT "fk_artworks_owner_museum" FOREIGN KEY ("owner_museum_id") REFERENCES "external_museums"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "exhibitions_artworks" ADD CONSTRAINT "fk_exhibitions_artworks_exhibition" FOREIGN KEY ("exhibition_id") REFERENCES "exhibitions"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "exhibitions_artworks" ADD CONSTRAINT "fk_exhibitions_artworks_artwork" FOREIGN KEY ("artwork_id") REFERENCES "artworks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "guides" ADD CONSTRAINT "fk_guides_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "guides_languages" ADD CONSTRAINT "fk_guides_languages_guide" FOREIGN KEY ("guide_id") REFERENCES "guides"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "guides_languages" ADD CONSTRAINT "fk_guides_languages_language" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "loan_agreements" ADD CONSTRAINT "fk_loan_agreements_external_museum" FOREIGN KEY ("external_museum_id") REFERENCES "external_museums"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "loan_agreements" ADD CONSTRAINT "fk_loan_agreements_exhibition" FOREIGN KEY ("exhibition_id") REFERENCES "exhibitions"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "loan_items" ADD CONSTRAINT "fk_loan_items_loan_agreement" FOREIGN KEY ("loan_agreement_id") REFERENCES "loan_agreements"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "loan_items" ADD CONSTRAINT "fk_loan_items_artwork" FOREIGN KEY ("artwork_id") REFERENCES "artworks"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "fk_tickets_exhibition" FOREIGN KEY ("exhibition_id") REFERENCES "exhibitions"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "fk_tickets_ticket_type" FOREIGN KEY ("ticket_type_id") REFERENCES "ticket_types"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "fk_tickets_tour" FOREIGN KEY ("tour_id") REFERENCES "tours"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "tours" ADD CONSTRAINT "fk_tours_guide" FOREIGN KEY ("guide_id") REFERENCES "guides"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "tours" ADD CONSTRAINT "fk_tours_schedule" FOREIGN KEY ("schedule_id") REFERENCES "schedules"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "users_roles" ADD CONSTRAINT "fk_users_roles_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "users_roles" ADD CONSTRAINT "fk_users_roles_role" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT;