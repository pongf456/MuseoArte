import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UbicacionDTO } from "@/modules/inventario"
import { GestionUbicaciones } from "./gestion-ubicaciones"
import type {
  ResultadoActualizarUbicacionUI,
  ResultadoEliminarUbicacionUI,
  ResultadoRegistroUbicacionUI,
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
  vi.fn<(datos: unknown) => Promise<ResultadoRegistroUbicacionUI>>()
const accionActualizarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoActualizarUbicacionUI>>()
const accionEliminarMock =
  vi.fn<(id: unknown) => Promise<ResultadoEliminarUbicacionUI>>()

const ubicaciones: UbicacionDTO[] = [
  { id: 2, name: "Sala central", type: "room" },
  { id: 1, name: "Bóveda norte", type: "vault" },
]

function renderGestion(
  ubicacionesIniciales: UbicacionDTO[] = ubicaciones,
  soloLectura = false,
) {
  return render(
    <GestionUbicaciones
      ubicacionesIniciales={ubicacionesIniciales}
      soloLectura={soloLectura}
      accionRegistrar={accionRegistrarMock}
      accionActualizar={accionActualizarMock}
      accionEliminar={accionEliminarMock}
    />,
  )
}

function abrirNueva() {
  fireEvent.click(screen.getByRole("button", { name: "Nueva ubicación" }))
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

describe("gestión de ubicaciones", () => {
  beforeEach(() => {
    accionRegistrarMock.mockReset()
    accionActualizarMock.mockReset()
    accionEliminarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra estado vacío cuando no hay ubicaciones", () => {
    renderGestion([])

    expect(screen.getByText("Aún no hay ubicaciones registradas")).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
    expect(
      screen.getByRole("button", { name: "Nueva ubicación" }),
    ).toBeTruthy()
  })

  it("lista las ubicaciones con su tipo y permite buscar y filtrar", () => {
    renderGestion()

    const filas = screen.getAllByRole("row").slice(1)
    expect(filas).toHaveLength(2)
    expect(within(filas[0]).getByText("Bóveda norte")).toBeTruthy()
    expect(within(filas[0]).getByText("Bóveda")).toBeTruthy()
    expect(within(filas[1]).getByText("Sala central")).toBeTruthy()
    expect(within(filas[1]).getByText("Sala")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Buscar ubicaciones"), {
      target: { value: "central" },
    })
    expect(screen.getByText("Sala central")).toBeTruthy()
    expect(screen.queryByText("Bóveda norte")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Bóvedas" }))
    expect(screen.getByText("Sin resultados")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }))
    expect(screen.getByText("Bóveda norte")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Bóvedas" }))
    expect(screen.queryByText("Sala central")).toBeNull()
    expect(screen.getByText("Bóveda norte")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Buscar ubicaciones"), {
      target: { value: "inexistente" },
    })
    expect(screen.getByText("Sin resultados")).toBeTruthy()
  })

  it("en modo solo lectura oculta botones de mutación y muestra aviso", () => {
    renderGestion(ubicaciones, true)

    expect(screen.getByText("Modo solo lectura.")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Nueva ubicación" })).toBeNull()
    expect(screen.queryByRole("button", { name: /Editar/ })).toBeNull()
    expect(screen.queryByRole("button", { name: /Eliminar/ })).toBeNull()
    expect(screen.getByText("Sala central")).toBeTruthy()
    expect(screen.getByText("Bóveda norte")).toBeTruthy()
  })

  it("valida nombre vacío, tipo y longitud máxima sin llamar a la acción", async () => {
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar ubicación" }),
    )
    expect(
      await screen.findByText("Ingresa el nombre de la ubicación"),
    ).toBeTruthy()
    expect(
      await screen.findByText(
        "Selecciona un tipo de ubicación válido (Sala o Bóveda).",
      ),
    ).toBeTruthy()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "a".repeat(101) },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar ubicación" }),
    )
    expect(
      await screen.findByText("El nombre no puede superar los 100 caracteres"),
    ).toBeTruthy()
    expect(accionRegistrarMock).not.toHaveBeenCalled()
  })

  it("registra una ubicación válida, cierra el diálogo y actualiza la tabla", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: true,
      ubicacion: { id: 9, name: "Bóveda sur", type: "vault" },
    })
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "  Bóveda sur  " },
    })
    fireEvent.click(within(dialogo).getByRole("radio", { name: /^Bóveda/ }))
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar ubicación" }),
    )

    await waitFor(() =>
      expect(accionRegistrarMock).toHaveBeenCalledWith({
        name: "Bóveda sur",
        type: "vault",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("Bóveda sur")).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith("Se registró «Bóveda sur».")
  })

  it("muestra el error de duplicado junto al campo y mantiene el diálogo", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe una ubicación con ese nombre.",
    })
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Sala central" },
    })
    fireEvent.click(within(dialogo).getByRole("radio", { name: /^Sala/ }))
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar ubicación" }),
    )

    expect(
      await within(dialogo).findByText("Ya existe una ubicación con ese nombre."),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("muestra error de validación del servidor en el campo de tipo", async () => {
    accionRegistrarMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la ubicación.",
      errores: {
        type: "Selecciona un tipo de ubicación válido (Sala o Bóveda).",
      },
    })
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Sala nueva" },
    })
    fireEvent.click(within(dialogo).getByRole("radio", { name: /^Sala/ }))
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar ubicación" }),
    )

    expect(
      await within(dialogo).findByText(
        "Selecciona un tipo de ubicación válido (Sala o Bóveda).",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  it("protege contra envíos duplicados mientras se guarda", async () => {
    let resolver: (resultado: ResultadoRegistroUbicacionUI) => void = () => {}
    accionRegistrarMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion()
    const dialogo = await abrirNueva()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Sala nueva" },
    })
    fireEvent.click(within(dialogo).getByRole("radio", { name: /^Sala/ }))
    const guardar = within(dialogo).getByRole("button", {
      name: "Guardar ubicación",
    })
    fireEvent.click(guardar)
    fireEvent.click(guardar)

    await waitFor(() => expect(accionRegistrarMock).toHaveBeenCalledTimes(1))
    expect((guardar as HTMLButtonElement).disabled).toBe(true)

    resolver({
      ok: true,
      ubicacion: { id: 9, name: "Sala nueva", type: "room" },
    })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("edita nombre y tipo de una ubicación y actualiza la tabla", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: true,
      ubicacion: { id: 1, name: "Bóveda renombrada", type: "room" },
    })
    renderGestion()
    const dialogo = await abrirEdicion("Bóveda norte")

    const campo = within(dialogo).getByLabelText(/Nombre/) as HTMLInputElement
    expect(campo.value).toBe("Bóveda norte")
    fireEvent.change(campo, { target: { value: "Bóveda renombrada" } })
    fireEvent.click(within(dialogo).getByRole("radio", { name: /^Sala/ }))
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    await waitFor(() =>
      expect(accionActualizarMock).toHaveBeenCalledWith({
        id: 1,
        name: "Bóveda renombrada",
        type: "room",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("Bóveda renombrada")).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se actualizó «Bóveda renombrada».",
    )
  })

  it("permite guardar sin cambios y rechaza duplicado al editar", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: true,
      ubicacion: { id: 1, name: "Bóveda norte", type: "vault" },
    })
    renderGestion()
    let dialogo = await abrirEdicion("Bóveda norte")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )
    await waitFor(() =>
      expect(accionActualizarMock).toHaveBeenCalledWith({
        id: 1,
        name: "Bóveda norte",
        type: "vault",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

    accionActualizarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe una ubicación con ese nombre.",
    })
    dialogo = await abrirEdicion("Bóveda norte")
    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Sala central" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )
    expect(
      await within(dialogo).findByText("Ya existe una ubicación con ese nombre."),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  it("informa si la ubicación a editar ya no está disponible", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La ubicación ya no está disponible.",
    })
    renderGestion()
    const dialogo = await abrirEdicion("Sala central")

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "Sala central nueva" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.queryByText("Sala central", { selector: "td" })).toBeNull()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "La ubicación ya no está disponible.",
    )
  })

  it("pide confirmación y elimina una ubicación sin obras asignadas", async () => {
    accionEliminarMock.mockResolvedValue({ ok: true, id: 2 })
    renderGestion()
    const dialogo = await abrirEliminacion("Sala central")

    expect(
      within(dialogo).getByText(/¿Eliminar «Sala central»\?/),
    ).toBeTruthy()
    expect(within(dialogo).getByText(/no se puede deshacer/)).toBeTruthy()
    expect(within(dialogo).getByText(/ninguna obra está asignada/)).toBeTruthy()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    await waitFor(() => expect(accionEliminarMock).toHaveBeenCalledWith(2))
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(screen.queryByText("Sala central")).toBeNull()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se eliminó «Sala central».",
    )
  })

  it("cancela la eliminación sin llamar a la acción", async () => {
    renderGestion()
    const dialogo = await abrirEliminacion("Sala central")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(accionEliminarMock).not.toHaveBeenCalled()
    expect(screen.getByText("Sala central")).toBeTruthy()
  })

  it("bloquea la eliminación y explica si la ubicación tiene obras asignadas", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "referenciado",
      mensaje:
        "No se puede eliminar la ubicación porque tiene obras asignadas.",
    })
    renderGestion()
    const dialogo = await abrirEliminacion("Sala central")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    expect(
      await within(dialogo).findByText(
        "No se puede eliminar la ubicación porque tiene obras asignadas.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(screen.getByText("Sala central")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("informa si la ubicación a eliminar ya no está disponible", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La ubicación ya no está disponible.",
    })
    renderGestion()
    const dialogo = await abrirEliminacion("Sala central")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(screen.queryByText("Sala central")).toBeNull()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "La ubicación ya no está disponible.",
    )
  })

  it("muestra error comprensible si la acción eliminar falla de forma inesperada", async () => {
    accionEliminarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    renderGestion()
    const dialogo = await abrirEliminacion("Sala central")

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    expect(
      await within(dialogo).findByText(
        "No se pudo eliminar la ubicación. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
  })
})
