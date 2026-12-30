import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { EliminarObra } from "./eliminar-obra"
import type { ResultadoEliminarObraUI } from "./tipos"

const { toastSuccessMock, toastErrorMock, routerPushMock, routerRefreshMock } =
  vi.hoisted(() => ({
    toastSuccessMock: vi.fn(),
    toastErrorMock: vi.fn(),
    routerPushMock: vi.fn(),
    routerRefreshMock: vi.fn(),
  }))

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: routerPushMock,
    refresh: routerRefreshMock,
  }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

const obra = { id: 5, name: "Amanecer sobre la ciénaga" }

const accionEliminarMock =
  vi.fn<(id: unknown) => Promise<ResultadoEliminarObraUI>>()

function renderizarEliminar() {
  return render(
    <EliminarObra obra={obra} accionEliminar={accionEliminarMock} />,
  )
}

async function abrirConfirmacion() {
  fireEvent.click(screen.getByRole("button", { name: "Eliminar obra" }))
  return screen.findByRole("alertdialog")
}

describe("eliminación de obra en el detalle", () => {
  beforeEach(() => {
    accionEliminarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
    routerPushMock.mockReset()
    routerRefreshMock.mockReset()
  })

  it("pide confirmación y advierte que se quitarán las asignaciones a exposiciones", async () => {
    renderizarEliminar()
    const dialogo = await abrirConfirmacion()

    expect(
      within(dialogo).getByText(
        /¿Eliminar «Amanecer sobre la ciénaga»\?/,
      ),
    ).toBeTruthy()
    expect(within(dialogo).getByText(/no se puede deshacer/)).toBeTruthy()
    expect(
      within(dialogo).getByText(/quitarán sus asignaciones a exposiciones/),
    ).toBeTruthy()
    expect(within(dialogo).getByText(/pertenece a un préstamo/)).toBeTruthy()
  })

  it("cancela la eliminación sin llamar a la acción ni redirigir", async () => {
    renderizarEliminar()
    const dialogo = await abrirConfirmacion()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(accionEliminarMock).not.toHaveBeenCalled()
    expect(routerPushMock).not.toHaveBeenCalled()
    expect(routerRefreshMock).not.toHaveBeenCalled()
  })

  it("elimina al confirmar, muestra confirmación y vuelve al listado", async () => {
    accionEliminarMock.mockResolvedValue({ ok: true, id: 5 })
    renderizarEliminar()
    const dialogo = await abrirConfirmacion()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    await waitFor(() => expect(accionEliminarMock).toHaveBeenCalledWith(5))
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se eliminó «Amanecer sobre la ciénaga».",
    )
    expect(routerPushMock).toHaveBeenCalledWith("/admin/obras")
    expect(routerRefreshMock).toHaveBeenCalled()
  })

  it("bloquea la eliminación y muestra el motivo si pertenece a un préstamo", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "referenciado",
      mensaje:
        "No se puede eliminar la obra porque pertenece a un préstamo.",
    })
    renderizarEliminar()
    const dialogo = await abrirConfirmacion()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    expect(
      await within(dialogo).findByText(
        "No se puede eliminar la obra porque pertenece a un préstamo.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
    expect(routerPushMock).not.toHaveBeenCalled()
  })

  it("informa y vuelve al listado si la obra ya no existe", async () => {
    accionEliminarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La obra ya no está disponible.",
    })
    renderizarEliminar()
    const dialogo = await abrirConfirmacion()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        "La obra ya no está disponible.",
      ),
    )
    expect(routerPushMock).toHaveBeenCalledWith("/admin/obras")
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  })

  it("muestra error comprensible si la acción falla de forma inesperada", async () => {
    accionEliminarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    renderizarEliminar()
    const dialogo = await abrirConfirmacion()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    expect(
      await within(dialogo).findByText(
        "No se pudo eliminar la obra. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(routerPushMock).not.toHaveBeenCalled()
  })
})
