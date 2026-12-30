import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FirmadorHmac } from "../adapters/firmador-hmac";
import {
  generarSerialBoleto,
  verificarSerialBoleto,
} from "../adapters/serial-boleto";
import type { MetadatosBoleto } from "../domain/boleto";
import type { ConsultaBoleto } from "../ports/out/consulta-boleto";

const SECRETO = "Fq8nV3rT6yH1jK5mC9xB2zL4wP7dS0gA3eU6iO8pR2tY";

const boleto: MetadatosBoleto = {
  id: 42,
  names: "Lucía",
  surnames: "Gómez",
  exhibition_id: 3,
  ticket_type_id: 2,
  tour_id: null,
  visit_date: "2026-03-10",
  purchased_at: new Date("2026-02-01T09:30:00.000Z"),
};

function consultaDe(metadatos: MetadatosBoleto | null): ConsultaBoleto {
  return {
    obtenerPorId: vi.fn(async (id: number) =>
      metadatos && metadatos.id === id ? metadatos : null,
    ),
  };
}

function alterarUltimoCaracter(texto: string): string {
  const ultimo = texto.at(-1);
  const reemplazo = ultimo === "A" ? "B" : "A";
  return texto.slice(0, -1) + reemplazo;
}

describe("serial firmado del boleto", () => {
  beforeEach(() => {
    vi.stubEnv("TICKET_SIGNING_SECRET", SECRETO);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("genera el mismo serial en dos generaciones del mismo boleto", () => {
    const primero = generarSerialBoleto(boleto);
    const segundo = generarSerialBoleto({ ...boleto });

    expect(primero).toBe(segundo);
    expect(primero).toMatch(/^MA-42-[A-Za-z0-9_-]+$/);
  });

  it("es determinista con tour_id nulo y no nulo y con fechas", () => {
    const conTour = { ...boleto, tour_id: 9 };

    expect(generarSerialBoleto(boleto)).toBe(generarSerialBoleto({ ...boleto }));
    expect(generarSerialBoleto(conTour)).toBe(generarSerialBoleto({ ...conTour }));
    expect(generarSerialBoleto(boleto)).not.toBe(generarSerialBoleto(conTour));
  });

  it("no incluye nombres, apellidos ni metadatos legibles en el serial", () => {
    const serial = generarSerialBoleto(boleto);

    expect(serial).not.toContain(boleto.names);
    expect(serial).not.toContain(boleto.surnames);
    expect(serial).not.toContain(boleto.visit_date);
    expect(serial).not.toContain("2026-02-01");
  });

  it("verifica un serial válido y devuelve los metadatos", async () => {
    const serial = generarSerialBoleto(boleto);

    const resultado = await verificarSerialBoleto(serial, consultaDe(boleto));

    expect(resultado).toEqual({ valido: true, metadatos: boleto });
  });

  it("rechaza si se altera un solo carácter de la firma", async () => {
    const serial = generarSerialBoleto(boleto);
    const alterado = alterarUltimoCaracter(serial);

    const resultado = await verificarSerialBoleto(alterado, consultaDe(boleto));

    expect(resultado).toEqual({ valido: false, motivo: "firma_invalida" });
  });

  it("rechaza si se altera un solo carácter del identificador", async () => {
    const serial = generarSerialBoleto(boleto);
    const alterado = serial.replace("MA-42-", "MA-43-");

    const resultado = await verificarSerialBoleto(alterado, consultaDe(boleto));

    expect(resultado).toEqual({ valido: false, motivo: "boleto_no_encontrado" });
  });

  it("rechaza si cambian los metadatos del boleto tras firmar", async () => {
    const serial = generarSerialBoleto(boleto);
    const modificado = { ...boleto, names: "Otra" };

    const resultado = await verificarSerialBoleto(serial, consultaDe(modificado));

    expect(resultado).toEqual({ valido: false, motivo: "firma_invalida" });
  });

  it("rechaza seriales con formato inválido", async () => {
    for (const serial of ["", "serial", "MA-abc-firma", "MA-42-", "XX-42-firma"]) {
      await expect(
        verificarSerialBoleto(serial, consultaDe(boleto)),
      ).resolves.toEqual({ valido: false, motivo: "formato_invalido" });
    }
  });

  it("rechaza un boleto inexistente", async () => {
    const serial = generarSerialBoleto(boleto);

    const resultado = await verificarSerialBoleto(serial, consultaDe(null));

    expect(resultado).toEqual({ valido: false, motivo: "boleto_no_encontrado" });
  });

  it("lanza error claro si falta TICKET_SIGNING_SECRET al firmar", () => {
    vi.stubEnv("TICKET_SIGNING_SECRET", "");

    expect(() => generarSerialBoleto(boleto)).toThrow(/TICKET_SIGNING_SECRET/);
  });

  it("lanza error claro si falta TICKET_SIGNING_SECRET al verificar", async () => {
    const serial = generarSerialBoleto(boleto);
    vi.stubEnv("TICKET_SIGNING_SECRET", "");

    await expect(verificarSerialBoleto(serial, consultaDe(boleto))).rejects.toThrow(
      /TICKET_SIGNING_SECRET/,
    );
  });

  it("compara en tiempo constante sin lanzar con firmas de distinta longitud", () => {
    const firmador = new FirmadorHmac();

    expect(firmador.verificar("contenido", "firma-corta")).toBe(false);
    expect(firmador.verificar("contenido", "")).toBe(false);
  });
});
