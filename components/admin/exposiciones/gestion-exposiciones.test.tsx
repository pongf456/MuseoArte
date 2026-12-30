import type { ReactNode } from "react"
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ExposicionDTO } from "@/modules/catalogo"
import { GestionExposiciones } from "./gestion-exposiciones"
import type {
  ResultadoActualizarExposicionUI,
  ResultadoEliminarExposicionUI,
  ResultadoRegistroExposicionUI,
} from "./tipos"

const { toastSuccessMock, toastErrorMock } = vi.hoisted(() => ({
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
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

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

const accionRegistrarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoRegistroExposicionUI>>()
const accionActualizarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoActualizarExposicionUI>>()
const accionEliminarMock =
  vi.fn<(id: unknown) => Promise<ResultadoEliminarExposicionUI>>()

const exposiciones: ExposicionDTO[] = [
  {
    id: 1,
    title: "Luz y materia",
    type: "temporary",
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 2,
    title: "Colección permanente",
    type: "permanent",
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
]

function renderGestion(exposicionesIniciales: ExposicionDTO[] = exposiciones) {
  return render(
    <GestionExposiciones
      exposicionesIniciales={exposicionesIniciales}
      accionRegistrar={accionRegistrarMock}
      accionActualizar={accionActualizarMock}
      accionEliminar={accionEliminarMock}
    />,
  )
}

function abrirNueva() {
  fireEvent.click(screen.getByRole("button", { name: "Nueva exposición" }))
  return screen.findByRole("dialog")
}

function abrirEdicion(titulo: string) {
  fireEvent.click(screen.getByRole("button", { name: `Editar ${titulo}` }))
  return screen.findByRole("dialog")
}

function abrirCancelacion(titulo: string) {
  fireEvent.click(screen.getByRole("button", { name: `Cancelar ${titulo}` }))
  return screen.findByRole("alertdialog")
}

describe("gestión de exposiciones", () => {
  beforeEach(() => {
    accionRegistrarMock.mockReset()
    accionActualizarMock.mockReset()
    accionEliminarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra estado vacío cuando no hay exposiciones", () => {
    renderGestion([])

    expect(screen.getByText("Aún no hay exposiciones registradas")).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
    expect(
      screen.getByRole("button", { name: "Nueva exposición" }),
    ).toBeTruthy()
  })

  it("lista tipo, fechas y precio, y permite buscar por título", () => {
    renderGestion()

    const filas = screen.getAllByRole("row").slice(1)
    expect(filas).toHaveLength(2)
    expect(within(filas[0]).getByText("Luz y materia")).toBeTruthy()
    expect(within(filas[0]).getByText("Temporal")).toBeTruthy()
    expect(
      within(filas[0]).getByText(/15 de marzo de 2026/),
    ).toBeTruthy()
    expect(within(filas[0]).getByText("$ 25.000")).toBeTruthy()
    expect(within(filas[1]).getByText("Colección permanente")).toBeTruthy()
    expect(within(filas[1]).getByText("Permanente")).toBeTruthy()
    expect(within(filas[1]).getByText("Sin fechas")).toBeTruthy()
    expect(within(filas[1]).getByText("Gratuita")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Buscar exposiciones"), {
      target: { value: "permanente" },
    })
    expect(screen.queryByText("Luz y materia")).toBeNull()
    expect(screen.getByText("Colección permanente")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Buscar exposiciones"), {
      target: { value: "inexistente" },
    })
    expect(screen.getByText("Sin resultados")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Limpiar búsqueda" }))
    expect(screen.getByText("Luz y materia")).toBeTruthy()
  })

  it("enlaza al detalle de cada exposición", () => {
    renderGestion()

    const enlace = screen.getByRole("link", {
      name: "Ver detalle de Luz y materia",
    })
    expect(enlace.getAttribute("href")).toBe("/admin/exposiciones/1")
  })

  it("valida título obligatorio y longitud máxima sin llamar a la acción", async () => {
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar exposición" }),
    )
    expect(
      await screen.findByText("Ingresa el título de la exposición"),
    ).toBeTruthy()

    fireEvent.change(within(dialogo).getByLabelText(/Título/), {
      target: { value: "a".repeat(201) },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar exposición" }),
    )
    expect(
      await screen.findByText("El título no puede superar los 200 caracteres"),
    ).toBeTruthy()
    expect(accionRegistrarMock).not.toHaveBeenCalled()
  })

  it("condiciona las fechas al tipo y valida temporal sin fechas", async () => {
    renderGestion()
    const dialogo = await abrirNueva()

    expect(within(dialogo).queryByLabelText(/Fecha de inicio/)).toBeNull()
    fireEvent.change(within(dialogo).getByLabelText(/Título/), {
      target: { value: "Exposición temporal" },
    })
    fireEvent.click(within(dialogo).getByRole("radio", { name: /^Temporal/ }))
    expect(within(dialogo).getByLabelText(/Fecha de inicio/)).toBeTruthy()
    expect(within(dialogo).getByLabelText(/Fecha de fin/)).toBeTruthy()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar exposición" }),
    )
    expect(
      await screen.findByText("Ingresa la fecha de inicio de la exposición."),
    ).toBeTruthy()
    expect(
      await screen.findByText("Ingresa la fecha de fin de la exposición."),
    ).toBeTruthy()

    fireEvent.click(
      within(dialogo).getByRole("radio", { name: /^Permanente/ }),
    )
    expect(within(dialogo).queryByLabelText(/Fecha de inicio/)).toBeNull()
    expect(accionRegistrarMock).not.toHaveBeenCalled()
  })

  it("rechaza fin igual o anterior al inicio y precio negativo", async () => {
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Título/), {
      target: { value: "Temporal inválida" },
    })
    fireEvent.click(within(dialogo).getByRole("radio", { name: /^Temporal/ }))
    fireEvent.change(within(dialogo).getByLabelText(/Fecha de inicio/), {
      target: { value: "2026-06-30" },
    })
    fireEvent.change(within(dialogo).getByLabelText(/Fecha de fin/), {
      target: { value: "2026-06-30" },
    })
    fireEvent.change(within(dialogo).getByLabelText(/Precio base/), {
      target: { value: "-5" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar exposición" }),
    )

    expect(
      await screen.findByText(
        "La fecha de fin debe ser posterior a la fecha de inicio.",
      ),
    ).toBeTruthy()
    expect(
      await screen.findByText(
        "El precio debe ser un número mayor o igual a 0.",
      ),
    ).toBeTruthy()
    expect(accionRegistrarMock).not.toHaveBeenCalled()
  })

  it("registra una exposición permanente sin fechas y actualiza la tabla", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: true,
      exposicion: {
        id: 9,
        title: "Nueva permanente",
        type: "permanent",
        startDate: null,
        endDate: null,
        ticketPrice: 0,
      },
    })
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Título/), {
      target: { value: "  Nueva permanente  " },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar exposición" }),
    )

    await waitFor(() =>
      expect(accionRegistrarMock).toHaveBeenCalledWith({
        title: "Nueva permanente",
        type: "permanent",
        startDate: "",
        endDate: "",
        ticketPrice: 0,
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("Nueva permanente")).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró «Nueva permanente».",
    )
  })

  it("registra una exposición temporal con fechas válidas", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: true,
      exposicion: {
        id: 10,
        title: "Temporal nueva",
        type: "temporary",
        startDate: "2026-08-01",
        endDate: "2026-09-01",
        ticketPrice: 15000,
      },
    })
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Título/), {
      target: { value: "Temporal nueva" },
    })
    fireEvent.click(within(dialogo).getByRole("radio", { name: /^Temporal/ }))
    fireEvent.change(within(dialogo).getByLabelText(/Fecha de inicio/), {
      target: { value: "2026-08-01" },
    })
    fireEvent.change(within(dialogo).getByLabelText(/Fecha de fin/), {
      target: { value: "2026-09-01" },
    })
    fireEvent.change(within(dialogo).getByLabelText(/Precio base/), {
      target: { value: "15000" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar exposición" }),
    )

    await waitFor(() =>
      expect(accionRegistrarMock).toHaveBeenCalledWith({
        title: "Temporal nueva",
        type: "temporary",
        startDate: "2026-08-01",
        endDate: "2026-09-01",
        ticketPrice: 15000,
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    const fila = screen.getByText("Temporal nueva").closest("tr")
    expect(fila).toBeTruthy()
    expect(within(fila as HTMLElement).getByText("Temporal")).toBeTruthy()
    expect(within(fila as HTMLElement).getByText(/1 de agosto de 2026/)).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró «Temporal nueva».",
    )
  })

  it("muestra errores de validación del servidor junto al campo", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la exposición.",
      errores: { title: "Título no permitido." },
    })
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Título/), {
      target: { value: "Exposición" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar exposición" }),
    )

    expect(
      await within(dialogo).findByText("Título no permitido."),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("muestra el error de duplicado y protege contra envíos duplicados", async () => {
    let resolver: (resultado: ResultadoRegistroExposicionUI) => void = () => {}
    accionRegistrarMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Título/), {
      target: { value: "Exposición repetida" },
    })
    const guardar = within(dialogo).getByRole("button", {
      name: "Guardar exposición",
    })
    fireEvent.click(guardar)
    fireEvent.click(guardar)

    await waitFor(() =>
      expect(accionRegistrarMock).toHaveBeenCalledTimes(1),
    )
    expect((guardar as HTMLButtonElement).disabled).toBe(true)

    resolver({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe una exposición con ese título.",
    })
    expect(
      await within(dialogo).findByText(
        "Ya existe una exposición con ese título.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  it("edita una exposición y permite guardar sin cambios", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: true,
      exposicion: {
        ...exposiciones[0],
        title: "Luz y materia renovada",
      },
    })
    renderGestion()
    let dialogo = await abrirEdicion("Luz y materia")

    const campo = within(dialogo).getByLabelText(/Título/) as HTMLInputElement
    expect(campo.value).toBe("Luz y materia")
    expect(
      (within(dialogo).getByLabelText(/Fecha de inicio/) as HTMLInputElement)
        .value,
    ).toBe("2026-03-15")

    fireEvent.change(campo, {
      target: { value: "Luz y materia renovada" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    await waitFor(() =>
      expect(accionActualizarMock).toHaveBeenCalledWith({
        id: 1,
        title: "Luz y materia renovada",
        type: "temporary",
        startDate: "2026-03-15",
        endDate: "2026-06-30",
        ticketPrice: 25000,
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("Luz y materia renovada")).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se actualizó «Luz y materia renovada».",
    )

    accionActualizarMock.mockResolvedValue({
      ok: true,
      exposicion: exposiciones[1],
    })
    dialogo = await abrirEdicion("Colección permanente")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )
    await waitFor(() =>
      expect(accionActualizarMock).toHaveBeenLastCalledWith({
        id: 2,
        title: "Colección permanente",
        type: "permanent",
        startDate: "",
        endDate: "",
        ticketPrice: 0,
      }),
    )
  })

  it("informa si la exposición a editar ya no está disponible", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La exposición ya no está disponible.",
    })
    renderGestion()
    const dialogo = await abrirEdicion("Luz y materia")

    fireEvent.change(within(dialogo).getByLabelText(/Título/), {
      target: { value: "Luz y materia II" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.queryByText("Luz y materia", { selector: "td" })).toBeNull()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "La exposición ya no está disponible.",
    )
  })

  it("pide confirmación y cancela una exposición sin boletos ni convenios", async () => {
    accionEliminarMock.mockResolvedValue({ ok: true, id: 1 })
    renderGestion()
    const dialogo = await abrirCancelacion("Luz y materia")

    expect(
      within(dialogo).getByText(/¿Cancelar «Luz y materia»\?/),
    ).toBeTruthy()
    expect(
      within(dialogo).getByText(/desaparecerá del catálogo público/),
    ).toBeTruthy()
    expect(within(dialogo).getByText(/boletos ni convenios/)).toBeTruthy()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Cancelar exposición" }),
    )

    await waitFor(() => expect(accionEliminarMock).toHaveBeenCalledWith(1))
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(screen.queryByText("Luz y materia")).toBeNull()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se canceló «Luz y materia».",
    )
  })

  it("cierra la confirmación sin cancelar cuando se pulsa Volver", async () => {
    renderGestion()
    const dialogo = await abrirCancelacion("Luz y materia")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Volver" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(accionEliminarMock).not.toHaveBeenCalled()
    expect(screen.getByText("Luz y materia")).toBeTruthy()
  })

  it("bloquea la cancelación y explica el motivo si tiene referencias", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "referenciado",
      mensaje:
        "No se puede cancelar la exposición porque tiene boletos o convenios de préstamo asociados.",
    })
    renderGestion()
    const dialogo = await abrirCancelacion("Luz y materia")

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Cancelar exposición" }),
    )

    expect(
      await within(dialogo).findByText(
        "No se puede cancelar la exposición porque tiene boletos o convenios de préstamo asociados.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(screen.getByText("Luz y materia")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("informa si la exposición a cancelar ya no está disponible", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La exposición ya no está disponible.",
    })
    renderGestion()
    const dialogo = await abrirCancelacion("Luz y materia")

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Cancelar exposición" }),
    )

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(screen.queryByText("Luz y materia")).toBeNull()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "La exposición ya no está disponible.",
    )
  })

  it("muestra error comprensible si la acción cancelar falla de forma inesperada", async () => {
    accionEliminarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    renderGestion()
    const dialogo = await abrirCancelacion("Luz y materia")

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Cancelar exposición" }),
    )

    expect(
      await within(dialogo).findByText(
        "No se pudo cancelar la exposición. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
  })
})
