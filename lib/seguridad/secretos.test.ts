import { describe, expect, it } from "vitest";
import { validarSecreto, validarVariableRequerida } from "./secretos";

const VALIDO = "Xk9vQ2mR7pL4tW8zB3nH6cJ1fD5sA0eG7uY2iO9rM4xP";

describe("validarSecreto", () => {
  it("acepta un secreto largo y con entropía razonable", () => {
    expect(validarSecreto(VALIDO, "SESSION_SECRET")).toBe(VALIDO);
  });

  it("rechaza variable ausente o vacía", () => {
    expect(() => validarSecreto(undefined, "SESSION_SECRET")).toThrow(
      /SESSION_SECRET.*openssl rand -base64 48/,
    );
    expect(() => validarSecreto("   ", "SESSION_SECRET")).toThrow(
      /SESSION_SECRET/,
    );
  });

  it("rechaza placeholders conocidos de .env.example y triviales", () => {
    for (const placeholder of [
      "cambia_esta_clave_de_sesion",
      "cambia_esta_clave_de_firma_boleto",
      "changeme",
      "secret",
      "password",
      "123456",
    ]) {
      expect(() => validarSecreto(placeholder, "SESSION_SECRET")).toThrow(
        /SESSION_SECRET/,
      );
    }
  });

  it("rechaza secretos cortos aunque no sean placeholder", () => {
    expect(() => validarSecreto("Ab1!xY2@zQ3#", "SESSION_SECRET")).toThrow(
      /mínimo 32 caracteres/,
    );
  });

  it("rechaza repeticiones triviales", () => {
    expect(() =>
      validarSecreto("a".repeat(64), "SESSION_SECRET"),
    ).toThrow(/repetición|patrón repetitivo/i);
    expect(() =>
      validarSecreto("ab".repeat(32), "SESSION_SECRET"),
    ).toThrow(/patrón repetitivo/);
  });

  it("respeta la longitud mínima configurable", () => {
    expect(validarSecreto("Kj7!mP2@qR9#tV4$wX8%", "POSTGRES_PASSWORD", 12)).toBe(
      "Kj7!mP2@qR9#tV4$wX8%",
    );
  });
});

describe("validarVariableRequerida", () => {
  it("devuelve el valor tal cual cuando está presente", () => {
    expect(
      validarVariableRequerida("postgres://db/museoarte", "DATABASE_URL"),
    ).toBe("postgres://db/museoarte");
  });

  it("rechaza valor ausente o vacío", () => {
    expect(() => validarVariableRequerida(undefined, "DATABASE_URL")).toThrow(
      /DATABASE_URL/,
    );
    expect(() => validarVariableRequerida("  ", "DATABASE_URL")).toThrow(
      /DATABASE_URL/,
    );
  });
});
