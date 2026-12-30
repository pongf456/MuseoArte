import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { PasarelaPagoSimulada } from "./pasarela-pago-simulada";
import type { PasarelaPago } from "../ports/out/pasarela-pago";

describe("PasarelaPagoSimulada", () => {
  it("implementa el contrato PasarelaPago", () => {
    expectTypeOf(new PasarelaPagoSimulada()).toMatchTypeOf<PasarelaPago>();
  });

  it("aprueba por defecto y genera identificador de transacción simulado", async () => {
    const pasarela = new PasarelaPagoSimulada();

    const resultado = await pasarela.cobrar({ monto: 25_000 });

    expect(resultado.estado).toBe("approved");
    if (resultado.estado === "approved") {
      expect(resultado.idTransaccion).toMatch(/^sim-/);
      expect(resultado.monto).toBe(25_000);
    }
  });

  it("rechaza cuando se fuerza el rechazo, con motivo claro", async () => {
    const pasarela = new PasarelaPagoSimulada();

    const resultado = await pasarela.cobrar({ monto: 10_000, resultadoForzado: "rechazado" });

    expect(resultado).toEqual({
      estado: "rejected",
      motivo: expect.any(String),
      codigo: "forzado",
    });
    if (resultado.estado === "rejected") {
      expect(resultado.motivo.length).toBeGreaterThan(0);
    }
  });

  it("rechaza monto negativo con error de validación", async () => {
    const pasarela = new PasarelaPagoSimulada();

    const resultado = await pasarela.cobrar({ monto: -1 });

    expect(resultado.estado).toBe("rejected");
    if (resultado.estado === "rejected") {
      expect(resultado.codigo).toBe("validacion");
    }
  });

  it("reembolsa un cobro aprobado", async () => {
    const pasarela = new PasarelaPagoSimulada();
    const cobro = await pasarela.cobrar({ monto: 5_000 });
    if (cobro.estado !== "approved") throw new Error("cobro debía aprobarse");

    const reembolso = await pasarela.reembolsar({
      idTransaccion: cobro.idTransaccion,
      monto: cobro.monto,
    });

    expect(reembolso).toEqual({
      estado: "refunded",
      idTransaccion: cobro.idTransaccion,
      monto: 5_000,
    });
  });

  it("rechaza reembolso con identificador vacío o monto negativo", async () => {
    const pasarela = new PasarelaPagoSimulada();

    await expect(pasarela.reembolsar({ idTransaccion: " ", monto: 100 })).resolves.toEqual({
      estado: "rejected",
      motivo: expect.any(String),
    });
    await expect(pasarela.reembolsar({ idTransaccion: "sim-1", monto: -100 })).resolves.toEqual({
      estado: "rejected",
      motivo: expect.any(String),
    });
  });

  it("compensa con reembolso cuando falla la persistencia tras aprobar", async () => {
    const pasarela = new PasarelaPagoSimulada();
    const guardarBoleto = vi.fn().mockRejectedValue(new Error("fallo de persistencia"));

    const cobro = await pasarela.cobrar({ monto: 8_000 });
    expect(cobro.estado).toBe("approved");
    if (cobro.estado !== "approved") return;

    let errorInformado: unknown;
    try {
      await guardarBoleto();
    } catch (error) {
      const reembolso = await pasarela.reembolsar({
        idTransaccion: cobro.idTransaccion,
        monto: cobro.monto,
      });
      expect(reembolso.estado).toBe("refunded");
      errorInformado = error;
    }

    expect(guardarBoleto).toHaveBeenCalledTimes(1);
    expect(errorInformado).toBeInstanceOf(Error);
  });

  it("no hace llamadas de red ni usa datos bancarios", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const pasarela = new PasarelaPagoSimulada();

    await pasarela.cobrar({ monto: 1_000 });

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
