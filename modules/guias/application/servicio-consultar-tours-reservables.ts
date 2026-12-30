import { diaSemanaISO } from "../domain/horario"
import {
  compararVisitasGuiadas,
  esVisitaGuiadaValida,
} from "../domain/visita-guiada"
import type {
  ConsultarToursReservables,
  ObtenerTourReserva,
} from "../ports/in/consultar-tours-reservables"
import type { OcupacionTours } from "../ports/out/ocupacion-tours"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import {
  aGuiaOpcionDTO,
  aIdiomaDTO,
  aTourReservaDTO,
  type DatosToursReservablesDTO,
  type TourReservaDTO,
} from "./dto"

export interface DependenciasServicioConsultarToursReservables {
  repositorioTours: RepositorioTours
  repositorioGuias: RepositorioGuias
  ocupacionTours: OcupacionTours
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0
}

export class ServicioConsultarToursReservables
  implements ConsultarToursReservables
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarToursReservables,
  ) {}

  async ejecutar(consulta: {
    visitDate: string
    languageId: number
  }): Promise<DatosToursReservablesDTO> {
    const { repositorioTours, repositorioGuias, ocupacionTours } =
      this.dependencias
    const idiomas = await repositorioGuias.listarIdiomas()
    const idiomasDTO = idiomas.map(aIdiomaDTO)
    const dia = diaSemanaISO(consulta?.visitDate)
    if (
      !dia ||
      !esEnteroPositivo(consulta?.languageId) ||
      !idiomas.some((idioma) => idioma.id === consulta.languageId)
    ) {
      return { tours: [], idiomas: idiomasDTO }
    }

    const [visitas, guias] = await Promise.all([
      repositorioTours.listarDetalladas(),
      repositorioGuias.listarDetalladas(),
    ])
    const guiasPorId = new Map(guias.map((guia) => [guia.id, guia]))

    const candidatas = visitas
      .filter((visita) => {
        if (!esVisitaGuiadaValida(visita)) return false
        if (visita.horario.day !== dia) return false
        const guia = guiasPorId.get(visita.guideId)
        if (!guia) return false
        return guia.idiomas.some((idioma) => idioma.id === consulta.languageId)
      })
      .sort(compararVisitasGuiadas)

    const tourIds = candidatas.map((visita) => visita.id)
    const ocupacion =
      tourIds.length > 0
        ? await ocupacionTours.contarOcupadosPorTour(
            tourIds,
            consulta.visitDate,
          )
        : {}

    const tours: TourReservaDTO[] = []
    for (const visita of candidatas) {
      const guia = guiasPorId.get(visita.guideId)!
      const cupoOcupado = ocupacion[visita.id] ?? 0
      const dto = aTourReservaDTO({
        id: visita.id,
        guideId: visita.guideId,
        maxCapacity: visita.maxCapacity,
        guia: aGuiaOpcionDTO(visita.guia),
        horario: visita.horario,
        idiomas: guia.idiomas.map(aIdiomaDTO),
        cupoOcupado,
      })
      if (dto.cupoRestante > 0) tours.push(dto)
    }

    return { tours, idiomas: idiomasDTO }
  }
}

export class ServicioObtenerTourReserva implements ObtenerTourReserva {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarToursReservables,
  ) {}

  async ejecutar(consulta: {
    tourId: number
    visitDate: string
  }): Promise<TourReservaDTO | null> {
    if (!consulta || !esEnteroPositivo(consulta.tourId)) return null
    if (!diaSemanaISO(consulta.visitDate)) return null

    const { repositorioTours, repositorioGuias, ocupacionTours } =
      this.dependencias
    const visitas = await repositorioTours.listarDetalladas()
    const visita = visitas.find((item) => item.id === consulta.tourId)
    if (!visita || !esVisitaGuiadaValida(visita)) return null

    const guia = await repositorioGuias.obtenerDetalle(visita.guideId)
    if (!guia) return null

    const ocupacion = await ocupacionTours.contarOcupadosPorTour(
      [visita.id],
      consulta.visitDate,
    )

    return aTourReservaDTO({
      id: visita.id,
      guideId: visita.guideId,
      maxCapacity: visita.maxCapacity,
      guia: aGuiaOpcionDTO(visita.guia),
      horario: visita.horario,
      idiomas: guia.idiomas.map(aIdiomaDTO),
      cupoOcupado: ocupacion[visita.id] ?? 0,
    })
  }
}
