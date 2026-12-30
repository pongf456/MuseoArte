import { describe, expect, it } from "vitest";
import {
  TIPOS_EXPOSICION_DEMO,
  TIPOS_OBRA_DEMO,
  TIPOS_UBICACION,
  claveObra,
  fechaLocalISO,
  generarCatalogoDemo,
  sumarDias,
  type DemoCatalogo,
  type DemoObra,
} from "./seed-demo-data";

const HOY = "2026-06-15";

function esFechaISOValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fechaUtc.getUTCFullYear() === anio &&
    fechaUtc.getUTCMonth() === mes - 1 &&
    fechaUtc.getUTCDate() === dia
  );
}

function agruparAsociacionesPorExposicion(
  demo: DemoCatalogo,
): Map<string, DemoObra[]> {
  const obrasPorClave = new Map(
    demo.obras.map((obra) => [claveObra(obra), obra]),
  );
  const agrupadas = new Map<string, DemoObra[]>();
  for (const asociacion of demo.asociaciones) {
    const obra = obrasPorClave.get(asociacion.artworkKey);
    expect(obra).toBeDefined();
    const lista = agrupadas.get(asociacion.exhibitionTitle) ?? [];
    lista.push(obra!);
    agrupadas.set(asociacion.exhibitionTitle, lista);
  }
  return agrupadas;
}

describe("generador de catálogo demo", () => {
  it("es determinista con la misma semilla y fecha de referencia", () => {
    const primero = generarCatalogoDemo({ hoy: HOY });
    const segundo = generarCatalogoDemo({ hoy: HOY });

    expect(primero).toEqual(segundo);
  });

  it("cambia las fechas de exposiciones al cambiar la fecha de referencia", () => {
    const primero = generarCatalogoDemo({ hoy: "2026-06-15" });
    const segundo = generarCatalogoDemo({ hoy: "2027-01-10" });

    expect(segundo.obras).toEqual(primero.obras);
    expect(segundo.exposiciones).not.toEqual(primero.exposiciones);
  });

  it("cambia los datos aleatorios al cambiar la semilla", () => {
    const base = generarCatalogoDemo({ hoy: HOY });
    const otraSemilla = generarCatalogoDemo({ hoy: HOY, semilla: 7 });

    expect(otraSemilla.obras).not.toEqual(base.obras);
  });

  it("rechaza una fecha de referencia inválida", () => {
    expect(() => generarCatalogoDemo({ hoy: "2026-02-30" })).toThrow(
      "Fecha ISO inválida",
    );
    expect(() => generarCatalogoDemo({ hoy: "15/06/2026" })).toThrow(
      "Fecha ISO inválida",
    );
  });

  it("calcula la fecha local y suma días sin depender de la zona horaria", () => {
    expect(fechaLocalISO(new Date(2026, 5, 15, 23, 59))).toBe("2026-06-15");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(sumarDias("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("genera el volumen esperado y claves naturales únicas", () => {
    const demo = generarCatalogoDemo({ hoy: HOY });

    expect(demo.ubicaciones).toHaveLength(8);
    expect(demo.museosExternos).toHaveLength(3);
    expect(demo.obras).toHaveLength(30);
    expect(demo.exposiciones).toHaveLength(6);
    expect(demo.asociaciones.length).toBeGreaterThan(0);

    expect(new Set(demo.ubicaciones.map((u) => u.name)).size).toBe(
      demo.ubicaciones.length,
    );
    expect(new Set(demo.museosExternos.map((m) => m.name)).size).toBe(
      demo.museosExternos.length,
    );
    expect(new Set(demo.exposiciones.map((e) => e.title)).size).toBe(
      demo.exposiciones.length,
    );
    expect(new Set(demo.obras.map(claveObra)).size).toBe(demo.obras.length);
    expect(
      new Set(
        demo.asociaciones.map(
          (a) => `${a.exhibitionTitle}::${a.artworkKey}`,
        ),
      ).size,
    ).toBe(demo.asociaciones.length);
  });

  it("cumple las restricciones de ubicaciones, museos, obras y exposiciones", () => {
    const demo = generarCatalogoDemo({ hoy: HOY });
    const nombresUbicaciones = new Set(demo.ubicaciones.map((u) => u.name));
    const nombresMuseos = new Set(demo.museosExternos.map((m) => m.name));

    for (const ubicacion of demo.ubicaciones) {
      expect(TIPOS_UBICACION).toContain(ubicacion.type);
      expect(ubicacion.name.length).toBeGreaterThan(0);
      expect(ubicacion.name.length).toBeLessThanOrEqual(100);
    }
    expect(demo.ubicaciones.some((u) => u.type === "room")).toBe(true);
    expect(demo.ubicaciones.some((u) => u.type === "vault")).toBe(true);

    for (const museo of demo.museosExternos) {
      expect(museo.name.length).toBeGreaterThan(0);
      expect(museo.name.length).toBeLessThanOrEqual(150);
    }

    const propias = demo.obras.filter((obra) => obra.isOwned);
    const prestadas = demo.obras.filter((obra) => !obra.isOwned);
    expect(propias.length).toBeGreaterThan(prestadas.length);
    expect(prestadas).toHaveLength(6);
    expect(new Set(prestadas.map((obra) => obra.ownerMuseumName)).size).toBe(3);

    for (const obra of demo.obras) {
      expect(TIPOS_OBRA_DEMO).toContain(obra.type);
      expect(obra.name.length).toBeGreaterThan(0);
      expect(obra.name.length).toBeLessThanOrEqual(200);
      expect(obra.author.length).toBeGreaterThan(0);
      expect(obra.author.length).toBeLessThanOrEqual(150);
      expect(obra.conservationStatus.length).toBeGreaterThan(0);
      expect(obra.conservationStatus.length).toBeLessThanOrEqual(30);
      expect(obra.artisticMovement.length).toBeGreaterThan(0);
      expect(obra.artisticMovement.length).toBeLessThanOrEqual(100);
      expect(Number.isInteger(obra.creationYear)).toBe(true);
      expect(obra.creationYear).toBeGreaterThanOrEqual(1);
      expect(obra.creationYear).toBeLessThanOrEqual(9999);
      expect(Number.isFinite(obra.insuredValue)).toBe(true);
      expect(obra.insuredValue).toBeGreaterThanOrEqual(0);
      expect(nombresUbicaciones.has(obra.locationName)).toBe(true);
      if (obra.isOwned) {
        expect(obra.ownerMuseumName).toBeNull();
      } else {
        expect(obra.ownerMuseumName).not.toBeNull();
        expect(nombresMuseos.has(obra.ownerMuseumName!)).toBe(true);
      }
    }

    for (const exposicion of demo.exposiciones) {
      expect(TIPOS_EXPOSICION_DEMO).toContain(exposicion.type);
      expect(exposicion.title.length).toBeGreaterThan(0);
      expect(exposicion.title.length).toBeLessThanOrEqual(200);
      expect(Number.isFinite(exposicion.ticketPrice)).toBe(true);
      expect(exposicion.ticketPrice).toBeGreaterThanOrEqual(0);
      if (exposicion.type === "permanent") {
        expect(exposicion.startDate).toBeNull();
        expect(exposicion.endDate).toBeNull();
      } else {
        expect(exposicion.startDate).not.toBeNull();
        expect(exposicion.endDate).not.toBeNull();
        expect(esFechaISOValida(exposicion.startDate!)).toBe(true);
        expect(esFechaISOValida(exposicion.endDate!)).toBe(true);
        expect(exposicion.endDate! > exposicion.startDate!).toBe(true);
      }
    }
  });

  it("reparte exposiciones permanentes y temporales vigentes, próximas y vencidas", () => {
    const demo = generarCatalogoDemo({ hoy: HOY });
    const permanentes = demo.exposiciones.filter(
      (exposicion) => exposicion.type === "permanent",
    );
    const temporales = demo.exposiciones.filter(
      (exposicion) => exposicion.type === "temporary",
    );

    expect(permanentes.length).toBeGreaterThanOrEqual(2);
    expect(temporales).toHaveLength(4);

    const vigentes = temporales.filter(
      (exposicion) =>
        exposicion.startDate! <= HOY && HOY < exposicion.endDate!,
    );
    const proximas = temporales.filter(
      (exposicion) => exposicion.startDate! > HOY,
    );
    const vencidas = temporales.filter(
      (exposicion) => exposicion.endDate! < HOY,
    );

    expect(vigentes.length).toBeGreaterThanOrEqual(1);
    expect(proximas.length).toBeGreaterThanOrEqual(1);
    expect(vencidas.length).toBeGreaterThanOrEqual(1);
    expect(vigentes.length + proximas.length + vencidas.length).toBe(
      temporales.length,
    );

    const destacadas = temporales.filter(
      (exposicion) => exposicion.endDate! >= HOY,
    );
    expect(destacadas.length).toBe(vigentes.length + proximas.length);
  });

  it("asocia obras propias y prestadas a exposiciones con referencias válidas", () => {
    const demo = generarCatalogoDemo({ hoy: HOY });
    const titulosExposiciones = new Set(
      demo.exposiciones.map((exposicion) => exposicion.title),
    );
    const clavesObras = new Set(demo.obras.map(claveObra));

    for (const asociacion of demo.asociaciones) {
      expect(titulosExposiciones.has(asociacion.exhibitionTitle)).toBe(true);
      expect(clavesObras.has(asociacion.artworkKey)).toBe(true);
    }

    const agrupadas = agruparAsociacionesPorExposicion(demo);
    const exposicionesVacias = demo.exposiciones.filter(
      (exposicion) => !agrupadas.has(exposicion.title),
    );
    expect(exposicionesVacias).toHaveLength(1);

    for (const [, obras] of agrupadas) {
      expect(obras.length).toBeGreaterThanOrEqual(6);
      expect(obras.length).toBeLessThanOrEqual(10);
      expect(obras.some((obra) => obra.isOwned)).toBe(true);
      expect(obras.some((obra) => !obra.isOwned)).toBe(true);
    }
  });
});
