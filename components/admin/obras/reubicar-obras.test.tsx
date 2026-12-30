import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ObraEnTransitoDTO, UbicacionDTO } from "@/modules/inventario"
import { ReubicarObras } from "./reubicar-obras"
import type { ResultadoReubicarObraUI } from "./tipos"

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

const obras: ObraEnTransitoDTO[] = [
  {
    id: 12,
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    location: { id: 1, name: "Sala Principal" },
  },
]

const ubicaciones: UbicacionDTO[] = [
  { id: 1, name: "Sala Principal", type: "room" },
  { id: 2, name: "Bóveda Norte", type: "vault" },
]

const accionMock =
  vi.fn<(datos: unknown) => Promise<ResultadoReubicarObraUI>>()

function renderReubicar(opciones?: {
  obrasIniciales?: ObraEnTransitoDTO[]
  ubicaciones?: UbicacionDTO[]
}) {
  return render(
    <ReubicarObras
      obrasIniciales={opciones?.obrasIniciales ?? obras}
      ubicaciones={opciones?.ubicaciones ?? ubicaciones}
      accionReubicar={accionMock}
    />,
  )
}

async function abrirDialogo(
  nombre = "Reubicar Amanecer sobre la ciénaga",
) {
  fireEvent.click(screen.getByRole("button", { name: nombre }))
  return screen.findByRole("dialog")
}

async function seleccionarUbicacion(dialogo: HTMLElement, opcion: RegExp) {
  fireEvent.click(
    within(dialogo).getByRole("combobox", { name: "Ubicación destino" }),
  )
  const item = await screen.findByRole("option", { name: opcion })
  fireEvent.pointerDown(item)
  fireEvent.click(item)
}

describe("reubicación de obras en tránsito", () => {
  beforeEach(() => {
    accionMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra estado vacío cuando no hay obras en tránsito", () => {
    renderReubicar({ obrasIniciales: [] })

    expect(screen.getByText("No hay obras en tránsito")).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
  })

  it("muestra estado vacío y deshabilita la acción cuando no hay ubicaciones", () => {
    renderReubicar({ ubicaciones: [] })

    expect(screen.getByText("No hay ubicaciones disponibles")).toBeTruthy()
    expect(
      (
        screen.getByRole("button", {
          name: "Reubicar Amanecer sobre la ciénaga",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true)
  })

  it("lista las obras en tránsito con su ubicación actual", () => {
    renderReubicar()

    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.getByText("Camila Rendón")).toBeTruthy()
    expect(screen.getByText("Sala Principal")).toBeTruthy()
  })

  it("selecciona una ubicación destino y confirma la reubicación", async () => {
    accionMock.mockResolvedValue({
      ok: true,
      obra: {
        id: 12,
        name: "Amanecer sobre la ciénaga",
        author: "Camila Rendón",
        type: "painting",
        artisticMovement: "Impresionismo",
        creationYear: 1897,
        conservationStatus: "Excelente",
        displayDate: null,
        insuredValue: 900000,
        isOwned: false,
        location: { id: 2, name: "Bóveda Norte" },
        ownerMuseum: { id: 5, name: "Museo Nacional" },
      },
    })
    renderReubicar()

    const dialogo = await abrirDialogo()
    expect(dialogo.textContent).toContain("Sala Principal")
    await seleccionarUbicacion(dialogo, /^Bóveda Norte$/)
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar reubicación" }),
    )

    await waitFor(() =>
      expect(accionMock).toHaveBeenCalledWith({
        artworkId: 12,
        locationId: 2,
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("Bóveda Norte")).toBeTruthy()
    expect(screen.queryByText("Sala Principal")).toBeNull()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se reubicó «Amanecer sobre la ciénaga» en «Bóveda Norte».",
    )
  })

  it("cancela la confirmación sin llamar a la acción", async () => {
    renderReubicar()

    const dialogo = await abrirDialogo()
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }))

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(accionMock).not.toHaveBeenCalled()
  })

  it("retira la obra de la lista si ya no está en tránsito", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "no_en_transito",
      mensaje:
        "Solo se pueden reubicar obras en tránsito con un préstamo activo.",
    })
    renderReubicar()

    const dialogo = await abrirDialogo()
    await seleccionarUbicacion(dialogo, /^Bóveda Norte$/)
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar reubicación" }),
    )

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        "Solo se pueden reubicar obras en tránsito con un préstamo activo.",
      ),
    )
    expect(screen.getByText("No hay obras en tránsito")).toBeTruthy()
  })

  it("muestra el error de ubicación cuando la acción rechaza validación", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la reubicación.",
      errores: {
        locationId: "La ubicación seleccionada ya no está disponible.",
      },
    })
    renderReubicar()

    const dialogo = await abrirDialogo()
    await seleccionarUbicacion(dialogo, /^Bóveda Norte$/)
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar reubicación" }),
    )

    await waitFor(() =>
      expect(
        within(dialogo).getByText(
          "La ubicación seleccionada ya no está disponible.",
        ),
      ).toBeTruthy(),
    )
    expect(
      within(dialogo)
        .getAllByRole("alert")
        .some((alerta) =>
          alerta.textContent?.includes("Revisa los datos de la reubicación."),
        ),
    ).toBe(true)
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
  })

  it("muestra error comprensible ante una falla inesperada", async () => {
    accionMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    renderReubicar()

    const dialogo = await abrirDialogo()
    await seleccionarUbicacion(dialogo, /^Bóveda Norte$/)
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar reubicación" }),
    )

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        "No se pudo reubicar la obra. Inténtalo de nuevo.",
      ),
    )
    expect(within(dialogo).getByRole("alert").textContent).toContain(
      "No se pudo reubicar la obra. Inténtalo de nuevo.",
    )
  })
})
