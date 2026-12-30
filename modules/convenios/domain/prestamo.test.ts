import { describe, expect, it } from "vitest"
import {
  ESTADO_CONVENIO_FORMALIZADO,
  ESTADO_ITEM_PRESTAMO_DEVUELTO,
  ESTADO_ITEM_PRESTAMO_EN_TRANSITO,
  ESTADO_ITEM_PRESTAMO_RECHAZADO,
  ESTADO_ITEM_PRESTAMO_RECIBIDO,
  ESTADO_ITEM_PRESTAMO_SOLICITADO,
  ESTADO_ITEM_PRESTAMO_VERIFICADO,
  ETIQUETAS_ESTADO_CONVENIO,
  ETIQUETAS_ESTADO_ITEM_PRESTAMO,
  MENSAJE_CONVENIO_ITEMS_PENDIENTES_CIERRE,
  MENSAJE_CONVENIO_NO_APROBADO,
  MENSAJE_CONVENIO_NO_FORMALIZADO_CIERRE,
  MENSAJE_CONVENIO_NO_FORMALIZADO_DEVOLUCION,
  MENSAJE_CONVENIO_NO_FORMALIZADO_ITEM,
  MENSAJE_CONVENIO_NO_SOLICITADO,
  MENSAJE_ITEM_NO_DEVOLUBLE,
  MENSAJE_ITEM_NO_RECEPCIONABLE,
  MENSAJE_ITEM_NO_VERIFICABLE,
  MENSAJE_PRESTAMO_OBRAS_NO_ELEGIBLES,
  esAccionItemPrestamoValida,
  esExposicionTemporalConvenio,
  esFechaDevolucionValida,
  esFechaPrestamoValida,
  esItemDevueltoPrestamo,
  esObraElegiblePrestamo,
  esRangoFechasPrestamoValido,
  esRespuestaPrestamoValida,
  formatearMensajeConvenioNoAprobado,
  formatearMensajeConvenioNoFormalizado,
  formatearMensajeConvenioNoFormalizadoCierre,
  formatearMensajeConvenioNoFormalizadoDevolucion,
  formatearMensajeConvenioNoSolicitado,
  formatearMensajeItemNoDevoluble,
  formatearMensajeItemNoRecepcionable,
  formatearMensajeItemNoVerificable,
  formatearMensajeItemsPendientesCierre,
  formatearMensajeObrasNoElegibles,
  obtenerEstadoItemTrasAccion,
  obtenerItemsPendientesCierre,
  obtenerObrasNoElegibles,
  obtenerTransicionRespuestaPrestamo,
  parsearIdConvenio,
  puedeCerrarConvenio,
  puedeDevolverItem,
  puedeFormalizarConvenio,
  puedeRegistrarRecepcionItem,
  puedeRegistrarTransitoItem,
  puedeResponderSolicitudPrestamo,
  puedeVerificarItem,
  type ObraSolicitudPrestamo,
} from "./prestamo"

describe("dominio de ítems de préstamo", () => {
  it("permite tránsito solo para ítems solicitados de convenios formalizados", () => {
    expect(
      puedeRegistrarTransitoItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_SOLICITADO,
      ),
    ).toBe(true)
    expect(
      puedeRegistrarTransitoItem("approved", ESTADO_ITEM_PRESTAMO_SOLICITADO),
    ).toBe(false)
    expect(
      puedeRegistrarTransitoItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_EN_TRANSITO,
      ),
    ).toBe(false)
    expect(
      puedeRegistrarTransitoItem(ESTADO_CONVENIO_FORMALIZADO, "received"),
    ).toBe(false)
  })
})

describe("dominio de respuesta a solicitud de préstamo", () => {
  it("solo permite responder solicitudes en estado solicitado", () => {
    expect(puedeResponderSolicitudPrestamo("requested")).toBe(true)
    expect(puedeResponderSolicitudPrestamo("approved")).toBe(false)
    expect(puedeResponderSolicitudPrestamo("rejected")).toBe(false)
    expect(puedeResponderSolicitudPrestamo("formalized")).toBe(false)
    expect(puedeResponderSolicitudPrestamo("closed")).toBe(false)
  })

  it("valida respuestas permitidas", () => {
    expect(esRespuestaPrestamoValida("approved")).toBe(true)
    expect(esRespuestaPrestamoValida("rejected")).toBe(true)
    expect(esRespuestaPrestamoValida("formalized")).toBe(false)
    expect(esRespuestaPrestamoValida("requested")).toBe(false)
    expect(esRespuestaPrestamoValida(null)).toBe(false)
  })

  it("aprobar conserva ítems solicitados y rechazar rechaza convenio e ítems", () => {
    expect(obtenerTransicionRespuestaPrestamo("approved")).toEqual({
      estadoConvenio: "approved",
      estadoItems: ESTADO_ITEM_PRESTAMO_SOLICITADO,
    })
    expect(obtenerTransicionRespuestaPrestamo("rejected")).toEqual({
      estadoConvenio: "rejected",
      estadoItems: ESTADO_ITEM_PRESTAMO_RECHAZADO,
    })
  })

  it("explica el estado actual cuando el convenio ya no admite respuesta", () => {
    expect(formatearMensajeConvenioNoSolicitado("approved")).toContain(
      "«Aprobado»",
    )
    expect(formatearMensajeConvenioNoSolicitado("rejected")).toContain(
      "«Rechazado»",
    )
    expect(formatearMensajeConvenioNoSolicitado("formalized")).toContain(
      "«Formalizado»",
    )
    expect(formatearMensajeConvenioNoSolicitado("closed")).toContain(
      "«Cerrado»",
    )
    expect(formatearMensajeConvenioNoSolicitado("approved")).toContain(
      MENSAJE_CONVENIO_NO_SOLICITADO,
    )
  })
})

describe("dominio de formalización de convenios", () => {
  it("solo permite formalizar convenios aprobados", () => {
    expect(puedeFormalizarConvenio("approved")).toBe(true)
    expect(puedeFormalizarConvenio("requested")).toBe(false)
    expect(puedeFormalizarConvenio("rejected")).toBe(false)
    expect(puedeFormalizarConvenio("formalized")).toBe(false)
    expect(puedeFormalizarConvenio("closed")).toBe(false)
  })

  it("explica el estado actual cuando el convenio no admite formalización", () => {
    expect(formatearMensajeConvenioNoAprobado("requested")).toContain(
      "«Solicitado»",
    )
    expect(formatearMensajeConvenioNoAprobado("rejected")).toContain(
      "«Rechazado»",
    )
    expect(formatearMensajeConvenioNoAprobado("formalized")).toContain(
      "«Formalizado»",
    )
    expect(formatearMensajeConvenioNoAprobado("closed")).toContain(
      "«Cerrado»",
    )
    expect(formatearMensajeConvenioNoAprobado("requested")).toContain(
      MENSAJE_CONVENIO_NO_APROBADO,
    )
  })

  it("valida fechas de firma reales en formato ISO", () => {
    expect(esFechaPrestamoValida("2026-02-20")).toBe(true)
    expect(esFechaPrestamoValida("2026-02-30")).toBe(false)
    expect(esFechaPrestamoValida("20/02/2026")).toBe(false)
    expect(esFechaPrestamoValida("")).toBe(false)
  })
})

describe("dominio de convenios de préstamo", () => {
  it("expone etiquetas en español para estados de convenio e ítem", () => {
    expect(ETIQUETAS_ESTADO_CONVENIO).toEqual({
      requested: "Solicitado",
      approved: "Aprobado",
      rejected: "Rechazado",
      formalized: "Formalizado",
      closed: "Cerrado",
    })
    expect(ETIQUETAS_ESTADO_ITEM_PRESTAMO).toEqual({
      requested: "Solicitado",
      in_transit: "En tránsito",
      received: "Recibido",
      verified: "Verificado",
      returned: "Devuelto",
      rejected: "Rechazado",
    })
  })

  it("valida fechas reales y rango con fin posterior al inicio", () => {
    expect(esFechaPrestamoValida("2026-02-28")).toBe(true)
    expect(esFechaPrestamoValida("2026-02-30")).toBe(false)
    expect(esFechaPrestamoValida("28/02/2026")).toBe(false)
    expect(esRangoFechasPrestamoValido("2026-03-01", "2026-06-30")).toBe(true)
    expect(esRangoFechasPrestamoValido("2026-06-30", "2026-06-30")).toBe(false)
    expect(esRangoFechasPrestamoValido("2026-07-01", "2026-06-30")).toBe(false)
  })

  it("solo admite exposiciones temporales", () => {
    expect(esExposicionTemporalConvenio("temporary")).toBe(true)
    expect(esExposicionTemporalConvenio("permanent")).toBe(false)
    expect(esExposicionTemporalConvenio("otra")).toBe(false)
  })

  it("valida elegibilidad de obras prestadas del museo externo", () => {
    const obras: ObraSolicitudPrestamo[] = [
      {
        id: 1,
        name: "Obra elegible",
        isOwned: false,
        ownerMuseumId: 5,
      },
      {
        id: 2,
        name: "Obra propia",
        isOwned: true,
        ownerMuseumId: null,
      },
      {
        id: 3,
        name: "Obra de otro museo",
        isOwned: false,
        ownerMuseumId: 8,
      },
    ]

    expect(esObraElegiblePrestamo(obras[0], 5)).toBe(true)
    expect(esObraElegiblePrestamo(obras[1], 5)).toBe(false)
    expect(esObraElegiblePrestamo(obras[2], 5)).toBe(false)
    expect(obtenerObrasNoElegibles(obras, 5).map((obra) => obra.id)).toEqual([
      2, 3,
    ])
    expect(formatearMensajeObrasNoElegibles([])).toBe(
      MENSAJE_PRESTAMO_OBRAS_NO_ELEGIBLES,
    )
    expect(formatearMensajeObrasNoElegibles(obras.slice(1))).toContain(
      "«Obra propia», «Obra de otro museo»",
    )
  })

  it("parsea ids de convenio desde ruta o número", () => {
    expect(parsearIdConvenio("12")).toBe(12)
    expect(parsearIdConvenio(12)).toBe(12)
    expect(parsearIdConvenio("0")).toBeNull()
    expect(parsearIdConvenio("abc")).toBeNull()
    expect(parsearIdConvenio(-1)).toBeNull()
    expect(parsearIdConvenio(1.5)).toBeNull()
  })
})

describe("dominio de recepción y verificación de ítems de préstamo", () => {
  it("solo permite recepcionar ítems solicitados o en tránsito de convenios formalizados", () => {
    expect(
      puedeRegistrarRecepcionItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_SOLICITADO,
      ),
    ).toBe(true)
    expect(
      puedeRegistrarRecepcionItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_EN_TRANSITO,
      ),
    ).toBe(true)

    for (const estadoItem of [
      "received",
      "verified",
      "returned",
      "rejected",
    ] as const) {
      expect(
        puedeRegistrarRecepcionItem(ESTADO_CONVENIO_FORMALIZADO, estadoItem),
      ).toBe(false)
    }
    for (const estadoConvenio of [
      "requested",
      "approved",
      "rejected",
      "closed",
    ] as const) {
      expect(
        puedeRegistrarRecepcionItem(
          estadoConvenio,
          ESTADO_ITEM_PRESTAMO_SOLICITADO,
        ),
      ).toBe(false)
    }
  })

  it("solo permite verificar ítems recibidos de convenios formalizados", () => {
    expect(
      puedeVerificarItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_RECIBIDO,
      ),
    ).toBe(true)

    for (const estadoItem of [
      "requested",
      "in_transit",
      "verified",
      "returned",
      "rejected",
    ] as const) {
      expect(
        puedeVerificarItem(ESTADO_CONVENIO_FORMALIZADO, estadoItem),
      ).toBe(false)
    }
    for (const estadoConvenio of [
      "requested",
      "approved",
      "rejected",
      "closed",
    ] as const) {
      expect(
        puedeVerificarItem(estadoConvenio, ESTADO_ITEM_PRESTAMO_RECIBIDO),
      ).toBe(false)
    }
  })

  it("obtiene el estado destino de cada acción", () => {
    expect(obtenerEstadoItemTrasAccion("recepcion")).toBe(
      ESTADO_ITEM_PRESTAMO_RECIBIDO,
    )
    expect(obtenerEstadoItemTrasAccion("verificacion")).toBe(
      ESTADO_ITEM_PRESTAMO_VERIFICADO,
    )
    expect(obtenerEstadoItemTrasAccion("devolucion")).toBe(
      ESTADO_ITEM_PRESTAMO_DEVUELTO,
    )
  })

  it("valida acciones de ítem de préstamo", () => {
    expect(esAccionItemPrestamoValida("recepcion")).toBe(true)
    expect(esAccionItemPrestamoValida("verificacion")).toBe(true)
    expect(esAccionItemPrestamoValida("devolucion")).toBe(true)
    expect(esAccionItemPrestamoValida("cancelacion")).toBe(false)
    expect(esAccionItemPrestamoValida(null)).toBe(false)
  })

  it("explica el estado actual cuando el convenio no está formalizado", () => {
    for (const estado of [
      "requested",
      "approved",
      "rejected",
      "closed",
    ] as const) {
      const mensaje = formatearMensajeConvenioNoFormalizado(estado)
      expect(mensaje).toContain(`«${ETIQUETAS_ESTADO_CONVENIO[estado]}»`)
      expect(mensaje).toContain(MENSAJE_CONVENIO_NO_FORMALIZADO_ITEM)
    }
  })

  it("explica el estado actual cuando el ítem no admite recepción", () => {
    for (const estado of [
      "received",
      "verified",
      "returned",
      "rejected",
    ] as const) {
      const mensaje = formatearMensajeItemNoRecepcionable(estado)
      expect(mensaje).toContain(`«${ETIQUETAS_ESTADO_ITEM_PRESTAMO[estado]}»`)
      expect(mensaje).toContain(MENSAJE_ITEM_NO_RECEPCIONABLE)
    }
  })

  it("explica el estado actual cuando el ítem no admite verificación", () => {
    for (const estado of [
      "requested",
      "in_transit",
      "verified",
      "returned",
      "rejected",
    ] as const) {
      const mensaje = formatearMensajeItemNoVerificable(estado)
      expect(mensaje).toContain(`«${ETIQUETAS_ESTADO_ITEM_PRESTAMO[estado]}»`)
      expect(mensaje).toContain(MENSAJE_ITEM_NO_VERIFICABLE)
    }
  })
})

describe("dominio de cierre de convenios", () => {
  it("solo permite cerrar convenios formalizados", () => {
    expect(puedeCerrarConvenio("formalized")).toBe(true)
    expect(puedeCerrarConvenio("requested")).toBe(false)
    expect(puedeCerrarConvenio("approved")).toBe(false)
    expect(puedeCerrarConvenio("rejected")).toBe(false)
    expect(puedeCerrarConvenio("closed")).toBe(false)
  })

  it("explica el estado actual cuando el convenio no admite cierre", () => {
    for (const estado of [
      "requested",
      "approved",
      "rejected",
      "closed",
    ] as const) {
      const mensaje = formatearMensajeConvenioNoFormalizadoCierre(estado)
      expect(mensaje).toContain(`«${ETIQUETAS_ESTADO_CONVENIO[estado]}»`)
      expect(mensaje).toContain(MENSAJE_CONVENIO_NO_FORMALIZADO_CIERRE)
    }
  })

  it("detecta ítems devueltos y pendientes de cierre", () => {
    expect(esItemDevueltoPrestamo(ESTADO_ITEM_PRESTAMO_DEVUELTO)).toBe(true)
    for (const estado of [
      "requested",
      "in_transit",
      "received",
      "verified",
      "rejected",
    ] as const) {
      expect(esItemDevueltoPrestamo(estado)).toBe(false)
    }

    const items = [
      { artworkId: 1, artworkName: "Obra devuelta", status: "returned" as const },
      { artworkId: 2, artworkName: "Obra recibida", status: "received" as const },
      { artworkId: 3, artworkName: "Obra en tránsito", status: "in_transit" as const },
    ]
    expect(obtenerItemsPendientesCierre(items).map((item) => item.artworkId)).toEqual([
      2, 3,
    ])
  })

  it("lista las obras pendientes con su estado y detecta lista vacía", () => {
    expect(formatearMensajeItemsPendientesCierre([])).toBe(
      MENSAJE_CONVENIO_ITEMS_PENDIENTES_CIERRE,
    )
    const mensaje = formatearMensajeItemsPendientesCierre([
      { artworkName: "Amanecer", status: "received" },
      { artworkName: "Vigía", status: "in_transit" },
      { artworkName: "Retrato", status: "verified" },
      { artworkName: "Callejón", status: "requested" },
      { artworkName: "Sombra", status: "rejected" },
    ])
    expect(mensaje).toContain("«Amanecer» (Recibido)")
    expect(mensaje).toContain("«Vigía» (En tránsito)")
    expect(mensaje).toContain("«Retrato» (Verificado)")
    expect(mensaje).toContain("«Callejón» (Solicitado)")
    expect(mensaje).toContain("«Sombra» (Rechazado)")
  })
})

describe("dominio de devolución de ítems de préstamo", () => {
  const recibidoEn = "2026-03-02T10:00:00.000Z"

  it("permite devolver ítems recibidos o verificados con fecha de recepción", () => {
    expect(
      puedeDevolverItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_RECIBIDO,
        recibidoEn,
      ),
    ).toBe(true)
    expect(
      puedeDevolverItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_VERIFICADO,
        recibidoEn,
      ),
    ).toBe(true)

    for (const estadoItem of [
      "requested",
      "in_transit",
      "returned",
      "rejected",
    ] as const) {
      expect(
        puedeDevolverItem(
          ESTADO_CONVENIO_FORMALIZADO,
          estadoItem,
          recibidoEn,
        ),
      ).toBe(false)
    }
    for (const estadoConvenio of [
      "requested",
      "approved",
      "rejected",
      "closed",
    ] as const) {
      expect(
        puedeDevolverItem(
          estadoConvenio,
          ESTADO_ITEM_PRESTAMO_VERIFICADO,
          recibidoEn,
        ),
      ).toBe(false)
    }
    expect(
      puedeDevolverItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_RECIBIDO,
        null,
      ),
    ).toBe(false)
    expect(
      puedeDevolverItem(
        ESTADO_CONVENIO_FORMALIZADO,
        ESTADO_ITEM_PRESTAMO_VERIFICADO,
        undefined,
      ),
    ).toBe(false)
  })

  it("valida que la fecha de devolución no sea anterior a la recepción", () => {
    expect(
      esFechaDevolucionValida(
        new Date("2026-03-02T10:00:00.000Z"),
        new Date("2026-03-02T10:00:00.000Z"),
      ),
    ).toBe(true)
    expect(
      esFechaDevolucionValida(
        new Date("2026-06-29T15:30:00.000Z"),
        new Date("2026-03-02T10:00:00.000Z"),
      ),
    ).toBe(true)
    expect(
      esFechaDevolucionValida(
        new Date("2026-03-01T09:59:59.000Z"),
        new Date("2026-03-02T10:00:00.000Z"),
      ),
    ).toBe(false)
    expect(esFechaDevolucionValida(new Date("invalida"), new Date())).toBe(
      false,
    )
  })

  it("explica el estado actual cuando el convenio no admite devoluciones", () => {
    for (const estado of [
      "requested",
      "approved",
      "rejected",
      "closed",
    ] as const) {
      const mensaje =
        formatearMensajeConvenioNoFormalizadoDevolucion(estado)
      expect(mensaje).toContain(`«${ETIQUETAS_ESTADO_CONVENIO[estado]}»`)
      expect(mensaje).toContain(MENSAJE_CONVENIO_NO_FORMALIZADO_DEVOLUCION)
    }
  })

  it("explica el estado actual cuando el ítem no admite devolución", () => {
    for (const estado of [
      "requested",
      "in_transit",
      "returned",
      "rejected",
    ] as const) {
      const mensaje = formatearMensajeItemNoDevoluble(estado)
      expect(mensaje).toContain(`«${ETIQUETAS_ESTADO_ITEM_PRESTAMO[estado]}»`)
      expect(mensaje).toContain(MENSAJE_ITEM_NO_DEVOLUBLE)
    }
  })
})
