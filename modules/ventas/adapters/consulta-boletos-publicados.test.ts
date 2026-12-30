import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  DatosToursReservablesDTO,
  IdiomaDTO,
  OcupacionTours,
  TourReservaDTO,
} from "@/modules/guias";
import type { ExposicionCatalogo, ExposicionDetalle } from "@/modules/catalogo";
import { ConsultaToursGuias } from "./consulta-tours-guias";
import { ConsultaExposicionesCatalogo } from "./consulta-exposiciones-catalogo";
import { FirmadorHmac } from "./firmador-hmac";
import { generarQrDataUrlSerial } from "./generador-qr";
import { verificarSerialBoleto } from "./serial-boleto";
import type { ConsultaBoleto } from "../ports/out/consulta-boleto";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import { ServicioConsultarBoletoVisitante } from "../application/servicio-consultar-boleto-visitante";
import { ServicioConsultarBoletosOperador } from "../application/servicio-consultar-boletos-operador";
import {
  aMetadatosBoleto,
  type Boleto,
} from "../domain";

const SECRETO = "Hm4cW9pZ2xN7qR5vB1kJ8sT3yL6dF0gA2eU9iO4rM7tX";

const exposicionCatalogo: ExposicionDetalle = {
  id: 3,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
  obras: [],
};

const tourDTO: TourReservaDTO = {
  id: 20,
  guideId: 4,
  maxCapacity: 10,
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
  idiomas: [{ id: 1, tag: "es" }],
  cupoOcupado: 2,
  cupoRestante: 8,
};

const boleto: Boleto = {
  id: 15,
  exhibitionId: 3,
  ticketTypeId: 2,
  tourId: 20,
  names: "Ana",
  surnames: "Pérez",
  unitPrice: 25000,
  finalPrice: 20000,
  purchasedAt: new Date("2026-04-01T15:30:00.000Z"),
  visitDate: "2026-04-14",
};

function crearAdaptadores() {
  const fuenteCatalogo = {
    listar: vi.fn(async (): Promise<ExposicionCatalogo[]> => [
      exposicionCatalogo,
    ]),
    obtenerDetalle: vi.fn(async (id: number) =>
      id === 3 ? exposicionCatalogo : null,
    ),
  };
  const datosTours: DatosToursReservablesDTO = {
    tours: [tourDTO],
    idiomas: [{ id: 1, tag: "es" }],
  };
  const fuenteGuias = {
    listarIdiomas: vi.fn(async (): Promise<IdiomaDTO[]> => datosTours.idiomas),
    consultarToursReservables: vi.fn(async () => datosTours),
    obtenerTourReserva: vi.fn(async (consulta: { tourId: number }) =>
      consulta.tourId === 20 ? tourDTO : null,
    ),
  };
  const ocupacion: OcupacionTours = {
    contarOcupadosPorTour: vi.fn(async () => ({ 20: 2 })),
  };
  const consultaExposiciones = new ConsultaExposicionesCatalogo(fuenteCatalogo);
  const consultaTours = new ConsultaToursGuias(fuenteGuias, ocupacion);
  const consultaBoletos: BoletosConsulta = {
    obtenerPorId: vi.fn(async (id: number) => (id === 15 ? boleto : null)),
    buscar: vi.fn(async () => [boleto]),
  };
  const tiposEntrada: TiposEntrada = {
    listar: vi.fn(async () => [
      { id: 2, tag: "Estudiante", discountPercentage: 20 },
    ]),
    obtenerPorId: vi.fn(async (id: number) =>
      id === 2 ? { id: 2, tag: "Estudiante", discountPercentage: 20 } : null,
    ),
  };
  const firmadorSerial = new FirmadorHmac(() => SECRETO);

  return {
    fuenteCatalogo,
    fuenteGuias,
    ocupacion,
    consultaExposiciones,
    consultaTours,
    consultaBoletos,
    tiposEntrada,
    firmadorSerial,
  };
}

describe("adaptadores de consulta de boletos con puertos publicados", () => {
  beforeEach(() => {
    vi.stubEnv("TICKET_SIGNING_SECRET", SECRETO);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("enriquece el detalle con catálogo y guías publicados y mantiene compatible el serial", async () => {
    const deps = crearAdaptadores();
    const servicio = new ServicioConsultarBoletoVisitante(deps);

    const resultado = await servicio.ejecutar({
      modo: "datos",
      boletoId: 15,
      names: "Ana",
      surnames: "Pérez",
    });

    expect(resultado.estado).toBe("encontrado");
    if (resultado.estado !== "encontrado") return;

    expect(deps.fuenteCatalogo.obtenerDetalle).toHaveBeenCalledWith(3);
    expect(deps.fuenteGuias.obtenerTourReserva).toHaveBeenCalledWith(
      { tourId: 20, visitDate: "2026-04-14" },
      deps.ocupacion,
    );
    expect(resultado.boleto.exhibition.title).toBe("Luz y materia");
    expect(resultado.boleto.ticketType.tag).toBe("Estudiante");
    expect(resultado.boleto.tour?.guia.names).toBe("Sofía");
    expect(resultado.boleto.tour?.horario).toEqual({
      id: 7,
      day: 2,
      startTime: "09:00",
      endTime: "11:00",
    });

    // El serial del detalle sigue siendo verificable por el verificador existente.
    const consultaSerial: ConsultaBoleto = {
      obtenerPorId: vi.fn(async (id: number) =>
        id === 15 ? aMetadatosBoleto(boleto) : null,
      ),
    };
    const verificacion = await verificarSerialBoleto(
      resultado.boleto.serial,
      consultaSerial,
    );
    expect(verificacion.valido).toBe(true);
    expect(resultado.boleto.serial).toMatch(/^MA-15-[A-Za-z0-9_-]+$/);

    const qr = await generarQrDataUrlSerial(resultado.boleto.serial);
    expect(qr).toMatch(/^data:image\/png;base64,/);
  });

  it("lista boletos del operador con catálogo y tipos publicados una sola vez", async () => {
    const deps = crearAdaptadores();
    const servicio = new ServicioConsultarBoletosOperador(deps);

    const resultado = await servicio.ejecutar({ nombre: "Ana" });

    expect(resultado).toHaveLength(1);
    expect(resultado[0]).toMatchObject({
      id: 15,
      exhibition: { title: "Luz y materia" },
      ticketType: { tag: "Estudiante" },
      incluyeVisitaGuiada: true,
    });
    expect(deps.fuenteCatalogo.listar).toHaveBeenCalledTimes(1);
    expect(deps.fuenteGuias.obtenerTourReserva).not.toHaveBeenCalled();
  });

  it("obtiene el detalle del operador con el mismo enriquecimiento", async () => {
    const deps = crearAdaptadores();
    const servicio = new ServicioConsultarBoletosOperador(deps);

    const detalle = await servicio.obtenerDetalle(15);

    expect(detalle?.serial).toMatch(/^MA-15-[A-Za-z0-9_-]+$/);
    expect(detalle?.tour?.horario.day).toBe(2);
  });
});
