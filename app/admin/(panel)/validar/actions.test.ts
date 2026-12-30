// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const validarBoletoMock = vi.fn();
const requerirRolMock = vi.fn();

vi.mock("@/modules/identidad", () => {
  class ErrorAutorizacion extends Error {
    readonly motivo: string;
    constructor(motivo: string, mensaje: string) {
      super(mensaje);
      this.name = "ErrorAutorizacion";
      this.motivo = motivo;
    }
  }
  return {
    ErrorAutorizacion,
    requerirRol: (...args: unknown[]) => requerirRolMock(...args),
  };
});

vi.mock("@/modules/ventas", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/ventas")>();
  return {
    ...actual,
    validarBoleto: (...args: unknown[]) => validarBoletoMock(...args),
  };
});

import { ErrorAutorizacion } from "@/modules/identidad";
import { validarBoletoAction } from "./actions";

const boletoValido = {
  id: 10,
  names: "Ana",
  surnames: "Pérez",
  exhibition: { id: 3, title: "Luz y materia" },
  ticketType: { id: 2, tag: "Estudiante", discountPercentage: 20 },
  visitDate: "2026-04-10",
  tour: null,
  serial: "MA-10-firma-ana",
};

describe("acción de validación de boleto", () => {
  beforeEach(() => {
    validarBoletoMock.mockReset();
    requerirRolMock.mockReset();
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });
  });

  it("rechaza a un usuario sin rol Operador sin invocar la validación", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    );

    const respuesta = await validarBoletoAction({
      modo: "serial",
      serial: "MA-10-firma-ana",
    });

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "sin_permiso",
      motivo: "No tienes permiso para validar boletos.",
    });
    expect(requerirRolMock).toHaveBeenCalledWith("operator");
    expect(validarBoletoMock).not.toHaveBeenCalled();
  });

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    );

    const respuesta = await validarBoletoAction({
      modo: "serial",
      serial: "MA-10-firma-ana",
    });

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "sin_permiso",
      motivo: "Inicia sesión para validar boletos.",
    });
    expect(validarBoletoMock).not.toHaveBeenCalled();
  });

  it("valida un serial y devuelve los datos del boleto", async () => {
    validarBoletoMock.mockResolvedValue({
      estado: "valido",
      boleto: boletoValido,
    });

    const respuesta = await validarBoletoAction({
      modo: "serial",
      serial: "  MA-10-firma-ana  ",
    });

    expect(requerirRolMock).toHaveBeenCalledWith("operator");
    expect(validarBoletoMock).toHaveBeenCalledWith({
      modo: "serial",
      serial: "MA-10-firma-ana",
    });
    expect(respuesta).toEqual({ estado: "valido", boleto: boletoValido });
  });

  it("devuelve mensaje genérico para serial inválido, alterado o inexistente", async () => {
    validarBoletoMock.mockResolvedValue({ estado: "invalido" });

    for (const serial of ["formato-malo", "MA-10-firma-alterada", "MA-99-firma"]) {
      const respuesta = await validarBoletoAction({ modo: "serial", serial });
      expect(respuesta).toEqual({
        estado: "invalido",
        mensaje: "Boleto inválido",
      });
    }
    expect(validarBoletoMock).toHaveBeenCalledTimes(3);
  });

  it("valida manualmente y recorta los datos antes de invocar el caso de uso", async () => {
    validarBoletoMock.mockResolvedValue({
      estado: "valido",
      boleto: { ...boletoValido, serial: null },
    });

    const respuesta = await validarBoletoAction({
      modo: "datos",
      boletoId: 10,
      names: "  Ana  ",
      surnames: "  Pérez  ",
    });

    expect(validarBoletoMock).toHaveBeenCalledWith({
      modo: "datos",
      boletoId: 10,
      names: "Ana",
      surnames: "Pérez",
    });
    expect(respuesta).toEqual({
      estado: "valido",
      boleto: { ...boletoValido, serial: null },
    });
  });

  it("rechaza manualmente sin filtrar datos del boleto", async () => {
    validarBoletoMock.mockResolvedValue({ estado: "invalido" });

    const respuesta = await validarBoletoAction({
      modo: "datos",
      boletoId: 10,
      names: "Otra",
      surnames: "Persona",
    });

    expect(respuesta).toEqual({
      estado: "invalido",
      mensaje: "Boleto inválido",
    });
    expect(JSON.stringify(respuesta)).not.toContain("Ana");
    expect(JSON.stringify(respuesta)).not.toContain("Pérez");
    expect(JSON.stringify(respuesta)).not.toContain("Luz y materia");
  });

  it("devuelve inválido genérico ante datos con forma inválida", async () => {
    const respuesta = await validarBoletoAction({
      modo: "datos",
      boletoId: 0,
      names: "",
      surnames: "",
    });

    expect(respuesta).toEqual({
      estado: "invalido",
      mensaje: "Boleto inválido",
    });
    expect(validarBoletoMock).not.toHaveBeenCalled();
  });

  it("devuelve error comprensible si el caso de uso lanza", async () => {
    validarBoletoMock.mockRejectedValue(new Error("DATABASE_URL faltante"));
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const respuesta = await validarBoletoAction({
      modo: "serial",
      serial: "MA-10-firma-ana",
    });

    expect(respuesta).toEqual({
      estado: "error",
      motivo:
        "No pudimos validar el boleto en este momento. Inténtalo de nuevo.",
    });
    expect(JSON.stringify(respuesta)).not.toContain("DATABASE_URL");
    consoleSpy.mockRestore();
  });
});
