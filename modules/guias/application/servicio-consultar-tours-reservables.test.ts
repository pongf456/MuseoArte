import { describe, expect, it, vi } from "vitest";
import type { GuiaDetalle, Idioma, UsuarioCandidato } from "../domain/guia";
import type { Horario } from "../domain/horario";
import type { VisitaGuiadaDetalle } from "../domain/visita-guiada";
import type { RepositorioGuias } from "../ports/out/repositorio-guias";
import type { RepositorioTours } from "../ports/out/repositorio-tours";
import type { OcupacionTours } from "../ports/out/ocupacion-tours";
import {
  ServicioConsultarToursReservables,
  ServicioObtenerTourReserva,
} from "./servicio-consultar-tours-reservables";
import { ServicioConsultarIdiomasReserva } from "./servicio-consultar-idiomas";

const horarios: Horario[] = [
  { id: 7, day: 2, startTime: "09:00:00", endTime: "11:00:00" },
  { id: 8, day: 2, startTime: "14:00:00", endTime: "15:30:00" },
  { id: 9, day: 3, startTime: "10:00:00", endTime: "11:00:00" },
  { id: 10, day: 2, startTime: "08:00:00", endTime: "09:00:00" },
];

const idiomas: Idioma[] = [
  { id: 1, tag: "es" },
  { id: 2, tag: "en" },
];

const guias: GuiaDetalle[] = [
  {
    id: 4,
    userId: 40,
    names: "Sofía",
    surnames: "Vargas",
    usuarioEmail: "sofia@museoarte.local",
    usuarioNombre: "Sofía Vargas",
    idiomas: [idiomas[0], idiomas[1]],
  },
  {
    id: 5,
    userId: 50,
    names: "Mateo",
    surnames: "Ruiz",
    usuarioEmail: "mateo@museoarte.local",
    usuarioNombre: "Mateo Ruiz",
    idiomas: [idiomas[0]],
  },
];

const visitas: VisitaGuiadaDetalle[] = [
  {
    id: 20,
    guideId: 4,
    scheduleId: 7,
    maxCapacity: 10,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: horarios[0],
  },
  {
    id: 23,
    guideId: 4,
    scheduleId: 8,
    maxCapacity: 5,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: horarios[1],
  },
  {
    id: 21,
    guideId: 5,
    scheduleId: 8,
    maxCapacity: 5,
    guia: { id: 5, names: "Mateo", surnames: "Ruiz" },
    horario: horarios[1],
  },
  {
    id: 22,
    guideId: 4,
    scheduleId: 9,
    maxCapacity: 8,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: horarios[2],
  },
  {
    id: 25,
    guideId: 4,
    scheduleId: 10,
    maxCapacity: 3,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: horarios[3],
  },
];

function crearDependencias(ocupacion: Record<number, number> = {}) {
  const repositorioTours: RepositorioTours = {
    listarDetalladas: vi.fn(async () => visitas),
    obtenerDetallePorGuia: vi.fn(async () => null),
    existeDuplicado: vi.fn(async () => false),
    crear: vi.fn(async () => visitas[0]),
  };
  const repositorioGuias: RepositorioGuias = {
    listarDetalladas: vi.fn(async () => guias),
    listarUsuariosCandidatos: vi.fn(async (): Promise<UsuarioCandidato[]> => []),
    listarIdiomas: vi.fn(async () => idiomas),
    obtenerUsuario: vi.fn(async () => null),
    crear: vi.fn(async () => ({
      id: 9,
      userId: 90,
      names: "Nuevo",
      surnames: "Guía",
    })),
    obtenerDetalle: vi.fn(
      async (id: number) => guias.find((guia) => guia.id === id) ?? null,
    ),
    obtenerDetallePorUsuario: vi.fn(async () => null),
    asignarIdiomas: vi.fn(async () => {}),
    quitarIdioma: vi.fn(async () => false),
  };
  const ocupacionTours: OcupacionTours = {
    contarOcupadosPorTour: vi.fn(async () => ocupacion),
  };
  return { repositorioTours, repositorioGuias, ocupacionTours };
}

describe("consulta de tours reservables en guias", () => {
  it("filtra por día de la fecha, idioma del guía y cupo disponible; ordena por hora", async () => {
    const dependencias = crearDependencias({ 20: 8, 23: 5, 25: 1 });
    const servicio = new ServicioConsultarToursReservables(dependencias);

    const resultado = await servicio.ejecutar({
      visitDate: "2026-04-14",
      languageId: 2,
    });

    expect(dependencias.ocupacionTours.contarOcupadosPorTour).toHaveBeenCalledWith(
      [25, 20, 23],
      "2026-04-14",
    );
    expect(resultado.tours.map((tour) => tour.id)).toEqual([25, 20]);
    expect(resultado.tours[0]).toMatchObject({
      id: 25,
      maxCapacity: 3,
      cupoOcupado: 1,
      cupoRestante: 2,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { id: 10, day: 2, startTime: "08:00", endTime: "09:00" },
    });
    expect(resultado.tours[0].idiomas).toEqual([
      { id: 1, tag: "es" },
      { id: 2, tag: "en" },
    ]);
    expect(resultado.tours.some((tour) => tour.id === 21)).toBe(false);
    expect(resultado.tours.some((tour) => tour.id === 22)).toBe(false);
    expect(resultado.tours.some((tour) => tour.id === 23)).toBe(false);
    expect(resultado.idiomas).toEqual([
      { id: 1, tag: "es" },
      { id: 2, tag: "en" },
    ]);
  });

  it("no ofrece tours de un idioma que el guía no domina", async () => {
    const dependencias = crearDependencias({});
    const servicio = new ServicioConsultarToursReservables(dependencias);

    const resultado = await servicio.ejecutar({
      visitDate: "2026-04-14",
      languageId: 3,
    });

    expect(resultado.tours).toEqual([]);
    expect(dependencias.ocupacionTours.contarOcupadosPorTour).not.toHaveBeenCalled();
  });

  it("devuelve lista vacía con fecha inválida", async () => {
    const dependencias = crearDependencias({});
    const servicio = new ServicioConsultarToursReservables(dependencias);

    const resultado = await servicio.ejecutar({
      visitDate: "2026-02-30",
      languageId: 1,
    });

    expect(resultado.tours).toEqual([]);
  });

  it("obtiene un tour concreto con idiomas, cupo ocupado y restante", async () => {
    const dependencias = crearDependencias({ 20: 7 });
    const servicio = new ServicioObtenerTourReserva(dependencias);

    const tour = await servicio.ejecutar({
      tourId: 20,
      visitDate: "2026-04-14",
    });

    expect(tour).toMatchObject({
      id: 20,
      maxCapacity: 10,
      cupoOcupado: 7,
      cupoRestante: 3,
      idiomas: [
        { id: 1, tag: "es" },
        { id: 2, tag: "en" },
      ],
    });
    expect(
      await servicio.ejecutar({ tourId: 999, visitDate: "2026-04-14" }),
    ).toBeNull();
    expect(
      await servicio.ejecutar({ tourId: 20, visitDate: "fecha-mala" }),
    ).toBeNull();
  });

  it("lista los idiomas del catálogo para el selector", async () => {
    const dependencias = crearDependencias({});
    const servicio = new ServicioConsultarIdiomasReserva({
      repositorioGuias: dependencias.repositorioGuias,
    });
    expect(await servicio.ejecutar()).toEqual(idiomas);
  });
});
