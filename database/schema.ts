import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  time,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

export const roles = pgTable(
  "roles",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    code: varchar("code", { length: 30 }).notNull(),
    name: varchar("name", { length: 60 }).notNull(),
    description: varchar("description", { length: 200 }),
  },
  (t) => [
    primaryKey({ name: "pk_roles", columns: [t.id] }),
    unique("uq_roles_code").on(t.code),
    check(
      "chk_roles_code",
      sql`code IN ('operator', 'curator', 'inventory_manager', 'guide')`,
    ),
  ],
);

export const users = pgTable(
  "users",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    email: varchar("email", { length: 150 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    fullName: varchar("full_name", { length: 200 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ name: "pk_users", columns: [t.id] }),
    unique("uq_users_email").on(t.email),
    check(
      "chk_users_email_normalized",
      sql`email = lower(btrim(email)) AND email <> ''`,
    ),
  ],
);

export const usersRoles = pgTable(
  "users_roles",
  {
    userId: integer("user_id").notNull(),
    roleId: integer("role_id").notNull(),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => [
    primaryKey({ name: "pk_users_roles", columns: [t.userId, t.roleId] }),
    foreignKey({
      name: "fk_users_roles_user",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_users_roles_role",
      columns: [t.roleId],
      foreignColumns: [roles.id],
    }).onDelete("restrict"),
    index("idx_users_roles_role_id").on(t.roleId),
  ],
);

export const locations = pgTable(
  "locations",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 100 }).notNull(),
    type: varchar("type", { length: 20 }).notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_locations", columns: [t.id] }),
    unique("uq_locations_name").on(t.name),
    check("chk_locations_type", sql`type IN ('room', 'vault')`),
  ],
);

export const externalMuseums = pgTable(
  "external_museums",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 150 }).notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_external_museums", columns: [t.id] }),
    unique("uq_external_museums_name").on(t.name),
  ],
);

export const artworks = pgTable(
  "artworks",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    locationId: integer("location_id").notNull(),
    ownerMuseumId: integer("owner_museum_id"),
    name: varchar("name", { length: 200 }).notNull(),
    type: varchar("type", { length: 20 }).notNull(),
    author: varchar("author", { length: 150 }).notNull(),
    conservationStatus: varchar("conservation_status", { length: 30 }).notNull(),
    creationYear: smallint("creation_year").notNull(),
    displayDate: date("display_date"),
    isOwned: boolean("is_owned").notNull(),
    insuredValue: numeric("insured_value", { precision: 12, scale: 2 }).notNull(),
    artisticMovement: varchar("artistic_movement", { length: 100 }).notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_artworks", columns: [t.id] }),
    foreignKey({
      name: "fk_artworks_location",
      columns: [t.locationId],
      foreignColumns: [locations.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_artworks_owner_museum",
      columns: [t.ownerMuseumId],
      foreignColumns: [externalMuseums.id],
    }).onDelete("restrict"),
    check(
      "chk_artworks_type",
      sql`type IN ('painting', 'sculpture', 'photography')`,
    ),
    check(
      "chk_artworks_creation_year",
      sql`creation_year BETWEEN 1 AND 9999`,
    ),
    check("chk_artworks_insured_value", sql`insured_value >= 0`),
    check(
      "chk_artworks_ownership",
      sql`(is_owned AND owner_museum_id IS NULL) OR (NOT is_owned AND owner_museum_id IS NOT NULL)`,
    ),
    index("idx_artworks_location_id").on(t.locationId),
    index("idx_artworks_owner_museum_id").on(t.ownerMuseumId),
  ],
);

export const exhibitions = pgTable(
  "exhibitions",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    title: varchar("title", { length: 200 }).notNull(),
    type: varchar("type", { length: 20 }).notNull(),
    startDate: date("start_date"),
    endDate: date("end_date"),
    ticketPrice: numeric("ticket_price", { precision: 10, scale: 2 }).notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_exhibitions", columns: [t.id] }),
    check(
      "chk_exhibitions_type",
      sql`type IN ('permanent', 'temporary')`,
    ),
    check("chk_exhibitions_ticket_price", sql`ticket_price >= 0`),
    check(
      "chk_exhibitions_dates",
      sql`(type = 'permanent' AND start_date IS NULL AND end_date IS NULL) OR (type = 'temporary' AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date > start_date)`,
    ),
  ],
);

export const ticketTypes = pgTable(
  "ticket_types",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    tag: varchar("tag", { length: 50 }).notNull(),
    discountPercentage: numeric("discount_percentage", {
      precision: 5,
      scale: 2,
    }).notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_ticket_types", columns: [t.id] }),
    unique("uq_ticket_types_tag").on(t.tag),
    check(
      "chk_ticket_types_discount",
      sql`discount_percentage BETWEEN 0 AND 100`,
    ),
  ],
);

export const guides = pgTable(
  "guides",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    userId: integer("user_id").notNull(),
    names: varchar("names", { length: 100 }).notNull(),
    surnames: varchar("surnames", { length: 100 }).notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_guides", columns: [t.id] }),
    unique("uq_guides_user_id").on(t.userId),
    foreignKey({
      name: "fk_guides_user",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("restrict"),
  ],
);

export const schedules = pgTable(
  "schedules",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    day: smallint("day").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_schedules", columns: [t.id] }),
    check("chk_schedules_day", sql`day BETWEEN 1 AND 7`),
    check("chk_schedules_time", sql`end_time > start_time`),
  ],
);

export const languages = pgTable(
  "languages",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    tag: varchar("tag", { length: 30 }).notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_languages", columns: [t.id] }),
    unique("uq_languages_tag").on(t.tag),
  ],
);

export const tours = pgTable(
  "tours",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    guideId: integer("guide_id").notNull(),
    scheduleId: integer("schedule_id").notNull(),
    maxCapacity: integer("max_capacity").notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_tours", columns: [t.id] }),
    unique("uq_tours_guide_schedule").on(t.guideId, t.scheduleId),
    foreignKey({
      name: "fk_tours_guide",
      columns: [t.guideId],
      foreignColumns: [guides.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_tours_schedule",
      columns: [t.scheduleId],
      foreignColumns: [schedules.id],
    }).onDelete("restrict"),
    check("chk_tours_max_capacity", sql`max_capacity > 0`),
    index("idx_tours_schedule_id").on(t.scheduleId),
  ],
);

export const tickets = pgTable(
  "tickets",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    exhibitionId: integer("exhibition_id").notNull(),
    ticketTypeId: integer("ticket_type_id").notNull(),
    tourId: integer("tour_id"),
    names: varchar("names", { length: 100 }).notNull(),
    surnames: varchar("surnames", { length: 100 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
    finalPrice: numeric("final_price", { precision: 10, scale: 2 }).notNull(),
    purchasedAt: timestamp("purchased_at", { withTimezone: true })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    visitDate: date("visit_date").notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_tickets", columns: [t.id] }),
    foreignKey({
      name: "fk_tickets_exhibition",
      columns: [t.exhibitionId],
      foreignColumns: [exhibitions.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_tickets_ticket_type",
      columns: [t.ticketTypeId],
      foreignColumns: [ticketTypes.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_tickets_tour",
      columns: [t.tourId],
      foreignColumns: [tours.id],
    }).onDelete("restrict"),
    check(
      "chk_tickets_prices",
      sql`unit_price >= 0 AND final_price >= 0 AND final_price <= unit_price`,
    ),
    index("idx_tickets_exhibition_id").on(t.exhibitionId),
    index("idx_tickets_ticket_type_id").on(t.ticketTypeId),
    index("idx_tickets_tour_id").on(t.tourId),
  ],
);

export const exhibitionsArtworks = pgTable(
  "exhibitions_artworks",
  {
    exhibitionId: integer("exhibition_id").notNull(),
    artworkId: integer("artwork_id").notNull(),
  },
  (t) => [
    primaryKey({
      name: "pk_exhibitions_artworks",
      columns: [t.exhibitionId, t.artworkId],
    }),
    foreignKey({
      name: "fk_exhibitions_artworks_exhibition",
      columns: [t.exhibitionId],
      foreignColumns: [exhibitions.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_exhibitions_artworks_artwork",
      columns: [t.artworkId],
      foreignColumns: [artworks.id],
    }).onDelete("cascade"),
    index("idx_exhibitions_artworks_artwork_id").on(t.artworkId),
  ],
);

export const guidesLanguages = pgTable(
  "guides_languages",
  {
    guideId: integer("guide_id").notNull(),
    languageId: integer("language_id").notNull(),
  },
  (t) => [
    primaryKey({
      name: "pk_guides_languages",
      columns: [t.guideId, t.languageId],
    }),
    foreignKey({
      name: "fk_guides_languages_guide",
      columns: [t.guideId],
      foreignColumns: [guides.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_guides_languages_language",
      columns: [t.languageId],
      foreignColumns: [languages.id],
    }).onDelete("cascade"),
    index("idx_guides_languages_language_id").on(t.languageId),
  ],
);

export const loanAgreements = pgTable(
  "loan_agreements",
  {
    id: integer("id").generatedAlwaysAsIdentity(),
    externalMuseumId: integer("external_museum_id").notNull(),
    exhibitionId: integer("exhibition_id").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("requested"),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    signedAt: date("signed_at"),
  },
  (t) => [
    primaryKey({ name: "pk_loan_agreements", columns: [t.id] }),
    unique("uq_loan_agreements_exhibition_museum").on(
      t.exhibitionId,
      t.externalMuseumId,
    ),
    foreignKey({
      name: "fk_loan_agreements_external_museum",
      columns: [t.externalMuseumId],
      foreignColumns: [externalMuseums.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_loan_agreements_exhibition",
      columns: [t.exhibitionId],
      foreignColumns: [exhibitions.id],
    }).onDelete("restrict"),
    check(
      "chk_loan_agreements_status",
      sql`status IN ('requested', 'approved', 'rejected', 'formalized', 'closed')`,
    ),
    check("chk_loan_agreements_dates", sql`end_date > start_date`),
    check(
      "chk_loan_agreements_signed",
      sql`(status IN ('formalized', 'closed') AND signed_at IS NOT NULL) OR (status IN ('requested', 'approved', 'rejected') AND signed_at IS NULL)`,
    ),
    index("idx_loan_agreements_external_museum_id").on(t.externalMuseumId),
  ],
);

export const loanItems = pgTable(
  "loan_items",
  {
    loanAgreementId: integer("loan_agreement_id").notNull(),
    artworkId: integer("artwork_id").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("requested"),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    returnedAt: timestamp("returned_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({
      name: "pk_loan_items",
      columns: [t.loanAgreementId, t.artworkId],
    }),
    foreignKey({
      name: "fk_loan_items_loan_agreement",
      columns: [t.loanAgreementId],
      foreignColumns: [loanAgreements.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_loan_items_artwork",
      columns: [t.artworkId],
      foreignColumns: [artworks.id],
    }).onDelete("restrict"),
    check(
      "chk_loan_items_status",
      sql`status IN ('requested', 'in_transit', 'received', 'verified', 'returned', 'rejected')`,
    ),
    check(
      "chk_loan_items_state_dates",
      sql`(status IN ('requested', 'in_transit', 'rejected') AND received_at IS NULL AND returned_at IS NULL) OR (status IN ('received', 'verified') AND received_at IS NOT NULL AND returned_at IS NULL) OR (status = 'returned' AND received_at IS NOT NULL AND returned_at IS NOT NULL AND returned_at >= received_at)`,
    ),
    index("idx_loan_items_artwork_id").on(t.artworkId),
  ],
);
