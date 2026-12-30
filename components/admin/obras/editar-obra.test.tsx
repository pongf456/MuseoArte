import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type {
  ObraDetalleDTO,
  UbicacionDTO,
} from "@/modules/inventario"
import type { MuseoExternoDTO } from "@/modules/convenios"
import { EditarObra } from "./editar-obra"
import type { ResultadoActualizarObraUI } from "./tipos"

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

const obra: ObraDetalleDTO = {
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
  ownerMuseum: { id: 5, name: "Museo Nacional de Bellas Artes" },
  exposiciones: [],
  prestamos: [],
}

const ubicaciones: UbicacionDTO[] = [
  { id: 1, name: "Sala Principal", type: "room" },
  { id: 2, name: "Bóveda Norte", type: "vault" },
]

const museosExternos: MuseoExternoDTO[] = [
  { id: 5, name: "Museo Nacional de Bellas Artes" },
  { id: 6, name: "Museo de Arte Moderno" },
]

const accionActualizarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoActualizarObraUI>>()

function renderizarEditar() {
  return render(
    <EditarObra
      obra={obra}
      ubicaciones={ubicaciones}
      museosExternos={museosExternos}
      accionActualizar={accionActualizarMock}
    />,
  )
}

async function abrirEdicion() {
  fireEvent.click(screen.getByRole("button", { name: "Editar obra" }))
  return screen.findByRole("dialog")
}

describe("edición de obra en el detalle", () => {
  beforeEach(() => {
    accionActualizarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
    routerPushMock.mockReset()
    routerRefreshMock.mockReset()
  })

  it("precarga los datos de la obra en el formulario", async () => {
    renderizarEditar()
    const dialogo = await abrirEdicion()

    expect(
      (within(dialogo).getByLabelText(/Nombre/) as HTMLInputElement).value,
    ).toBe("Amanecer sobre la ciénaga")
    expect(
      (within(dialogo).getByLabelText(/Autor/) as HTMLInputElement).value,
    ).toBe("Camila Rendón")
    expect(
      (
        within(dialogo).getByLabelText(
          /Corriente artística/,
        ) as HTMLInputElement
      ).value,
    ).toBe("Impresionismo")
    expect(
      (
        within(dialogo).getByLabelText(
          /Estado de conservación/,
        ) as HTMLInputElement
      ).value,
    ).toBe("Excelente")
    expect(
      (
        within(dialogo).getByLabelText(
          /Año de creación/,
        ) as HTMLInputElement
      ).value,
    ).toBe("1897")
    expect(
      (
        within(dialogo).getByLabelText(
          /Valor asegurado/,
        ) as HTMLInputElement
      ).value,
    ).toBe("900000")
    expect(
      (
        within(dialogo).getByLabelText(
          /Fecha de exhibición/,
        ) as HTMLInputElement
      ).value,
    ).toBe("2026-02-01")
    expect(
      within(dialogo).getByRole("combobox", { name: /^Tipo/ }).textContent,
    ).toContain("Pintura")
    expect(
      within(dialogo).getByRole("combobox", { name: /^Ubicación/ }).textContent,
    ).toContain("Sala Principal")
    const propia = within(dialogo).getByRole("checkbox", {
      name: /Obra propia/,
    })
    expect(propia.getAttribute("aria-checked")).toBe("false")
    expect(
      within(dialogo).getByRole("combobox", {
        name: /Museo externo propietario/,
      }).textContent,
    ).toContain("Museo Nacional de Bellas Artes")
    expect(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    ).toBeTruthy()
  })

  it("guarda cambios válidos con el id de la obra y refresca el detalle", async () => {
    const actualizada = {
      ...obra,
      name: "Amanecer sobre la ciénaga (restaurada)",
      insuredValue: 950000,
    }
    accionActualizarMock.mockResolvedValue({ ok: true, obra: actualizada })
    renderizarEditar()
    const dialogo = await abrirEdicion()

    fireEvent.change(within(dialogo).getByLabelText(/Nombre/), {
      target: { value: "  Amanecer sobre la ciénaga (restaurada)  " },
    })
    fireEvent.change(within(dialogo).getByLabelText(/Valor asegurado/), {
      target: { value: "950000" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    await waitFor(() =>
      expect(accionActualizarMock).toHaveBeenCalledWith({
        id: 1,
        name: "Amanecer sobre la ciénaga (restaurada)",
        author: "Camila Rendón",
        type: "painting",
        artisticMovement: "Impresionismo",
        conservationStatus: "Excelente",
        creationYear: 1897,
        displayDate: "2026-02-01",
        insuredValue: 950000,
        isOwned: false,
        locationId: 1,
        ownerMuseumId: 5,
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se actualizó «Amanecer sobre la ciénaga (restaurada)».",
    )
    expect(routerRefreshMock).toHaveBeenCalled()
  })

  it("muestra el error de propiedad devuelto por el servidor junto al campo", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la obra.",
      errores: {
        ownerMuseumId: "Una obra propia no debe tener museo externo.",
      },
    })
    renderizarEditar()
    const dialogo = await abrirEdicion()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    expect(
      await within(dialogo).findByText(
        "Una obra propia no debe tener museo externo.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith("Revisa los datos de la obra.")
    expect(routerPushMock).not.toHaveBeenCalled()
  })

  it("rechaza en el formulario valor asegurado negativo sin llamar al servidor", async () => {
    renderizarEditar()
    const dialogo = await abrirEdicion()

    fireEvent.change(within(dialogo).getByLabelText(/Valor asegurado/), {
      target: { value: "-1" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    expect(
      await within(dialogo).findByText(
        "Ingresa un valor asegurado mayor o igual a 0.",
      ),
    ).toBeTruthy()
    expect(accionActualizarMock).not.toHaveBeenCalled()
  })

  it("informa y vuelve al listado cuando la obra ya no existe", async () => {
    accionActualizarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La obra ya no está disponible.",
    })
    renderizarEditar()
    const dialogo = await abrirEdicion()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Guardar cambios" }),
    )

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        "La obra ya no está disponible.",
      ),
    )
    expect(routerPushMock).toHaveBeenCalledWith("/admin/obras")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })
})
