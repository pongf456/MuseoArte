import { describe, expect, it, vi } from "vitest"
import type { ObraInventario } from "../domain/obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { ServicioConsultarObras } from "./servicio-consultar-obras"

const obras: ObraInventario[] = [
  {
    id: 2,
    name: "Vigía de piedra",
    author: "Tomás Iriarte",
    type: "sculpture",
    artisticMovement: "Arte contemporáneo",
    creationYear: 1984,
    conservationStatus: "Bueno",
    displayDate: null,
    insuredValue: 500000,
    isOwned: true,
    location: { id: 2, name: "Sala de Escultura" },
    ownerMuseum: null,
  },
  {
    id: 1,
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    type: "painting",
    artisticMovement: "Impresionismo",
    creationYear: 1897,
    conservationStatus: "Excelente",
    displayDate: "2026-02-01",
    insuredValue: 900000,
    isOwned: false,
    location: { id: 1, name: "Sala Principal" },
    ownerMuseum: { id: 5, name: "Museo Nacional" },
  },
]

function crearRepositorio(
  lista: ObraInventario[],
): RepositorioObras & {
  listar: ReturnType<typeof vi.fn<() => Promise<ObraInventario[]>>>
} {
  return {
    listar: vi.fn(async () => lista),
    listarEnTransito: vi.fn(async () => []),
    obtenerPorId: vi.fn(async () => null),
    existeUbicacion: vi.fn(async () => true),
    existeMuseoExterno: vi.fn(async () => true),
    crear: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
    reubicarEnTransito: vi.fn(async () => ({
      estado: "obra_no_encontrada" as const,
    })),
  }
}

describe("caso de uso consultar obras", () => {
  it("lista todas las obras ordenadas por nombre", async () => {
    const repositorio = crearRepositorio(obras)
    const servicio = new ServicioConsultarObras({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar()

    expect(repositorio.listar).toHaveBeenCalledTimes(1)
    expect(resultado.map((obra) => obra.id)).toEqual([1, 2])
    expect(resultado[0]).toMatchObject({
      name: "Amanecer sobre la ciénaga",
      location: { id: 1, name: "Sala Principal" },
    })
    expect(resultado[0]).toMatchObject({
      ownerMuseum: { id: 5, name: "Museo Nacional" },
    })
  })

  it("aplica búsqueda normalizada y filtros combinados", async () => {
    const servicio = new ServicioConsultarObras({
      repositorioObras: crearRepositorio(obras),
    })

    const porAutor = await servicio.ejecutar({ busqueda: "camila" })
    expect(porAutor.map((obra) => obra.id)).toEqual([1])

    const combinado = await servicio.ejecutar({
      tipo: "painting",
      corriente: "impresionismo",
      ubicacionId: "1",
      propiedad: "owned",
    })
    expect(combinado).toEqual([])

    const prestada = await servicio.ejecutar({
      propiedad: "borrowed",
      ubicacionId: 1,
    })
    expect(prestada.map((obra) => obra.id)).toEqual([1])
  })

  it("ignora filtros inválidos y devuelve lista vacía sin obras", async () => {
    const servicio = new ServicioConsultarObras({
      repositorioObras: crearRepositorio([]),
    })

    expect(await servicio.ejecutar({ tipo: "unknown" })).toEqual([])
  })
})
