import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { MuseoExternoDTO } from "@/modules/convenios"
import { GestionMuseosExternos } from "./gestion-museos-externos"
import type {
  ResultadoActualizarMuseoExternoUI,
  ResultadoEliminarMuseoExternoUI,
  ResultadoRegistroMuseoExternoUI,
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

const accionRegistrarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoRegistroMuseoExternoUI>>()
const accionActualizarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoActualizarMuseoExternoUI>>()
const accionEliminarMock =
  vi.fn<(id: unknown) => Promise<ResultadoEliminarMuseoExternoUI>>()

const museos: MuseoExternoDTO[] = [
  { id: 2, name: "Museo Nacional" },
  { id: 1, name: "Museo de Arte Moderno" },
]

function renderGestion(museosIniciales: MuseoExternoDTO[] = museos) {
  return render(
    <GestionMuseosExternos
      museosIniciales={museosIniciales}
      accionRegistrar={accionRegistrarMock}
      accionActualizar={accionActualizarMock}
      accionEliminar={accionEliminarMock}
    />,
  )
}

function abrirNuevo() {
  fireEvent.click(screen.getByRole("button", { name: "Nuevo" }))
  return screen.findByRole("dialog")
}

function abrirEdicion(nombre: string) {
  fireEvent.click(screen.getByRole("button", { name: `Editar ${nombre}` }))
  return screen.findByRole("dialog")
}

function abrirEliminacion(nombre: string) {
  fireEvent.click(screen.getByRole("button", { name: `Eliminar ${nombre}` }))
  return screen.findByRole("alertdialog")
}

describe("gestión de museos externos", () => {
  beforeEach(() => {
    accionRegistrarMock.mockReset()
    accionActualizarMock.mockReset()
    accionEliminarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra estado vacío cuando no hay museos", () => {
    renderGestion([])

    expect(
      screen.getByText("Aún no hay museos externos registrados"),
    ).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
    expect(screen.getByRole("button", { name: "Nuevo" })).toBeTruthy()
  })

  it("lista los museos ordenados por nombre y permite buscar", () => {
    renderGestion()

    const filas = screen.getAllByRole("row").slice(1)
    expect(filas).toHaveLength(2)
    expect(within(filas[0]).getByText("Museo de Arte Moderno")).toBeTruthy()
    expect(within(filas[1]).getByText("Museo Nacional")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Buscar museos externos"), {
      target: { value: "nacional" },
    })
    expect(screen.queryByText("Museo de Arte Moderno")).toBeNull()
    expect(screen.getByText("Museo Nacional")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Buscar museos externos"), {
      target: { value: "arte" },
    })
    expect(screen.getByText("Museo de Arte Moderno")).toBeTruthy()
    expect(screen.queryByText("Museo Nacional")).toBeNull()

    fireEvent.change(screen.getByLabelText("Buscar museos externos"), {
      target: { value: "inexistente" },
    })
    expect(screen.getByText("Sin resultados")).toBeTruthy()
    fireEvent.click(
      screen.getByRole("button", { name: "Limpiar búsqueda" }),
    )
    expect(screen.getByText("Museo Nacional")).toBeTruthy()
  })

  it("valida nombre vacío y longitud máxima sin llamar a la acción", async () => {
    renderGestion()
    const dialogo = await abrirNuevo()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar museo" }),
    )
    expect(
      await screen.findByText("Ingresa el nombre del museo externo"),
    ).toBeTruthy()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "a".repeat(151) },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar museo" }),
    )
    expect(
      await screen.findByText("El nombre no puede superar los 150 caracteres"),
    ).toBeTruthy()
    expect(accionRegistrarMock).not.toHaveBeenCalled()
  })

  it("registra un museo válido, cierra el diálogo y actualiza la tabla", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: true,
      museo: { id: 9, name: "Museo del Prado" },
    })
    renderGestion()
    const dialogo = await abrirNuevo()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "  Museo del Prado  " },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar museo" }),
    )

    await waitFor(() =>
      expect(accionRegistrarMock).toHaveBeenCalledWith({
        name: "Museo del Prado",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("Museo del Prado")).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró «Museo del Prado».",
    )
  })

  it("muestra el error de duplicado junto al campo y mantiene el diálogo", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe un museo externo con ese nombre.",
    })
    renderGestion()
    const dialogo = await abrirNuevo()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Museo Nacional" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar museo" }),
    )

    expect(
      await within(dialogo).findByText(
        "Ya existe un museo externo con ese nombre.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("protege contra envíos duplicados mientras se guarda", async () => {
    let resolver: (resultado: ResultadoRegistroMuseoExternoUI) => void = () => {}
    accionRegistrarMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion()
    const dialogo = await abrirNuevo()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Museo Nuevo" },
    })
    const guardar = within(dialogo).getByRole("button", {
      name: "Guardar museo",
    })
    fireEvent.click(guardar)
    fireEvent.click(guardar)

    await waitFor(() =>
      expect(accionRegistrarMock).toHaveBeenCalledTimes(1),
    )
    expect((guardar as HTMLButtonElement).disabled).toBe(true)

    resolver({ ok: true, museo: { id: 9, name: "Museo Nuevo" } })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("edita el nombre de un museo y actualiza la tabla", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: true,
      museo: { id: 1, name: "Museo de Arte Contemporáneo" },
    })
    renderGestion()
    const dialogo = await abrirEdicion("Museo de Arte Moderno")

    const campo = within(dialogo).getByLabelText(/Nombre/) as HTMLInputElement
    expect(campo.value).toBe("Museo de Arte Moderno")
    fireEvent.change(campo, {
      target: { value: "Museo de Arte Contemporáneo" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    await waitFor(() =>
      expect(accionActualizarMock).toHaveBeenCalledWith({
        id: 1,
        name: "Museo de Arte Contemporáneo",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("Museo de Arte Contemporáneo")).toBeTruthy()
    expect(screen.queryByText("Museo de Arte Moderno")).toBeNull()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se actualizó «Museo de Arte Contemporáneo».",
    )
  })

  it("permite guardar sin cambios y rechaza duplicado al editar", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: true,
      museo: { id: 1, name: "Museo de Arte Moderno" },
    })
    renderGestion()
    let dialogo = await abrirEdicion("Museo de Arte Moderno")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )
    await waitFor(() =>
      expect(accionActualizarMock).toHaveBeenCalledWith({
        id: 1,
        name: "Museo de Arte Moderno",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

    accionActualizarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe un museo externo con ese nombre.",
    })
    dialogo = await abrirEdicion("Museo de Arte Moderno")
    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Museo Nacional" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )
    expect(
      await within(dialogo).findByText(
        "Ya existe un museo externo con ese nombre.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  it("informa si el museo a editar ya no está disponible", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "El museo externo ya no está disponible.",
    })
    renderGestion()
    const dialogo = await abrirEdicion("Museo Nacional")

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Museo Nacional Nuevo" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.queryByText("Museo Nacional", { selector: "td" })).toBeNull()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "El museo externo ya no está disponible.",
    )
  })

  it("pide confirmación y elimina un museo sin referencias", async () => {
    accionEliminarMock.mockResolvedValue({ ok: true, id: 2 })
    renderGestion()
    const dialogo = await abrirEliminacion("Museo Nacional")

    expect(
      within(dialogo).getByText(/¿Eliminar «Museo Nacional»\?/),
    ).toBeTruthy()
    expect(
      within(dialogo).getByText(/no se puede deshacer/),
    ).toBeTruthy()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    await waitFor(() =>
      expect(accionEliminarMock).toHaveBeenCalledWith(2),
    )
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(screen.queryByText("Museo Nacional")).toBeNull()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se eliminó «Museo Nacional».",
    )
  })

  it("cancela la eliminación sin llamar a la acción", async () => {
    renderGestion()
    const dialogo = await abrirEliminacion("Museo Nacional")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(accionEliminarMock).not.toHaveBeenCalled()
    expect(screen.getByText("Museo Nacional")).toBeTruthy()
  })

  it("bloquea la eliminación y explica el motivo si el museo está referenciado", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "referenciado",
      mensaje:
        "No se puede eliminar el museo externo porque tiene obras o convenios de préstamo asociados.",
    })
    renderGestion()
    const dialogo = await abrirEliminacion("Museo Nacional")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    expect(
      await within(dialogo).findByText(
        "No se puede eliminar el museo externo porque tiene obras o convenios de préstamo asociados.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(screen.getByText("Museo Nacional")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("informa si el museo a eliminar ya no está disponible", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "El museo externo ya no está disponible.",
    })
    renderGestion()
    const dialogo = await abrirEliminacion("Museo Nacional")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(screen.queryByText("Museo Nacional")).toBeNull()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "El museo externo ya no está disponible.",
    )
  })

  it("muestra error comprensible si la acción eliminar falla de forma inesperada", async () => {
    accionEliminarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    renderGestion()
    const dialogo = await abrirEliminacion("Museo Nacional")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    expect(
      await within(dialogo).findByText(
        "No se pudo eliminar el museo externo. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
  })
})
