import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "./schema";

const tables = Object.values(schema);

describe("database schema", () => {
  it("defines exactly the 17 domain tables", () => {
    expect(tables).toHaveLength(17);
    expect(tables.map((table) => getTableConfig(table).name).sort()).toEqual([
      "artworks",
      "exhibitions",
      "exhibitions_artworks",
      "external_museums",
      "guides",
      "guides_languages",
      "languages",
      "loan_agreements",
      "loan_items",
      "locations",
      "roles",
      "schedules",
      "ticket_types",
      "tickets",
      "tours",
      "users",
      "users_roles",
    ]);
  });

  it("keeps named constraints and indexes from the SQL schema", () => {
    const rolesConfig = getTableConfig(schema.roles);
    expect(rolesConfig.primaryKeys.map((pk) => pk.getName())).toEqual([
      "pk_roles",
    ]);
    expect(rolesConfig.checks.map((c) => c.name)).toContain("chk_roles_code");

    const artworksConfig = getTableConfig(schema.artworks);
    expect(artworksConfig.foreignKeys.map((fk) => fk.getName())).toEqual([
      "fk_artworks_location",
      "fk_artworks_owner_museum",
    ]);
    expect(artworksConfig.indexes.map((idx) => idx.config.name)).toEqual([
      "idx_artworks_location_id",
      "idx_artworks_owner_museum_id",
    ]);

    const loanItemsConfig = getTableConfig(schema.loanItems);
    expect(loanItemsConfig.primaryKeys[0].getName()).toBe("pk_loan_items");
    expect(loanItemsConfig.checks.map((c) => c.name)).toEqual([
      "chk_loan_items_status",
      "chk_loan_items_state_dates",
    ]);
  });
});
