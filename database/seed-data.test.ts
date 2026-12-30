import { describe, expect, it } from "vitest";
import { LANGUAGES, ROLES, normalizeEmail, parseSeedEnv } from "./seed-data";

const BASE_ENV = {
  DATABASE_URL: "postgres://localhost/db",
  POSTGRES_PASSWORD: "Db-Clave-7t2W5yL9c",
  SEED_ADMIN_PASSWORD: "Admin-Clave-9f3K2mQ7x",
  SEED_DEMO_PASSWORD: "Demo-Clave-4p8R1nV6z",
};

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
      "Faltan variables de entorno obligatorias: DATABASE_URL, POSTGRES_PASSWORD, SEED_ADMIN_PASSWORD, SEED_DEMO_PASSWORD",
    );
  });

  it("aborts when only one required env is missing", () => {
    expect(() =>
      parseSeedEnv({ DATABASE_URL: "postgres://localhost/db" }),
    ).toThrow("POSTGRES_PASSWORD");
  });

  it("uses defaults and normalizes the admin email", () => {
    const config = parseSeedEnv({
      ...BASE_ENV,
      SEED_ADMIN_EMAIL: "  Admin@MuseoArte.Local ",
    });

    expect(config.databaseUrl).toBe("postgres://localhost/db");
    expect(config.admin.email).toBe("admin@museoarte.local");
    expect(config.admin.password).toBe(BASE_ENV.SEED_ADMIN_PASSWORD);
    expect(config.demoPassword).toBe(BASE_ENV.SEED_DEMO_PASSWORD);
    expect(config.admin.fullName).toBe("Administrador");
    expect(config.ticketTypes).toEqual([
      { tag: "General", discountPercentage: 0 },
      { tag: "Estudiante", discountPercentage: 20 },
      { tag: "Tercera edad", discountPercentage: 50 },
    ]);
  });

  it("allows overriding ticket type discounts and admin name", () => {
    const config = parseSeedEnv({
      ...BASE_ENV,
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
      POSTGRES_PASSWORD: BASE_ENV.POSTGRES_PASSWORD,
      SEED_ADMIN_PASSWORD: BASE_ENV.SEED_ADMIN_PASSWORD,
      SEED_DEMO_PASSWORD: BASE_ENV.SEED_DEMO_PASSWORD,
    };
    expect(() =>
      parseSeedEnv({ ...base, SEED_TICKET_GENERAL_DISCOUNT: "101" }),
    ).toThrow("SEED_TICKET_GENERAL_DISCOUNT");
    expect(() =>
      parseSeedEnv({ ...base, SEED_TICKET_STUDENT_DISCOUNT: "abc" }),
    ).toThrow("SEED_TICKET_STUDENT_DISCOUNT");
  });

  it("requires an explicit SEED_DEMO_PASSWORD instead of falling back to the admin password", () => {
    const withoutDemo = {
      DATABASE_URL: BASE_ENV.DATABASE_URL,
      POSTGRES_PASSWORD: BASE_ENV.POSTGRES_PASSWORD,
      SEED_ADMIN_PASSWORD: BASE_ENV.SEED_ADMIN_PASSWORD,
    };
    expect(() => parseSeedEnv(withoutDemo)).toThrow("SEED_DEMO_PASSWORD");
    expect(() =>
      parseSeedEnv({ ...BASE_ENV, SEED_DEMO_PASSWORD: "   " }),
    ).toThrow("SEED_DEMO_PASSWORD");
  });

  it("rejects placeholder, weak or admin-equal demo passwords", () => {
    expect(() =>
      parseSeedEnv({
        ...BASE_ENV,
        SEED_DEMO_PASSWORD: "cambia_esta_clave_demo",
      }),
    ).toThrow("SEED_DEMO_PASSWORD");
    expect(() =>
      parseSeedEnv({ ...BASE_ENV, SEED_DEMO_PASSWORD: "corta" }),
    ).toThrow("SEED_DEMO_PASSWORD");
    expect(() =>
      parseSeedEnv({
        ...BASE_ENV,
        SEED_DEMO_PASSWORD: BASE_ENV.SEED_ADMIN_PASSWORD,
      }),
    ).toThrow("SEED_DEMO_PASSWORD debe ser distinta de SEED_ADMIN_PASSWORD");
  });

  it("rejects placeholder or empty POSTGRES_PASSWORD and admin placeholder", () => {
    expect(() =>
      parseSeedEnv({ ...BASE_ENV, POSTGRES_PASSWORD: "cambia_esta_clave" }),
    ).toThrow("POSTGRES_PASSWORD");
    expect(() =>
      parseSeedEnv({ ...BASE_ENV, SEED_ADMIN_PASSWORD: "cambia_esta_clave_admin" }),
    ).toThrow("SEED_ADMIN_PASSWORD");
  });

  it("accepts valid explicit SEED_DEMO_PASSWORD and keeps admin password separate", () => {
    const config = parseSeedEnv(BASE_ENV);
    expect(config.demoPassword).toBe(BASE_ENV.SEED_DEMO_PASSWORD);
    expect(config.admin.password).toBe(BASE_ENV.SEED_ADMIN_PASSWORD);
    expect(config.demoPassword).not.toBe(config.admin.password);
  });

  it("rejects invalid admin email", () => {
    expect(() =>
      parseSeedEnv({
        ...BASE_ENV,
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
