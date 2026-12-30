import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ObraResumenDTO, UbicacionDTO } from "@/modules/inventario"
import type { MuseoExternoDTO } from "@/modules/convenios"
import { GestionObras } from "./gestion-obras"
import type {
  ResultadoRegistrarTransitoObraUI,
  ResultadoRegistroObraUI,
} from "./tipos"

const { toastSuccessMock, toastErrorMock } = vi.hoisted(() => ({
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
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

const obras: ObraResumenDTO[] = [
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
    isOwned: true,
    location: { id: 1, name: "Sala Principal" },
    ownerMuseum: null,
  },
  {
    id: 2,
    name: "Callejón sin sombra",
    author: "Lucía Ferrer",
    type: "photography",
    artisticMovement: "Realismo",
    creationYear: 1968,
    conservationStatus: "Bueno",
    displayDate: null,
    insuredValue: 250000,
    isOwned: false,
    location: { id: 2, name: "Bóveda Norte" },
    ownerMuseum: { id: 5, name: "Museo Nacional de Bellas Artes" },
  },
  {
    id: 3,
    name: "Vigía de piedra",
    author: "Tomás Iriarte",
    type: "sculpture",
    artisticMovement: "Arte contemporáneo",
    creationYear: 1984,
    conservationStatus: "Regular",
    displayDate: null,
    insuredValue: 500000,
    isOwned: true,
    location: { id: 1, name: "Sala Principal" },
    ownerMuseum: null,
  },
]

const ubicaciones: UbicacionDTO[] = [
  { id: 1, name: "Sala Principal", type: "room" },
  { id: 2, name: "Bóveda Norte", type: "vault" },
]

const museosExternos: MuseoExternoDTO[] = [
  { id: 5, name: "Museo Nacional de Bellas Artes" },
]

const accionRegistrarObraMock =
  vi.fn<(datos: unknown) => Promise<ResultadoRegistroObraUI>>()
const accionRegistrarTransitoMock =
  vi.fn<(datos: unknown) => Promise<ResultadoRegistrarTransitoObraUI>>()

type OpcionesGestion = {
  ubicaciones?: UbicacionDTO[]
  museosExternos?: MuseoExternoDTO[]
}

function renderGestion(
  obrasIniciales: ObraResumenDTO[] = obras,
  esEncargadoInventario = false,
  opciones: OpcionesGestion = {},
) {
  return render(
    <GestionObras
      obrasIniciales={obrasIniciales}
      esEncargadoInventario={esEncargadoInventario}
      ubicaciones={opciones.ubicaciones ?? ubicaciones}
      museosExternos={opciones.museosExternos ?? museosExternos}
      itemsPendientesIniciales={[]}
      accionRegistrarObra={accionRegistrarObraMock}
      accionRegistrarTransito={accionRegistrarTransitoMock}
    />,
  )
}

async function seleccionarFiltro(etiqueta: string, opcion: RegExp) {
  fireEvent.click(screen.getByRole("combobox", { name: etiqueta }))
  const item = await screen.findByRole("option", { name: opcion })
  fireEvent.pointerDown(item)
  fireEvent.click(item)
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

async function abrirFormulario() {
  fireEvent.click(screen.getByRole("button", { name: "Nueva obra" }))
  return screen.findByRole("dialog")
}

function llenarFormularioPropia(dialogo: HTMLElement) {
  fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
    target: { value: "  Mural del río  " },
  })
  fireEvent.change(within(dialogo).getByLabelText(/Autor/), {
    target: { value: "  Elena Ríos  " },
  })
  fireEvent.change(within(dialogo).getByLabelText(/Corriente artística/), {
    target: { value: "  Muralismo  " },
  })
  fireEvent.change(within(dialogo).getByLabelText(/Estado de conservación/), {
    target: { value: "  Bueno  " },
  })
  fireEvent.change(within(dialogo).getByLabelText(/Año de creación/), {
    target: { value: "1984" },
  })
  fireEvent.change(within(dialogo).getByLabelText(/Valor asegurado/), {
    target: { value: "120000" },
  })
}

describe("consulta y registro de obras del inventario", () => {
  beforeEach(() => {
    accionRegistrarObraMock.mockReset()
    accionRegistrarTransitoMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra la información principal sin acciones de escritura al curador", () => {
    renderGestion()

    expect(screen.getByText("3 obras")).toBeTruthy()
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.getByText("Camila Rendón")).toBeTruthy()
    expect(screen.getAllByText("Sala Principal").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Propia").length).toBe(2)
    expect(screen.getByText("Prestada")).toBeTruthy()

    const fila = screen.getByText("Callejón sin sombra").closest("tr")
    expect(fila).toBeTruthy()
    if (fila) {
      expect(within(fila).getByText("Lucía Ferrer")).toBeTruthy()
      expect(within(fila).getByText("Fotografía")).toBeTruthy()
      expect(within(fila).getByText("Bóveda Norte")).toBeTruthy()
    }

    const enlace = screen.getByRole("link", {
      name: "Amanecer sobre la ciénaga",
    })
    expect(enlace.getAttribute("href")).toBe("/admin/obras/1")
    expect(
      screen
        .getByRole("link", { name: "Ver detalle de Vigía de piedra" })
        .getAttribute("href"),
    ).toBe("/admin/obras/3")

    expect(screen.queryByRole("button", { name: /Nueva obra/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Editar/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Eliminar/i })).toBeNull()
    expect(screen.queryByText("Tránsito de obras prestadas")).toBeNull()
  })

  it("busca por nombre o autor ignorando tildes y mayúsculas", () => {
    renderGestion()

    const buscar = screen.getByLabelText("Buscar por nombre o autor")
    fireEvent.change(buscar, { target: { value: "lucia" } })
    expect(screen.getByText("Callejón sin sombra")).toBeTruthy()
    expect(screen.queryByText("Amanecer sobre la ciénaga")).toBeNull()
    expect(screen.getByText("1 de 3 obras")).toBeTruthy()

    fireEvent.change(buscar, { target: { value: "CIENAGA" } })
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.queryByText("Callejón sin sombra")).toBeNull()
  })

  it("combina filtros de tipo, corriente, ubicación y propiedad", async () => {
    renderGestion()

    await seleccionarFiltro("Tipo", /^Pintura$/)
    await waitFor(() =>
      expect(screen.queryByText("Callejón sin sombra")).toBeNull(),
    )
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()

    await seleccionarFiltro("Corriente artística", /^Impresionismo$/)
    await seleccionarFiltro("Ubicación", /^Sala Principal$/)
    await seleccionarFiltro("Propiedad", /^Propia$/)
    await waitFor(() =>
      expect(screen.getByText("1 de 3 obras")).toBeTruthy(),
    )
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()

    await seleccionarFiltro("Propiedad", /^Prestada$/)
    await waitFor(() =>
      expect(screen.getByText("Sin resultados")).toBeTruthy(),
    )
    expect(screen.queryByText("Amanecer sobre la ciénaga")).toBeNull()
  })

  it("muestra estado vacío de filtros y limpia filtros", async () => {
    renderGestion()

    fireEvent.change(screen.getByLabelText("Buscar por nombre o autor"), {
      target: { value: "inexistente" },
    })
    expect(screen.getByText("Sin resultados")).toBeTruthy()

    const botonesLimpiar = screen.getAllByRole("button", {
      name: "Limpiar filtros",
    })
    fireEvent.click(botonesLimpiar[botonesLimpiar.length - 1])

    expect(screen.getByText("3 obras")).toBeTruthy()
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.getByText("Callejón sin sombra")).toBeTruthy()
  })

  it("muestra estado vacío con botón de registro para el encargado con ubicaciones", () => {
    renderGestion([], true)

    expect(screen.getByText("Aún no hay obras registradas")).toBeTruthy()
    const registrar = screen.getByRole("button", {
      name: "Registrar primera obra",
    }) as HTMLButtonElement
    expect(registrar.disabled).toBe(false)
    expect(screen.queryByRole("button", { name: "Nueva obra" })).toBeTruthy()
  })

  it("indica gestionar ubicaciones y museos externos antes de registrar si faltan", () => {
    renderGestion([], true, { ubicaciones: [], museosExternos: [] })

    expect(screen.getByText("Aún no hay obras registradas")).toBeTruthy()
    const nueva = screen.getByRole("button", {
      name: "Nueva obra",
    }) as HTMLButtonElement
    expect(nueva.disabled).toBe(true)
    expect(
      screen.getAllByText(/No hay ubicaciones registradas/i).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getByText(
        /Para registrar obras prestadas, un curador debe gestionar primero los museos externos/i,
      ),
    ).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Registrar primera obra" }),
    ).toBeNull()
  })

  it("no muestra acceso a registro para el curador en estado vacío", () => {
    renderGestion([], false)

    expect(screen.getByText("Aún no hay obras registradas")).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Registrar primera obra" }),
    ).toBeNull()
    expect(screen.queryByRole("button", { name: "Nueva obra" })).toBeNull()
  })

  it("valida campos obligatorios y reglas de negocio en el formulario", async () => {
    renderGestion(obras, true)
    const dialogo = await abrirFormulario()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar obra" }),
    )

    expect(
      await screen.findByText("Ingresa el nombre de la obra"),
    ).toBeTruthy()
    expect(
      await screen.findByText(
        "Selecciona un tipo de obra válido (Pintura, Escultura o Fotografía).",
      ),
    ).toBeTruthy()
    expect(
      await screen.findByText("Ingresa un año de creación entre 1 y 9999."),
    ).toBeTruthy()
    expect(
      await screen.findByText(
        "Ingresa un valor asegurado mayor o igual a 0.",
      ),
    ).toBeTruthy()
    expect(
      await screen.findByText("Selecciona una ubicación para la obra."),
    ).toBeTruthy()
    expect(accionRegistrarObraMock).not.toHaveBeenCalled()
    expect(toastErrorMock).toHaveBeenCalledWith("Revisa los datos de la obra.")
  })

  it("condiciona el museo externo a obra prestada", async () => {
    renderGestion(obras, true)
    const dialogo = await abrirFormulario()

    const propia = within(dialogo).getByRole("checkbox", {
      name: /Obra propia/,
    }) as HTMLInputElement
    expect(propia.getAttribute("aria-checked")).toBe("true")
    expect(
      within(dialogo).queryByText("Museo externo propietario"),
    ).toBeNull()

    fireEvent.click(propia)
    expect(
      await within(dialogo).findByText("Museo externo propietario"),
    ).toBeTruthy()
    expect(
      within(dialogo).getByRole("combobox", {
        name: /Museo externo propietario/,
      }),
    ).toBeTruthy()

    llenarFormularioPropia(dialogo)
    await seleccionarEnDialogo(dialogo, /^Tipo/, /^Pintura$/)
    await seleccionarEnDialogo(dialogo, /^Ubicación/, /^Sala Principal$/)
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar obra" }),
    )
    expect(
      await screen.findByText(
        "Selecciona el museo externo propietario de la obra prestada.",
      ),
    ).toBeTruthy()
    expect(accionRegistrarObraMock).not.toHaveBeenCalled()
  })

  it("registra una obra propia válida, cierra el diálogo y actualiza el listado", async () => {
    accionRegistrarObraMock.mockResolvedValue({
      ok: true,
      obra: {
        id: 31,
        name: "Mural del río",
        author: "Elena Ríos",
        type: "sculpture",
        artisticMovement: "Muralismo",
        creationYear: 1984,
        conservationStatus: "Bueno",
        displayDate: null,
        insuredValue: 120000,
        isOwned: true,
        location: { id: 1, name: "Sala Principal" },
        ownerMuseum: null,
      },
    })
    renderGestion(obras, true)
    const dialogo = await abrirFormulario()
    llenarFormularioPropia(dialogo)
    await seleccionarEnDialogo(dialogo, /^Tipo/, /^Escultura$/)
    await seleccionarEnDialogo(dialogo, /^Ubicación/, /^Sala Principal$/)
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar obra" }),
    )

    await waitFor(() =>
      expect(accionRegistrarObraMock).toHaveBeenCalledWith({
        name: "Mural del río",
        author: "Elena Ríos",
        type: "sculpture",
        artisticMovement: "Muralismo",
        conservationStatus: "Bueno",
        creationYear: 1984,
        displayDate: "",
        insuredValue: 120000,
        isOwned: true,
        locationId: 1,
        ownerMuseumId: null,
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("Mural del río")).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró «Mural del río».",
    )
  })

  it("muestra el error de validación del servidor junto al campo", async () => {
    accionRegistrarObraMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la obra.",
      errores: { name: "Ya existe una obra con ese nombre." },
    })
    renderGestion(obras, true)
    const dialogo = await abrirFormulario()
    llenarFormularioPropia(dialogo)
    await seleccionarEnDialogo(dialogo, /^Tipo/, /^Pintura$/)
    await seleccionarEnDialogo(dialogo, /^Ubicación/, /^Sala Principal$/)
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar obra" }),
    )

    expect(
      await within(dialogo).findByText("Ya existe una obra con ese nombre."),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith("Revisa los datos de la obra.")
  })

  it("protege contra envíos duplicados mientras se guarda", async () => {
    let resolver: (resultado: ResultadoRegistroObraUI) => void = () => {}
    accionRegistrarObraMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion(obras, true)
    const dialogo = await abrirFormulario()
    llenarFormularioPropia(dialogo)
    await seleccionarEnDialogo(dialogo, /^Tipo/, /^Pintura$/)
    await seleccionarEnDialogo(dialogo, /^Ubicación/, /^Sala Principal$/)
    const guardar = within(dialogo).getByRole("button", {
      name: "Guardar obra",
    })
    fireEvent.click(guardar)
    fireEvent.click(guardar)

    await waitFor(() =>
      expect(accionRegistrarObraMock).toHaveBeenCalledTimes(1),
    )
    expect((guardar as HTMLButtonElement).disabled).toBe(true)

    resolver({
      ok: true,
      obra: {
        id: 31,
        name: "Mural del río",
        author: "Elena Ríos",
        type: "painting",
        artisticMovement: "Muralismo",
        creationYear: 1984,
        conservationStatus: "Bueno",
        displayDate: null,
        insuredValue: 120000,
        isOwned: true,
        location: { id: 1, name: "Sala Principal" },
        ownerMuseum: null,
      },
    })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })
})
