import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DatosIdiomasGuiaDTO } from "@/modules/guias/application"
import { GestionMisIdiomas } from "./gestion-mis-idiomas"
import type {
  ResultadoAgregarIdiomaUI,
  ResultadoEliminarIdiomaUI,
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

const accionAgregarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoAgregarIdiomaUI>>()
const accionEliminarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoEliminarIdiomaUI>>()

const guia = { id: 4, names: "Sofía", surnames: "Vargas" }

function datos(
  cambios: Partial<DatosIdiomasGuiaDTO> = {},
): DatosIdiomasGuiaDTO {
  return {
    guia,
    idiomas: [{ id: 2, tag: "es" }],
    disponibles: [
      { id: 1, tag: "en" },
      { id: 3, tag: "fr" },
    ],
    ...cambios,
  }
}

function renderGestion(datosIniciales: DatosIdiomasGuiaDTO = datos()) {
  return render(
    <GestionMisIdiomas
      datosIniciales={datosIniciales}
      accionAgregar={accionAgregarMock}
      accionEliminar={accionEliminarMock}
    />,
  )
}

describe("gestión de mis idiomas", () => {
  beforeEach(() => {
    accionAgregarMock.mockReset()
    accionEliminarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("lista los idiomas propios y los disponibles con sus acciones", () => {
    renderGestion()

    const propios = screen.getByRole("list", { name: "Idiomas de trabajo" })
    expect(within(propios).getByText("Español")).toBeTruthy()
    expect(
      within(propios).getByRole("button", { name: "Quitar Español" }),
    ).toBeTruthy()

    const disponibles = screen.getByRole("list", { name: "Idiomas disponibles" })
    expect(within(disponibles).getByText("Inglés")).toBeTruthy()
    expect(within(disponibles).getByText("Francés")).toBeTruthy()
  })

  it("añade un idioma disponible, actualiza el listado y muestra toast", async () => {
    accionAgregarMock.mockResolvedValue({
      ok: true,
      idioma: { id: 1, tag: "en" },
    })
    renderGestion()

    fireEvent.click(screen.getByRole("button", { name: "Agregar Inglés" }))

    await waitFor(() =>
      expect(accionAgregarMock).toHaveBeenCalledWith({ languageId: 1 }),
    )
    await waitFor(() =>
      expect(toastSuccessMock).toHaveBeenCalledWith(
        "Se agregó Inglés a tus idiomas.",
      ),
    )
    const propios = screen.getByRole("list", { name: "Idiomas de trabajo" })
    expect(within(propios).getByText("Inglés")).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Agregar Inglés" }),
    ).toBeNull()
  })

  it("muestra error visible si el idioma ya está asignado", async () => {
    accionAgregarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Este idioma ya está asignado a tu perfil.",
    })
    renderGestion()

    fireEvent.click(screen.getByRole("button", { name: "Agregar Inglés" }))

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(
      screen.getByText("Este idioma ya está asignado a tu perfil."),
    ).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "Agregar Inglés" }),
    ).toBeTruthy()
  })

  it("muestra el error de validación por campo devuelto por el servidor", async () => {
    accionAgregarMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa el idioma seleccionado.",
      errores: { languageId: "El idioma seleccionado no existe en el catálogo." },
    })
    renderGestion()

    fireEvent.click(screen.getByRole("button", { name: "Agregar Francés" }))

    expect(
      await screen.findByText(
        "El idioma seleccionado no existe en el catálogo.",
      ),
    ).toBeTruthy()
  })

  it("pide confirmación antes de eliminar y cancela sin llamar a la acción", async () => {
    renderGestion()

    fireEvent.click(screen.getByRole("button", { name: "Quitar Español" }))
    const dialogo = await screen.findByRole("alertdialog")
    expect(within(dialogo).getByText(/¿Quitar Español/)).toBeTruthy()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(accionEliminarMock).not.toHaveBeenCalled()
  })

  it("elimina al confirmar, actualiza los listados y muestra toast", async () => {
    accionEliminarMock.mockResolvedValue({ ok: true, languageId: 2 })
    renderGestion()

    fireEvent.click(screen.getByRole("button", { name: "Quitar Español" }))
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Quitar idioma" }),
    )

    await waitFor(() =>
      expect(accionEliminarMock).toHaveBeenCalledWith({ languageId: 2 }),
    )
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se quitó Español de tus idiomas de trabajo.",
    )
    expect(
      screen.queryByRole("button", { name: "Quitar Español" }),
    ).toBeNull()
    const disponibles = screen.getByRole("list", { name: "Idiomas disponibles" })
    expect(within(disponibles).getByText("Español")).toBeTruthy()
  })

  it("informa dentro del diálogo si el idioma no estaba asignado", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "no_asignado",
      mensaje:
        "Este idioma no está asignado en tu lista de idiomas de trabajo.",
    })
    renderGestion()

    fireEvent.click(screen.getByRole("button", { name: "Quitar Español" }))
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Quitar idioma" }),
    )

    expect(
      await within(dialogo).findByText(
        "Este idioma no está asignado en tu lista de idiomas de trabajo.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("muestra estado vacío cuando el guía no tiene idiomas y permite añadir del catálogo", () => {
    renderGestion(datos({ idiomas: [] }))

    expect(screen.getByText("Aún no tienes idiomas de trabajo")).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "Agregar Inglés" }),
    ).toBeTruthy()
  })

  it("muestra aviso de guía no registrado sin permitir modificaciones", () => {
    renderGestion(datos({ guia: null, idiomas: [], disponibles: [] }))

    expect(
      screen.getByText("Tu usuario no está registrado como guía"),
    ).toBeTruthy()
    expect(screen.getByText(/\/admin\/guias/)).toBeTruthy()
    expect(screen.queryByRole("button")).toBeNull()
  })
})
