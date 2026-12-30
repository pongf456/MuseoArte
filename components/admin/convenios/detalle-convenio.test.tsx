import type { ReactNode } from "react"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ConvenioDetalleDTO } from "@/modules/convenios"
import { formatearFecha, formatearFechaHora } from "@/lib/portal/formato"
import { DetalleConvenio } from "./detalle-convenio"
import type {
  ResultadoCierrePrestamoUI,
  ResultadoFormalizacionPrestamoUI,
  ResultadoGestionItemPrestamoUI,
  ResultadoRespuestaPrestamoUI,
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

const accionResponderMock =
  vi.fn<(datos: unknown) => Promise<ResultadoRespuestaPrestamoUI>>()
const accionFormalizarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoFormalizacionPrestamoUI>>()
const accionGestionarItemMock =
  vi.fn<(datos: unknown) => Promise<ResultadoGestionItemPrestamoUI>>()
const accionCerrarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoCierrePrestamoUI>>()

const convenio: ConvenioDetalleDTO = {
  id: 7,
  status: "requested",
  startDate: "2026-03-01",
  endDate: "2026-06-30",
  signedAt: null,
  externalMuseum: { id: 5, name: "Museo Nacional" },
  exhibition: { id: 3, title: "Luz y materia", type: "temporary" },
  items: [
    {
      artworkId: 12,
      artworkName: "Amanecer sobre la ciénaga",
      artworkAuthor: "Camila Rendón",
      status: "requested",
      receivedAt: null,
      returnedAt: null,
    },
  ],
}

function renderDetalle(datos: ConvenioDetalleDTO = convenio) {
  return render(
    <DetalleConvenio
      convenio={datos}
      accionResponder={accionResponderMock}
      accionFormalizar={accionFormalizarMock}
      accionGestionarItem={accionGestionarItemMock}
      accionCerrar={accionCerrarMock}
    />,
  )
}

async function abrirDialogoRespuesta() {
  fireEvent.click(
    screen.getByRole("button", { name: "Registrar respuesta" }),
  )
  return screen.findByRole("dialog")
}

describe("detalle de convenio de préstamo", () => {
  beforeEach(() => {
    accionResponderMock.mockReset()
    accionFormalizarMock.mockReset()
    accionGestionarItemMock.mockReset()
    accionCerrarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra resumen, estado y obras solicitadas con la acción disponible", () => {
    renderDetalle()

    expect(
      screen.getByRole("heading", {
        name: "Convenio de préstamo #7",
      }),
    ).toBeTruthy()
    expect(screen.getAllByText("Solicitado")).toHaveLength(2)
    expect(screen.getByText("Museo Nacional")).toBeTruthy()
    expect(screen.getByText("Luz y materia")).toBeTruthy()
    expect(
      screen.getByText(
        `${formatearFecha("2026-03-01")} – ${formatearFecha("2026-06-30")}`,
      ),
    ).toBeTruthy()
    expect(screen.getByText(/Registra la respuesta del museo externo/)).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "Registrar respuesta" }),
    ).toBeTruthy()

    const fila = screen.getAllByRole("row")[1]!
    expect(
      within(fila).getByText("Amanecer sobre la ciénaga"),
    ).toBeTruthy()
    expect(within(fila).getByText("Camila Rendón")).toBeTruthy()
    expect(within(fila).getByText("Solicitado")).toBeTruthy()
    expect(within(fila).getAllByText("—")).toHaveLength(2)

    expect(
      screen.getByRole("link", { name: /Volver a convenios/ }).getAttribute(
        "href",
      ),
    ).toBe("/admin/convenios")
  })

  it("muestra fecha de firma y fechas de recepción y devolución cuando existen", () => {
    renderDetalle({
      ...convenio,
      status: "closed",
      signedAt: "2026-02-20",
      items: [
        {
          artworkId: 12,
          artworkName: "Amanecer sobre la ciénaga",
          artworkAuthor: "Camila Rendón",
          status: "returned",
          receivedAt: "2026-03-02T10:00:00.000Z",
          returnedAt: "2026-06-29T15:30:00.000Z",
        },
      ],
    })

    expect(screen.getByText("Cerrado")).toBeTruthy()
    expect(screen.getByText("Fecha de firma")).toBeTruthy()
    expect(screen.getByText(formatearFecha("2026-02-20"))).toBeTruthy()
    expect(screen.getByText("Devuelto")).toBeTruthy()
    expect(
      screen.getByText(formatearFechaHora("2026-03-02T10:00:00.000Z")),
    ).toBeTruthy()
    expect(
      screen.getByText(formatearFechaHora("2026-06-29T15:30:00.000Z")),
    ).toBeTruthy()
  })

  it("no ofrece la acción ni acciones posteriores en estados no solicitados", () => {
    const mensajes: Record<string, RegExp> = {
      approved: /ya fue aprobado/,
      rejected: /fue rechazado.*no admite más acciones/i,
      formalized: /está formalizado/,
      closed: /está cerrado y no admite más acciones/i,
    }

    for (const [status, mensaje] of Object.entries(mensajes)) {
      const { unmount } = renderDetalle({
        ...convenio,
        status: status as ConvenioDetalleDTO["status"],
      })

      expect(screen.queryByRole("button", { name: "Registrar respuesta" })).toBeNull()
      expect(screen.getByText(mensaje)).toBeTruthy()
      unmount()
    }
  })

  it("muestra la consecuencia antes de confirmar y cambia el botón según la decisión", async () => {
    renderDetalle()
    const dialogo = await abrirDialogoRespuesta()

    expect(
      within(dialogo).getByText(
        "Decide si el museo externo aprueba o rechaza la solicitud con 1 obra.",
      ),
    ).toBeTruthy()
    expect(
      within(dialogo).getByRole("button", { name: "Confirmar respuesta" }),
    ).toHaveProperty("disabled", true)

    fireEvent.click(
      within(dialogo).getByRole("radio", { name: /Aprobar solicitud/ }),
    )

    expect(
      within(dialogo).getByText(/pasará a estado «Aprobado»/),
    ).toBeTruthy()
    expect(
      within(dialogo).getByText(/permanecerán en estado «Solicitado»/),
    ).toBeTruthy()
    expect(
      within(dialogo).getByRole("button", { name: "Aprobar solicitud" }),
    ).toBeTruthy()

    fireEvent.click(
      within(dialogo).getByRole("radio", { name: /Rechazar solicitud/ }),
    )

    expect(
      within(dialogo).getByText(
        /El convenio y todas sus obras pasarán a estado «Rechazado»/,
      ),
    ).toBeTruthy()
    expect(
      within(dialogo).getByRole("button", { name: "Rechazar solicitud" }),
    ).toBeTruthy()
    expect(accionResponderMock).not.toHaveBeenCalled()
  })

  it("aprueba la solicitud, actualiza la insignia y conserva ítems solicitados", async () => {
    accionResponderMock.mockResolvedValue({
      ok: true,
      convenioId: 7,
      estado: "approved",
      estadoItems: "requested",
    })
    renderDetalle()
    const dialogo = await abrirDialogoRespuesta()

    fireEvent.click(
      within(dialogo).getByRole("radio", { name: /Aprobar solicitud/ }),
    )
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Aprobar solicitud" }),
    )

    await waitFor(() =>
      expect(accionResponderMock).toHaveBeenCalledWith({
        loanAgreementId: 7,
        respuesta: "approved",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró la aprobación del convenio.",
    )
    expect(screen.getByText("Aprobado")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Registrar respuesta" })).toBeNull()
    expect(screen.getByText(/ya fue aprobado/)).toBeTruthy()
    expect(screen.getAllByText("Solicitado")).toHaveLength(1)
  })

  it("rechaza la solicitud y actualiza convenio e ítems sin acciones posteriores", async () => {
    accionResponderMock.mockResolvedValue({
      ok: true,
      convenioId: 7,
      estado: "rejected",
      estadoItems: "rejected",
    })
    renderDetalle()
    const dialogo = await abrirDialogoRespuesta()

    fireEvent.click(
      within(dialogo).getByRole("radio", { name: /Rechazar solicitud/ }),
    )
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Rechazar solicitud" }),
    )

    await waitFor(() =>
      expect(accionResponderMock).toHaveBeenCalledWith({
        loanAgreementId: 7,
        respuesta: "rejected",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró el rechazo del convenio.",
    )
    expect(screen.getAllByText("Rechazado")).toHaveLength(2)
    expect(screen.queryByRole("button", { name: "Registrar respuesta" })).toBeNull()
    expect(screen.getByText(/no admite más acciones/)).toBeTruthy()
  })

  it("muestra el error de negocio y conserva el diálogo abierto", async () => {
    accionResponderMock.mockResolvedValue({
      ok: false,
      codigo: "estado_invalido",
      mensaje:
        "El convenio está en estado «Aprobado». Solo se puede registrar la respuesta de una solicitud en estado «Solicitado».",
    })
    renderDetalle()
    const dialogo = await abrirDialogoRespuesta()

    fireEvent.click(
      within(dialogo).getByRole("radio", { name: /Aprobar solicitud/ }),
    )
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Aprobar solicitud" }),
    )

    expect(
      await within(dialogo).findByText(
        /El convenio está en estado «Aprobado»/,
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      expect.stringContaining("El convenio está en estado «Aprobado»"),
    )
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getAllByText("Solicitado")).toHaveLength(2)
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("muestra error comprensible si la acción falla de forma inesperada", async () => {
    accionResponderMock.mockRejectedValue(new Error("Falla DB"))
    renderDetalle()
    const dialogo = await abrirDialogoRespuesta()

    fireEvent.click(
      within(dialogo).getByRole("radio", { name: /Rechazar solicitud/ }),
    )
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Rechazar solicitud" }),
    )

    expect(
      await within(dialogo).findByText(
        "No se pudo registrar la respuesta del convenio. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "No se pudo registrar la respuesta del convenio. Inténtalo de nuevo.",
    )
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  it("bloquea envíos duplicados al confirmar la respuesta", async () => {
    let resolver: (resultado: ResultadoRespuestaPrestamoUI) => void = () => {}
    accionResponderMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderDetalle()
    const dialogo = await abrirDialogoRespuesta()

    fireEvent.click(
      within(dialogo).getByRole("radio", { name: /Aprobar solicitud/ }),
    )
    const confirmar = within(dialogo).getByRole("button", {
      name: "Aprobar solicitud",
    })
    fireEvent.click(confirmar)
    fireEvent.click(confirmar)

    await waitFor(() => expect(accionResponderMock).toHaveBeenCalledTimes(1))
    expect((confirmar as HTMLButtonElement).disabled).toBe(true)

    resolver({
      ok: true,
      convenioId: 7,
      estado: "approved",
      estadoItems: "requested",
    })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("muestra estado vacío cuando el convenio no tiene ítems", () => {
    renderDetalle({ ...convenio, items: [] })

    expect(
      screen.getByText("Este convenio no tiene obras solicitadas"),
    ).toBeTruthy()
  })

  it("muestra la acción de formalizar solo en estado aprobado", () => {
    const { unmount } = renderDetalle({
      ...convenio,
      status: "approved",
    })

    expect(
      screen.getByRole("button", { name: "Formalizar convenio" }),
    ).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Registrar respuesta" }),
    ).toBeNull()
    unmount()

    for (const status of [
      "requested",
      "rejected",
      "formalized",
      "closed",
    ] as const) {
      const { unmount: desmontar } = renderDetalle({ ...convenio, status })
      expect(
        screen.queryByRole("button", { name: "Formalizar convenio" }),
      ).toBeNull()
      desmontar()
    }
  })

  it("valida la fecha de firma obligatoria antes de confirmar", async () => {
    renderDetalle({ ...convenio, status: "approved" })
    fireEvent.click(
      screen.getByRole("button", { name: "Formalizar convenio" }),
    )
    const dialogo = await screen.findByRole("dialog")

    expect(
      within(dialogo).getByLabelText(/Fecha de firma/),
    ).toBeTruthy()

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Confirmar formalización",
      }),
    )

    expect(
      await within(dialogo).findByText(
        "Ingresa la fecha de firma del convenio.",
      ),
    ).toBeTruthy()
    expect(accionFormalizarMock).not.toHaveBeenCalled()
  })

  it("formaliza el convenio, actualiza insignia, fecha y estado", async () => {
    accionFormalizarMock.mockResolvedValue({
      ok: true,
      convenioId: 7,
      estado: "formalized",
      signedAt: "2026-02-20",
    })
    renderDetalle({ ...convenio, status: "approved" })
    fireEvent.click(
      screen.getByRole("button", { name: "Formalizar convenio" }),
    )
    const dialogo = await screen.findByRole("dialog")

    fireEvent.change(within(dialogo).getByLabelText(/Fecha de firma/), {
      target: { value: "2026-02-20" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Confirmar formalización",
      }),
    )

    await waitFor(() =>
      expect(accionFormalizarMock).toHaveBeenCalledWith({
        loanAgreementId: 7,
        signedAt: "2026-02-20",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se formalizó el convenio de préstamo.",
    )
    expect(screen.getByText("Formalizado")).toBeTruthy()
    expect(screen.getByText("Fecha de firma")).toBeTruthy()
    expect(screen.getByText(formatearFecha("2026-02-20"))).toBeTruthy()
    expect(screen.getByText(/Fecha de formalización:/)).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Formalizar convenio" }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Registrar respuesta" }),
    ).toBeNull()
    expect(screen.getAllByText("Solicitado")).toHaveLength(1)
  })

  it("muestra el error de negocio al formalizar y conserva el diálogo abierto", async () => {
    accionFormalizarMock.mockResolvedValue({
      ok: false,
      codigo: "estado_invalido",
      mensaje:
        "El convenio está en estado «Solicitado». Solo se puede formalizar un convenio en estado «Aprobado».",
    })
    renderDetalle({ ...convenio, status: "approved" })
    fireEvent.click(
      screen.getByRole("button", { name: "Formalizar convenio" }),
    )
    const dialogo = await screen.findByRole("dialog")

    fireEvent.change(within(dialogo).getByLabelText(/Fecha de firma/), {
      target: { value: "2026-02-20" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Confirmar formalización",
      }),
    )

    expect(
      await within(dialogo).findByText(
        /El convenio está en estado «Solicitado»/,
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      expect.stringContaining("El convenio está en estado «Solicitado»"),
    )
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.queryByText("Formalizado")).toBeNull()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("muestra error comprensible si la formalización falla de forma inesperada", async () => {
    accionFormalizarMock.mockRejectedValue(new Error("Falla DB"))
    renderDetalle({ ...convenio, status: "approved" })
    fireEvent.click(
      screen.getByRole("button", { name: "Formalizar convenio" }),
    )
    const dialogo = await screen.findByRole("dialog")

    fireEvent.change(within(dialogo).getByLabelText(/Fecha de firma/), {
      target: { value: "2026-02-20" },
    })
    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Confirmar formalización",
      }),
    )

    expect(
      await within(dialogo).findByText(
        "No se pudo formalizar el convenio de préstamo. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "No se pudo formalizar el convenio de préstamo. Inténtalo de nuevo.",
    )
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  it("bloquea envíos duplicados al confirmar la formalización", async () => {
    let resolver: (resultado: ResultadoFormalizacionPrestamoUI) => void =
      () => {}
    accionFormalizarMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderDetalle({ ...convenio, status: "approved" })
    fireEvent.click(
      screen.getByRole("button", { name: "Formalizar convenio" }),
    )
    const dialogo = await screen.findByRole("dialog")

    fireEvent.change(within(dialogo).getByLabelText(/Fecha de firma/), {
      target: { value: "2026-02-20" },
    })
    const confirmar = within(dialogo).getByRole("button", {
      name: "Confirmar formalización",
    })
    fireEvent.click(confirmar)
    fireEvent.click(confirmar)

    await waitFor(() => expect(accionFormalizarMock).toHaveBeenCalledTimes(1))
    expect((confirmar as HTMLButtonElement).disabled).toBe(true)

    resolver({
      ok: true,
      convenioId: 7,
      estado: "formalized",
      signedAt: "2026-02-20",
    })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })
})

describe("detalle de convenio: recepción y verificación de ítems", () => {
  const convenioFormalizado: ConvenioDetalleDTO = {
    ...convenio,
    status: "formalized",
    signedAt: "2026-02-20",
  }

  const itemSolicitado = convenio.items[0]!

  beforeEach(() => {
    accionResponderMock.mockReset()
    accionFormalizarMock.mockReset()
    accionGestionarItemMock.mockReset()
    accionCerrarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("ofrece la acción según el estado de cada ítem en convenio formalizado", () => {
    renderDetalle({
      ...convenioFormalizado,
      items: [
        { ...itemSolicitado, artworkId: 12, artworkName: "Obra solicitada", status: "requested" },
        { ...itemSolicitado, artworkId: 13, artworkName: "Obra en tránsito", status: "in_transit" },
        {
          ...itemSolicitado,
          artworkId: 14,
          artworkName: "Obra recibida",
          status: "received",
          receivedAt: "2026-03-02T10:00:00.000Z",
        },
        { ...itemSolicitado, artworkId: 15, artworkName: "Obra verificada", status: "verified", receivedAt: "2026-03-02T10:00:00.000Z" },
        { ...itemSolicitado, artworkId: 16, artworkName: "Obra devuelta", status: "returned", receivedAt: "2026-03-02T10:00:00.000Z", returnedAt: "2026-06-29T15:30:00.000Z" },
        { ...itemSolicitado, artworkId: 17, artworkName: "Obra rechazada", status: "rejected" },
      ],
    })

    expect(
      screen.getByRole("button", { name: "Registrar recepción de Obra solicitada" }),
    ).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "Registrar recepción de Obra en tránsito" }),
    ).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "Verificar de Obra recibida" }),
    ).toBeTruthy()
    expect(
      screen.getByRole("button", {
        name: "Registrar devolución de Obra recibida",
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole("button", {
        name: "Registrar devolución de Obra verificada",
      }),
    ).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Verificar de Obra solicitada" }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Registrar recepción de Obra recibida" }),
    ).toBeNull()

    for (const nombre of ["Obra solicitada", "Obra en tránsito"]) {
      const fila = screen.getByText(nombre).closest("tr")!
      expect(
        within(fila).queryByRole("button", { name: /Registrar devolución/ }),
      ).toBeNull()
    }
    for (const nombre of ["Obra devuelta", "Obra rechazada"]) {
      const fila = screen.getByText(nombre).closest("tr")!
      expect(within(fila).queryByRole("button")).toBeNull()
    }
    expect(
      screen.getAllByText(formatearFechaHora("2026-03-02T10:00:00.000Z"))
        .length,
    ).toBeGreaterThan(0)
  })

  it("no ofrece acciones de ítems en convenios no formalizados", () => {
    for (const status of [
      "requested",
      "approved",
      "rejected",
      "closed",
    ] as const) {
      const { unmount } = renderDetalle({
        ...convenio,
        status,
        items: [
          { ...itemSolicitado, artworkId: 12, artworkName: "Obra solicitada", status: "requested" },
          {
            ...itemSolicitado,
            artworkId: 14,
            artworkName: "Obra recibida",
            status: "received",
            receivedAt: "2026-03-02T10:00:00.000Z",
          },
        ],
      })

      expect(
        screen.queryByRole("button", { name: /Registrar recepción/ }),
      ).toBeNull()
      expect(screen.queryByRole("button", { name: /^Verificar/ })).toBeNull()
      expect(
        screen.queryByRole("button", { name: /Registrar devolución/ }),
      ).toBeNull()
      expect(
        screen.queryByRole("columnheader", { name: "Acciones" }),
      ).toBeNull()
      unmount()
    }
  })

  it("confirma la recepción, actualiza estado y fecha y habilita la verificación", async () => {
    accionGestionarItemMock.mockResolvedValue({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "recepcion",
      estado: "received",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: null,
    })
    renderDetalle({
      ...convenioFormalizado,
      items: [itemSolicitado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar recepción de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    expect(dialogo.textContent).toContain("Registrar recepción de obra")
    expect(dialogo.textContent).toContain("Amanecer sobre la ciénaga")
    expect(accionGestionarItemMock).not.toHaveBeenCalled()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar recepción" }),
    )

    await waitFor(() =>
      expect(accionGestionarItemMock).toHaveBeenCalledWith({
        loanAgreementId: 7,
        artworkId: 12,
        accion: "recepcion",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())

    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró la recepción de «Amanecer sobre la ciénaga».",
    )
    const fila = screen.getByText("Amanecer sobre la ciénaga").closest("tr")!
    expect(within(fila).getByText("Recibido")).toBeTruthy()
    expect(
      within(fila).getByText(formatearFechaHora("2026-03-02T10:00:00.000Z")),
    ).toBeTruthy()
    expect(
      within(fila).getByRole("button", {
        name: "Verificar de Amanecer sobre la ciénaga",
      }),
    ).toBeTruthy()
    expect(
      within(fila).queryByRole("button", { name: /Registrar recepción/ }),
    ).toBeNull()
  })

  it("confirma la verificación y conserva la fecha de recepción", async () => {
    accionGestionarItemMock.mockResolvedValue({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "verificacion",
      estado: "verified",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: null,
    })
    renderDetalle({
      ...convenioFormalizado,
      items: [
        {
          ...itemSolicitado,
          status: "received",
          receivedAt: "2026-03-02T10:00:00.000Z",
        },
      ],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Verificar de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    expect(dialogo.textContent).toContain("Verificar obra recibida")
    expect(dialogo.textContent).toContain("conservando la fecha de recepción")

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar verificación" }),
    )

    await waitFor(() =>
      expect(accionGestionarItemMock).toHaveBeenCalledWith({
        loanAgreementId: 7,
        artworkId: 12,
        accion: "verificacion",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())

    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se verificó «Amanecer sobre la ciénaga».",
    )
    const fila = screen.getByText("Amanecer sobre la ciénaga").closest("tr")!
    expect(within(fila).getByText("Verificado")).toBeTruthy()
    expect(
      within(fila).getByText(formatearFechaHora("2026-03-02T10:00:00.000Z")),
    ).toBeTruthy()
    expect(within(fila).queryByRole("button", { name: /^Verificar/ })).toBeNull()
    expect(
      within(fila).getByRole("button", {
        name: "Registrar devolución de Amanecer sobre la ciénaga",
      }),
    ).toBeTruthy()
  })

  it("muestra el error de negocio y conserva el diálogo abierto", async () => {
    accionGestionarItemMock.mockResolvedValue({
      ok: false,
      codigo: "estado_item_invalido",
      mensaje:
        "El ítem de préstamo está en estado «Verificado». Solo se puede registrar la recepción de un ítem en estado «Solicitado» o «En tránsito».",
    })
    renderDetalle({
      ...convenioFormalizado,
      items: [itemSolicitado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar recepción de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar recepción" }),
    )

    expect(
      await within(dialogo).findByText(/está en estado «Verificado»/),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      expect.stringContaining("está en estado «Verificado»"),
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
    expect(screen.getByText("Solicitado")).toBeTruthy()
  })

  it("muestra error comprensible si la recepción falla de forma inesperada", async () => {
    accionGestionarItemMock.mockRejectedValue(new Error("Falla DB"))
    renderDetalle({
      ...convenioFormalizado,
      items: [itemSolicitado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar recepción de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar recepción" }),
    )

    expect(
      await within(dialogo).findByText(
        "No se pudo registrar la recepción de la obra. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "No se pudo registrar la recepción de la obra. Inténtalo de nuevo.",
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
  })

  it("muestra error comprensible si la verificación falla de forma inesperada", async () => {
    accionGestionarItemMock.mockRejectedValue(new Error("Falla DB"))
    renderDetalle({
      ...convenioFormalizado,
      items: [
        {
          ...itemSolicitado,
          status: "received",
          receivedAt: "2026-03-02T10:00:00.000Z",
        },
      ],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Verificar de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar verificación" }),
    )

    expect(
      await within(dialogo).findByText(
        "No se pudo verificar la obra. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "No se pudo verificar la obra. Inténtalo de nuevo.",
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
  })

  it("bloquea envíos duplicados al confirmar la recepción", async () => {
    let resolver: (resultado: ResultadoGestionItemPrestamoUI) => void = () => {}
    accionGestionarItemMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderDetalle({
      ...convenioFormalizado,
      items: [itemSolicitado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar recepción de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    const confirmar = within(dialogo).getByRole("button", {
      name: "Confirmar recepción",
    })
    fireEvent.click(confirmar)
    fireEvent.click(confirmar)

    await waitFor(() =>
      expect(accionGestionarItemMock).toHaveBeenCalledTimes(1),
    )
    expect((confirmar as HTMLButtonElement).disabled).toBe(true)

    resolver({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "recepcion",
      estado: "received",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: null,
    })
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  })

  it("cancela la confirmación sin llamar a la acción", async () => {
    renderDetalle({
      ...convenioFormalizado,
      items: [itemSolicitado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar recepción de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(accionGestionarItemMock).not.toHaveBeenCalled()
  })
})

describe("detalle de convenio: devolución de ítems", () => {
  const convenioFormalizado: ConvenioDetalleDTO = {
    ...convenio,
    status: "formalized",
    signedAt: "2026-02-20",
  }

  const itemBase = convenio.items[0]!

  const itemVerificado = {
    ...itemBase,
    status: "verified" as const,
    receivedAt: "2026-03-02T10:00:00.000Z",
  }

  beforeEach(() => {
    accionResponderMock.mockReset()
    accionFormalizarMock.mockReset()
    accionGestionarItemMock.mockReset()
    accionCerrarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("confirma la devolución de un ítem verificado y actualiza estado y fecha", async () => {
    accionGestionarItemMock.mockResolvedValue({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
      estado: "returned",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: "2026-06-29T15:30:00.000Z",
    })
    renderDetalle({
      ...convenioFormalizado,
      items: [itemVerificado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar devolución de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    expect(dialogo.textContent).toContain("Registrar devolución de obra")
    expect(dialogo.textContent).toContain("museo externo")
    expect(accionGestionarItemMock).not.toHaveBeenCalled()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar devolución" }),
    )

    await waitFor(() =>
      expect(accionGestionarItemMock).toHaveBeenCalledWith({
        loanAgreementId: 7,
        artworkId: 12,
        accion: "devolucion",
      }),
    )
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())

    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró la devolución de «Amanecer sobre la ciénaga».",
    )
    const fila = screen.getByText("Amanecer sobre la ciénaga").closest("tr")!
    expect(within(fila).getByText("Devuelto")).toBeTruthy()
    expect(
      within(fila).getByText(formatearFechaHora("2026-03-02T10:00:00.000Z")),
    ).toBeTruthy()
    expect(
      within(fila).getByText(formatearFechaHora("2026-06-29T15:30:00.000Z")),
    ).toBeTruthy()
    expect(within(fila).queryByRole("button")).toBeNull()
  })

  it("permite devolver un ítem recién recibido conservando la recepción", async () => {
    accionGestionarItemMock.mockResolvedValue({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
      estado: "returned",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: "2026-06-29T15:30:00.000Z",
    })
    renderDetalle({
      ...convenioFormalizado,
      items: [{ ...itemBase, status: "received", receivedAt: "2026-03-02T10:00:00.000Z" }],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar devolución de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar devolución" }),
    )

    await waitFor(() =>
      expect(accionGestionarItemMock).toHaveBeenCalledTimes(1),
    )
    const fila = screen.getByText("Amanecer sobre la ciénaga").closest("tr")!
    await waitFor(() => expect(within(fila).getByText("Devuelto")).toBeTruthy())
    expect(
      within(fila).getByText(formatearFechaHora("2026-03-02T10:00:00.000Z")),
    ).toBeTruthy()
    expect(
      within(fila).getByText(formatearFechaHora("2026-06-29T15:30:00.000Z")),
    ).toBeTruthy()
  })

  it("muestra el error de negocio y conserva el diálogo abierto", async () => {
    accionGestionarItemMock.mockResolvedValue({
      ok: false,
      codigo: "estado_item_invalido",
      mensaje:
        "El ítem de préstamo está en estado «Devuelto». Solo se puede registrar la devolución de un ítem en estado «Recibido» o «Verificado».",
    })
    renderDetalle({
      ...convenioFormalizado,
      items: [itemVerificado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar devolución de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar devolución" }),
    )

    expect(
      await within(dialogo).findByText(/está en estado «Devuelto»/),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      expect.stringContaining("está en estado «Devuelto»"),
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
    expect(screen.getByText("Verificado")).toBeTruthy()
  })

  it("muestra error comprensible si la devolución falla de forma inesperada", async () => {
    accionGestionarItemMock.mockRejectedValue(new Error("Falla DB"))
    renderDetalle({
      ...convenioFormalizado,
      items: [itemVerificado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar devolución de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar devolución" }),
    )

    expect(
      await within(dialogo).findByText(
        "No se pudo registrar la devolución de la obra. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "No se pudo registrar la devolución de la obra. Inténtalo de nuevo.",
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
  })

  it("bloquea envíos duplicados al confirmar la devolución", async () => {
    let resolver: (resultado: ResultadoGestionItemPrestamoUI) => void = () => {}
    accionGestionarItemMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderDetalle({
      ...convenioFormalizado,
      items: [itemVerificado],
    })

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar devolución de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    const confirmar = within(dialogo).getByRole("button", {
      name: "Confirmar devolución",
    })
    fireEvent.click(confirmar)
    fireEvent.click(confirmar)

    await waitFor(() =>
      expect(accionGestionarItemMock).toHaveBeenCalledTimes(1),
    )
    expect((confirmar as HTMLButtonElement).disabled).toBe(true)

    resolver({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
      estado: "returned",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: "2026-06-29T15:30:00.000Z",
    })
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  })
})

describe("detalle de convenio: cierre de convenio", () => {
  const convenioFormalizado: ConvenioDetalleDTO = {
    ...convenio,
    status: "formalized",
    signedAt: "2026-02-20",
  }

  const itemBase = convenio.items[0]!

  const itemDevuelto = {
    ...itemBase,
    status: "returned" as const,
    receivedAt: "2026-03-02T10:00:00.000Z",
    returnedAt: "2026-06-29T15:30:00.000Z",
  }

  beforeEach(() => {
    accionResponderMock.mockReset()
    accionFormalizarMock.mockReset()
    accionGestionarItemMock.mockReset()
    accionCerrarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra la acción de cerrar solo en estado formalizado", () => {
    const { unmount } = renderDetalle(convenioFormalizado)
    expect(
      screen.getByRole("button", { name: "Cerrar convenio" }),
    ).toBeTruthy()
    unmount()

    for (const status of [
      "requested",
      "approved",
      "rejected",
      "closed",
    ] as const) {
      const { unmount: desmontar } = renderDetalle({ ...convenio, status })
      expect(
        screen.queryByRole("button", { name: "Cerrar convenio" }),
      ).toBeNull()
      desmontar()
    }
  })

  it("bloquea el cierre y lista las obras pendientes con su estado", async () => {
    renderDetalle({
      ...convenioFormalizado,
      items: [
        {
          ...itemDevuelto,
          artworkId: 12,
          artworkName: "Obra devuelta",
        },
        {
          ...itemBase,
          artworkId: 13,
          artworkName: "Obra recibida",
          status: "received",
          receivedAt: "2026-03-02T10:00:00.000Z",
        },
        {
          ...itemBase,
          artworkId: 14,
          artworkName: "Obra en tránsito",
          status: "in_transit",
        },
      ],
    })

    fireEvent.click(screen.getByRole("button", { name: "Cerrar convenio" }))
    const dialogo = await screen.findByRole("alertdialog")

    expect(
      within(dialogo).getByText("No se puede cerrar el convenio"),
    ).toBeTruthy()
    expect(within(dialogo).getByText("Obra recibida")).toBeTruthy()
    expect(within(dialogo).getByText("Obra en tránsito")).toBeTruthy()
    expect(within(dialogo).getByText("Recibido")).toBeTruthy()
    expect(within(dialogo).getByText("En tránsito")).toBeTruthy()
    expect(within(dialogo).queryByText("Obra devuelta")).toBeNull()
    expect(
      within(dialogo).queryByRole("button", { name: "Confirmar cierre" }),
    ).toBeNull()
    expect(accionCerrarMock).not.toHaveBeenCalled()

    fireEvent.click(within(dialogo).getByRole("button", { name: "Entendido" }))
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(accionCerrarMock).not.toHaveBeenCalled()
  })

  it("confirma el cierre cuando todas las obras están devueltas y deja el convenio de solo consulta", async () => {
    accionCerrarMock.mockResolvedValue({
      ok: true,
      convenioId: 7,
      estado: "closed",
    })
    renderDetalle({
      ...convenioFormalizado,
      items: [itemDevuelto],
    })

    fireEvent.click(screen.getByRole("button", { name: "Cerrar convenio" }))
    const dialogo = await screen.findByRole("alertdialog")
    expect(dialogo.textContent).toContain("«Cerrado»")
    expect(dialogo.textContent).toContain("solo consulta")
    expect(accionCerrarMock).not.toHaveBeenCalled()

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar cierre" }),
    )

    await waitFor(() =>
      expect(accionCerrarMock).toHaveBeenCalledWith({ loanAgreementId: 7 }),
    )
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())

    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se cerró el convenio de préstamo.",
    )
    expect(screen.getByText("Cerrado")).toBeTruthy()
    expect(screen.getByText(/está cerrado y no admite más acciones/)).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Cerrar convenio" }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: /Registrar recepción/ }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: /Registrar devolución/ }),
    ).toBeNull()
    expect(
      screen.queryByRole("columnheader", { name: "Acciones" }),
    ).toBeNull()
  })

  it("muestra el error de negocio con obras pendientes y conserva el diálogo abierto", async () => {
    accionCerrarMock.mockResolvedValue({
      ok: false,
      codigo: "items_pendientes",
      mensaje:
        "No se puede cerrar el convenio porque hay obras sin devolver. Obras pendientes: «Amanecer sobre la ciénaga» (Recibido).",
      itemsPendientes: [
        {
          artworkId: 12,
          artworkName: "Amanecer sobre la ciénaga",
          status: "received",
        },
      ],
    })
    renderDetalle({
      ...convenioFormalizado,
      items: [itemDevuelto],
    })

    fireEvent.click(screen.getByRole("button", { name: "Cerrar convenio" }))
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar cierre" }),
    )

    expect(
      await within(dialogo).findByText(/hay obras sin devolver/),
    ).toBeTruthy()
    expect(within(dialogo).getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(
      within(dialogo).queryByRole("button", { name: "Confirmar cierre" }),
    ).toBeNull()
    expect(toastErrorMock).toHaveBeenCalledWith(
      expect.stringContaining("Obras pendientes"),
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(screen.getByText("Formalizado")).toBeTruthy()
    expect(screen.queryByText("Cerrado")).toBeNull()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("muestra error comprensible si el cierre falla de forma inesperada", async () => {
    accionCerrarMock.mockRejectedValue(new Error("Falla DB"))
    renderDetalle({
      ...convenioFormalizado,
      items: [itemDevuelto],
    })

    fireEvent.click(screen.getByRole("button", { name: "Cerrar convenio" }))
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Confirmar cierre" }),
    )

    expect(
      await within(dialogo).findByText(
        "No se pudo cerrar el convenio de préstamo. Inténtalo de nuevo.",
      ),
    ).toBeTruthy()
    expect(toastErrorMock).toHaveBeenCalledWith(
      "No se pudo cerrar el convenio de préstamo. Inténtalo de nuevo.",
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
  })

  it("bloquea envíos duplicados al confirmar el cierre", async () => {
    let resolver: (resultado: ResultadoCierrePrestamoUI) => void = () => {}
    accionCerrarMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderDetalle({
      ...convenioFormalizado,
      items: [itemDevuelto],
    })

    fireEvent.click(screen.getByRole("button", { name: "Cerrar convenio" }))
    const dialogo = await screen.findByRole("alertdialog")
    const confirmar = within(dialogo).getByRole("button", {
      name: "Confirmar cierre",
    })
    fireEvent.click(confirmar)
    fireEvent.click(confirmar)

    await waitFor(() => expect(accionCerrarMock).toHaveBeenCalledTimes(1))
    expect((confirmar as HTMLButtonElement).disabled).toBe(true)

    resolver({ ok: true, convenioId: 7, estado: "closed" })
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  })
})
