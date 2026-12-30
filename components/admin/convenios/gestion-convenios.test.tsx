import type { ReactNode } from "react"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ExposicionDTO } from "@/modules/catalogo"
import type {
  ConvenioListadoDTO,
  FiltrosConvenios,
  MuseoExternoDTO,
} from "@/modules/convenios"
import type { ObraResumenDTO } from "@/modules/inventario"
import { formatearFecha } from "@/lib/portal/formato"
import { GestionConvenios } from "./gestion-convenios"
import type { ResultadoSolicitudPrestamoUI } from "./tipos"

const { toastSuccessMock, toastErrorMock, routerPushMock } = vi.hoisted(() => ({
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
  routerPushMock: vi.fn(),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

const accionSolicitarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoSolicitudPrestamoUI>>()

const convenios: ConvenioListadoDTO[] = [
  {
    id: 2,
    status: "requested",
    startDate: "2026-05-01",
    endDate: "2026-08-01",
    externalMuseum: { id: 5, name: "Museo Nacional" },
    exhibition: { id: 3, title: "Luz y materia", type: "temporary" },
  },
  {
    id: 1,
    status: "formalized",
    startDate: "2026-03-01",
    endDate: "2026-06-01",
    externalMuseum: { id: 8, name: "Museo de Arte Moderno" },
    exhibition: { id: 4, title: "Materia y forma", type: "temporary" },
  },
]

const museos: MuseoExternoDTO[] = [
  { id: 5, name: "Museo Nacional" },
  { id: 8, name: "Museo de Arte Moderno" },
  { id: 9, name: "Museo sin obras prestadas" },
]

const exposiciones: ExposicionDTO[] = [
  {
    id: 3,
    title: "Luz y materia",
    type: "temporary",
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 4,
    title: "Materia y forma",
    type: "temporary",
    startDate: "2026-07-01",
    endDate: "2026-09-30",
    ticketPrice: 0,
  },
]

const obras: ObraResumenDTO[] = [
  {
    id: 10,
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    type: "painting",
    artisticMovement: "Impresionismo",
    creationYear: 1897,
    conservationStatus: "Excelente",
    displayDate: null,
    insuredValue: 900000,
    isOwned: false,
    location: { id: 1, name: "Sala Principal" },
    ownerMuseum: { id: 5, name: "Museo Nacional" },
  },
  {
    id: 11,
    name: "Vigía de piedra",
    author: "Tomás Iriarte",
    type: "sculpture",
    artisticMovement: "Arte contemporáneo",
    creationYear: 1984,
    conservationStatus: "Bueno",
    displayDate: null,
    insuredValue: 500000,
    isOwned: true,
    location: { id: 1, name: "Sala Principal" },
    ownerMuseum: null,
  },
  {
    id: 12,
    name: "Retrato ajeno",
    author: "Lucía Ferrer",
    type: "photography",
    artisticMovement: "Realismo",
    creationYear: 1968,
    conservationStatus: "Bueno",
    displayDate: null,
    insuredValue: 250000,
    isOwned: false,
    location: { id: 2, name: "Bóveda Norte" },
    ownerMuseum: { id: 8, name: "Museo de Arte Moderno" },
  },
]

function renderGestion(opciones: {
  conveniosIniciales?: ConvenioListadoDTO[]
  museosExternos?: MuseoExternoDTO[]
  exposicionesTemporales?: ExposicionDTO[]
  obras?: ObraResumenDTO[]
  filtros?: FiltrosConvenios
  hayFiltros?: boolean
} = {}) {
  return render(
    <GestionConvenios
      conveniosIniciales={opciones.conveniosIniciales ?? convenios}
      museosExternos={opciones.museosExternos ?? museos}
      exposicionesTemporales={opciones.exposicionesTemporales ?? exposiciones}
      obras={opciones.obras ?? obras}
      accionSolicitar={accionSolicitarMock}
      filtros={opciones.filtros}
      hayFiltros={opciones.hayFiltros}
    />,
  )
}

async function abrirSolicitud() {
  fireEvent.click(screen.getByRole("button", { name: "Nueva solicitud" }))
  return screen.findByRole("dialog")
}

async function seleccionarEnDialogo(
  dialogo: HTMLElement,
  etiqueta: RegExp,
  opcion: RegExp,
) {
  fireEvent.click(within(dialogo).getByRole("combobox", { name: etiqueta }))
  const item = await screen.findByRole("option", { name: opcion })
  fireEvent.pointerDown(item)
  fireEvent.click(item)
}

function llenarFormulario(
  dialogo: HTMLElement,
  opciones: { museo?: RegExp; exposicion?: RegExp; obra?: RegExp } = {},
) {
  fireEvent.change(within(dialogo).getByLabelText(/Fecha de inicio/), {
    target: { value: "2026-03-01" },
  })
  fireEvent.change(within(dialogo).getByLabelText(/Fecha de fin/), {
    target: { value: "2026-06-30" },
  })
  fireEvent.click(
    within(dialogo).getByRole("checkbox", {
      name: opciones.obra ?? /Amanecer sobre la ciénaga/,
    }),
  )
}

describe("gestión de convenios de préstamo", () => {
  beforeEach(() => {
    accionSolicitarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
    routerPushMock.mockReset()
  })

  it("muestra estado vacío con acción sugerida cuando no hay convenios", () => {
    renderGestion({ conveniosIniciales: [] })

    expect(
      screen.getByText("Aún no hay convenios de préstamo"),
    ).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
    expect(
      screen.getByRole("button", { name: "Crear primera solicitud" }),
    ).toBeTruthy()
  })

  it("muestra estado vacío específico cuando los filtros no devuelven resultados", () => {
    renderGestion({ conveniosIniciales: [], hayFiltros: true })

    expect(
      screen.getByText("No encontramos convenios con estos filtros"),
    ).toBeTruthy()
    expect(screen.queryByText("Aún no hay convenios de préstamo")).toBeNull()
    const enlacesLimpiar = screen.getAllByRole("link", {
      name: "Limpiar filtros",
    })
    expect(enlacesLimpiar.length).toBeGreaterThan(0)
    for (const enlace of enlacesLimpiar) {
      expect(enlace.getAttribute("href")).toBe("/admin/convenios")
    }
    expect(screen.queryByRole("table")).toBeNull()
  })

  it("renderiza los filtros por estado, museo, exposición y búsqueda con query GET", () => {
    renderGestion({
      filtros: {
        estado: "formalized",
        externalMuseumId: 8,
        exhibitionId: 4,
        busqueda: "Materia",
      },
      hayFiltros: true,
    })

    const formulario = screen.getByRole("search", {
      name: "Filtrar convenios de préstamo",
    })
    expect(formulario.getAttribute("method")).toBe("get")
    expect(formulario.getAttribute("action")).toBe("/admin/convenios")

    const busqueda = screen.getByLabelText("Buscar") as HTMLInputElement
    expect(busqueda.name).toBe("q")
    expect(busqueda.value).toBe("Materia")

    const estado = screen.getByLabelText("Estado") as HTMLSelectElement
    expect(estado.name).toBe("estado")
    expect(estado.value).toBe("formalized")
    expect(
      within(estado)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Todos los estados",
      "Solicitado",
      "Aprobado",
      "Rechazado",
      "Formalizado",
      "Cerrado",
    ])

    const museo = screen.getByLabelText("Museo externo") as HTMLSelectElement
    expect(museo.name).toBe("museo")
    expect(museo.value).toBe("8")
    expect(within(museo).getByRole("option", { name: "Museo Nacional" })).toBeTruthy()
    expect(
      within(museo).getByRole("option", { name: "Museo de Arte Moderno" }),
    ).toBeTruthy()

    const exposicion = screen.getByLabelText(
      "Exposición",
    ) as HTMLSelectElement
    expect(exposicion.name).toBe("exposicion")
    expect(exposicion.value).toBe("4")
    expect(
      within(exposicion).getByRole("option", { name: "Materia y forma" }),
    ).toBeTruthy()

    expect(
      screen.getByRole("button", { name: "Filtrar" }).getAttribute("type"),
    ).toBe("submit")
    expect(
      screen.getByRole("link", { name: "Limpiar filtros" }).getAttribute("href"),
    ).toBe("/admin/convenios")
  })

  it("oculta el enlace de limpiar filtros cuando no hay filtros activos", () => {
    renderGestion()

    expect(screen.getByRole("search")).toBeTruthy()
    expect(screen.queryByRole("link", { name: "Limpiar filtros" })).toBeNull()
  })

  it("lista convenios con museo, exposición, fechas y estado, y enlaza al detalle", () => {
    renderGestion()

    const filas = screen.getAllByRole("row").slice(1)
    expect(filas).toHaveLength(2)
    expect(within(filas[0]).getByText("Museo de Arte Moderno")).toBeTruthy()
    expect(within(filas[0]).getByText("Materia y forma")).toBeTruthy()
    expect(within(filas[0]).getByText("Formalizado")).toBeTruthy()
    expect(
      within(filas[0]).getByText(
        `${formatearFecha("2026-03-01")} – ${formatearFecha("2026-06-01")}`,
      ),
    ).toBeTruthy()
    expect(within(filas[1]).getByText("Museo Nacional")).toBeTruthy()
    expect(within(filas[1]).getByText("Solicitado")).toBeTruthy()

    const enlace = screen.getByRole("link", {
      name: "Ver detalle del convenio #2",
    })
    expect(enlace.getAttribute("href")).toBe("/admin/convenios/2")
  })

  it("valida campos obligatorios del formulario sin llamar a la acción", async () => {
    renderGestion()
    const dialogo = await abrirSolicitud()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar solicitud" }),
    )

    expect(
      await screen.findByText("Selecciona el museo externo."),
    ).toBeTruthy()
    expect(
      await screen.findByText("Selecciona la exposición temporal."),
    ).toBeTruthy()
    expect(
      await screen.findByText("Ingresa la fecha de inicio del préstamo."),
    ).toBeTruthy()
    expect(
      await screen.findByText("Ingresa la fecha de fin del préstamo."),
    ).toBeTruthy()
    expect(
      await screen.findByText(
        "Selecciona al menos una obra para solicitar el préstamo.",
      ),
    ).toBeTruthy()
    expect(accionSolicitarMock).not.toHaveBeenCalled()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "Revisa los datos de la solicitud de préstamo.",
    )
  })

  it("indica gestionar primero museos y exposiciones cuando faltan", async () => {
    renderGestion({
      museosExternos: [],
      exposicionesTemporales: [],
    })
    const dialogo = await abrirSolicitud()

    expect(
      within(dialogo).getByText(/No hay museos externos registrados/),
    ).toBeTruthy()
    expect(
      within(dialogo)
        .getByRole("link", { name: "museos externos" })
        .getAttribute("href"),
    ).toBe("/admin/museos-externos")
    expect(
      within(dialogo).getByText(/No hay exposiciones temporales disponibles/),
    ).toBeTruthy()
    expect(
      within(dialogo)
        .getByRole("link", { name: "exposiciones" })
        .getAttribute("href"),
    ).toBe("/admin/exposiciones")
  })

  it("filtra obras prestadas por museo, limpia la selección al cambiar de museo y guarda", async () => {
    accionSolicitarMock.mockResolvedValue({ ok: true, convenioId: 9 })
    renderGestion()
    const dialogo = await abrirSolicitud()

    await seleccionarEnDialogo(dialogo, /^Museo externo/, /^Museo Nacional$/)

    expect(within(dialogo).getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(within(dialogo).queryByText("Retrato ajeno")).toBeNull()
    expect(within(dialogo).queryByText("Vigía de piedra")).toBeNull()
    expect(
      within(dialogo).queryByRole("checkbox", { name: /Vigía de piedra/ }),
    ).toBeNull()

    fireEvent.click(
      within(dialogo).getByRole("checkbox", {
        name: /Amanecer sobre la ciénaga/,
      }),
    )

    await seleccionarEnDialogo(
      dialogo,
      /^Museo externo/,
      /^Museo de Arte Moderno$/,
    )
    expect(within(dialogo).queryByText("Amanecer sobre la ciénaga")).toBeNull()
    expect(within(dialogo).getByText("Retrato ajeno")).toBeTruthy()

    await seleccionarEnDialogo(dialogo, /^Exposición temporal/, /^Luz y materia$/)
    fireEvent.change(within(dialogo).getByLabelText(/Fecha de inicio/), {
      target: { value: "2026-03-01" },
    })
    fireEvent.change(within(dialogo).getByLabelText(/Fecha de fin/), {
      target: { value: "2026-06-30" },
    })
    fireEvent.click(
      within(dialogo).getByRole("checkbox", { name: /Retrato ajeno/ }),
    )
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar solicitud" }),
    )

    await waitFor(() =>
      expect(accionSolicitarMock).toHaveBeenCalledWith({
        externalMuseumId: 8,
        exhibitionId: 3,
        startDate: "2026-03-01",
        endDate: "2026-06-30",
        artworkIds: [12],
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró la solicitud de préstamo.",
    )
    expect(routerPushMock).toHaveBeenCalledWith("/admin/convenios/9")
  })

  it("muestra estado vacío de obras elegibles para un museo sin obras prestadas", async () => {
    renderGestion()
    const dialogo = await abrirSolicitud()

    await seleccionarEnDialogo(
      dialogo,
      /^Museo externo/,
      /^Museo sin obras prestadas$/,
    )

    expect(within(dialogo).getByText("Sin obras elegibles")).toBeTruthy()
    expect(
      within(dialogo)
        .getByRole("link", { name: "obras prestadas" })
        .getAttribute("href"),
    ).toBe("/admin/obras")
  })

  it("muestra errores de validación del servidor junto al campo", async () => {
    accionSolicitarMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la solicitud de préstamo.",
      errores: {
        endDate: "La fecha de fin debe ser posterior a la fecha de inicio.",
      },
    })
    renderGestion()
    const dialogo = await abrirSolicitud()
    await seleccionarEnDialogo(dialogo, /^Museo externo/, /^Museo Nacional$/)
    await seleccionarEnDialogo(dialogo, /^Exposición temporal/, /^Luz y materia$/)
    llenarFormulario(dialogo)

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar solicitud" }),
    )

    expect(
      await within(dialogo).findByText(
        "La fecha de fin debe ser posterior a la fecha de inicio.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalled()
  })

  it("muestra el mensaje de convenio duplicado y no redirige", async () => {
    accionSolicitarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje:
        "Ya existe un convenio de préstamo para esta exposición y museo externo.",
    })
    renderGestion()
    const dialogo = await abrirSolicitud()
    await seleccionarEnDialogo(dialogo, /^Museo externo/, /^Museo Nacional$/)
    await seleccionarEnDialogo(dialogo, /^Exposición temporal/, /^Luz y materia$/)
    llenarFormulario(dialogo)

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar solicitud" }),
    )

    expect(
      await within(dialogo).findByText(
        "Ya existe un convenio de préstamo para esta exposición y museo externo.",
      ),
    ).toBeTruthy()
    expect(routerPushMock).not.toHaveBeenCalled()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "Ya existe un convenio de préstamo para esta exposición y museo externo.",
    )
  })

  it("protege contra envíos duplicados mientras se guarda", async () => {
    let resolver: (resultado: ResultadoSolicitudPrestamoUI) => void = () => {}
    accionSolicitarMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion()
    const dialogo = await abrirSolicitud()
    await seleccionarEnDialogo(dialogo, /^Museo externo/, /^Museo Nacional$/)
    await seleccionarEnDialogo(dialogo, /^Exposición temporal/, /^Luz y materia$/)
    llenarFormulario(dialogo)

    const guardar = within(dialogo).getByRole("button", {
      name: "Guardar solicitud",
    })
    fireEvent.click(guardar)
    fireEvent.click(guardar)

    await waitFor(() =>
      expect(accionSolicitarMock).toHaveBeenCalledTimes(1),
    )
    expect((guardar as HTMLButtonElement).disabled).toBe(true)

    resolver({ ok: true, convenioId: 9 })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("muestra error comprensible si la acción falla inesperadamente", async () => {
    accionSolicitarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    renderGestion()
    const dialogo = await abrirSolicitud()
    await seleccionarEnDialogo(dialogo, /^Museo externo/, /^Museo Nacional$/)
    await seleccionarEnDialogo(dialogo, /^Exposición temporal/, /^Luz y materia$/)
    llenarFormulario(dialogo)

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar solicitud" }),
    )

    expect(
      await within(dialogo).findByText(
        "No se pudo registrar la solicitud de préstamo. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "No se pudo registrar la solicitud de préstamo. Inténtalo de nuevo.",
    )
    expect(screen.getByRole("dialog")).toBeTruthy()
  })
})
