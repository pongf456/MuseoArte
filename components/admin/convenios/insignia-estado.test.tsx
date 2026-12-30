import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import {
  ESTADOS_CONVENIO,
  ESTADOS_ITEM_PRESTAMO,
  ETIQUETAS_ESTADO_CONVENIO,
  ETIQUETAS_ESTADO_ITEM_PRESTAMO,
} from "@/modules/convenios"
import {
  InsigniaEstadoConvenio,
  InsigniaEstadoItemPrestamo,
} from "./insignia-estado"

describe("insignias de estado de préstamo", () => {
  it("muestra los estados de convenio con su texto en español", () => {
    const { container } = render(
      <div>
        {ESTADOS_CONVENIO.map((estado) => (
          <InsigniaEstadoConvenio key={estado} estado={estado} />
        ))}
      </div>,
    )

    for (const estado of ESTADOS_CONVENIO) {
      expect(
        screen.getByText(ETIQUETAS_ESTADO_CONVENIO[estado]),
      ).toBeTruthy()
    }
    expect(container.querySelectorAll("[data-slot=badge]")).toHaveLength(
      ESTADOS_CONVENIO.length,
    )
  })

  it("muestra los estados de ítem con su texto en español", () => {
    render(
      <div>
        {ESTADOS_ITEM_PRESTAMO.map((estado) => (
          <InsigniaEstadoItemPrestamo key={estado} estado={estado} />
        ))}
      </div>,
    )

    for (const estado of ESTADOS_ITEM_PRESTAMO) {
      expect(
        screen.getByText(ETIQUETAS_ESTADO_ITEM_PRESTAMO[estado]),
      ).toBeTruthy()
    }
  })
})
