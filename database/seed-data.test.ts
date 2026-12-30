import { describe, expect, it } from "vitest";
import { LANGUAGES, ROLES, normalizeEmail, parseSeedEnv } from "./seed-data";

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Admin@MuseoArte.Local ")).toBe(
      "admin@museoarte.local",
    );
  });
});

describe("parseSeedEnv", () => {
  it("aborts with clear message when required env is missing", () => {
    expect(() => parseSeedEnv({})).toThrow(
      "Faltan variables de entorno obligatorias: DATABASE_URL, SEED_ADMIN_PASSWORD",
    );
  });

  it("aborts when only one required env is missing", () => {
    expect(() =>
      parseSeedEnv({ DATABASE_URL: "postgres://localhost/db" }),
    ).toThrow("SEED_ADMIN_PASSWORD");
  });

  it("uses defaults and normalizes the admin email", () => {
    const config = parseSeedEnv({
      DATABASE_URL: "postgres://localhost/db",
      SEED_ADMIN_PASSWORD: "secret",
      SEED_ADMIN_EMAIL: "  Admin@MuseoArte.Local ",
    });

    expect(config.databaseUrl).toBe("postgres://localhost/db");
    expect(config.admin.email).toBe("admin@museoarte.local");
    expect(config.admin.password).toBe("secret");
    expect(config.admin.fullName).toBe("Administrador");
    expect(config.ticketTypes).toEqual([
      { tag: "General", discountPercentage: 0 },
      { tag: "Estudiante", discountPercentage: 20 },
      { tag: "Tercera edad", discountPercentage: 50 },
    ]);
  });

  it("allows overriding ticket type discounts and admin name", () => {
    const config = parseSeedEnv({
      DATABASE_URL: "postgres://localhost/db",
      SEED_ADMIN_PASSWORD: "secret",
      SEED_ADMIN_FULL_NAME: "Cuenta inicial",
      SEED_TICKET_GENERAL_DISCOUNT: "5",
      SEED_TICKET_STUDENT_DISCOUNT: "25",
      SEED_TICKET_SENIOR_DISCOUNT: "60",
    });

    expect(config.admin.fullName).toBe("Cuenta inicial");
    expect(config.ticketTypes).toEqual([
      { tag: "General", discountPercentage: 5 },
      { tag: "Estudiante", discountPercentage: 25 },
      { tag: "Tercera edad", discountPercentage: 60 },
    ]);
  });

  it("rejects out-of-range or non-numeric discounts", () => {
    const base = {
      DATABASE_URL: "postgres://localhost/db",
      SEED_ADMIN_PASSWORD: "secret",
    };
    expect(() =>
      parseSeedEnv({ ...base, SEED_TICKET_GENERAL_DISCOUNT: "101" }),
    ).toThrow("SEED_TICKET_GENERAL_DISCOUNT");
    expect(() =>
      parseSeedEnv({ ...base, SEED_TICKET_STUDENT_DISCOUNT: "abc" }),
    ).toThrow("SEED_TICKET_STUDENT_DISCOUNT");
  });

  it("falls back to the admin password for demo users when SEED_DEMO_PASSWORD is absent or empty", () => {
    const base = {
      DATABASE_URL: "postgres://localhost/db",
      SEED_ADMIN_PASSWORD: "secret-admin",
    };
    expect(parseSeedEnv(base).demoPassword).toBe("secret-admin");
    expect(
      parseSeedEnv({ ...base, SEED_DEMO_PASSWORD: "   " }).demoPassword,
    ).toBe("secret-admin");
  });

  it("uses SEED_DEMO_PASSWORD when provided", () => {
    const config = parseSeedEnv({
      DATABASE_URL: "postgres://localhost/db",
      SEED_ADMIN_PASSWORD: "secret-admin",
      SEED_DEMO_PASSWORD: "secret-demo",
    });
    expect(config.demoPassword).toBe("secret-demo");
    expect(config.admin.password).toBe("secret-admin");
  });

  it("rejects invalid admin email", () => {
    expect(() =>
      parseSeedEnv({
        DATABASE_URL: "postgres://localhost/db",
        SEED_ADMIN_PASSWORD: "secret",
        SEED_ADMIN_EMAIL: "not-an-email",
      }),
    ).toThrow("SEED_ADMIN_EMAIL inválido");
  });

  it("exposes the fixed role and language catalogs", () => {
    expect(ROLES.map((role) => role.code)).toEqual([
      "operator",
      "curator",
      "inventory_manager",
      "guide",
    ]);
    expect(LANGUAGES).toEqual([{ tag: "es" }, { tag: "en" }]);
  });
});
