import { describe, expect, it } from "vitest"
import {
  MENSAJE_CONVENIO_INVALIDO,
  MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA,
  MENSAJE_FECHA_FIRMA_PRESTAMO_REQUERIDA,
} from "../domain/prestamo"
import {
  erroresValidacionFormalizacionPrestamo,
  esquemaFormalizacionConvenio,
} from "./esquema-formalizacion-convenio"

const valida = {
  loanAgreementId: 7,
  signedAt: "2026-02-20",
}

describe("esquema de formalización de convenio", () => {
  it("acepta una formalización válida", () => {
    expect(esquemaFormalizacionConvenio.safeParse(valida).success).toBe(true)
  })

  it("exige la fecha de firma", () => {
    for (const signedAt of [undefined, null, "", "   "]) {
      const resultado = esquemaFormalizacionConvenio.safeParse({
        ...valida,
        signedAt,
      })
      expect(resultado.success).toBe(false)
      if (!resultado.success) {
        expect(
          erroresValidacionFormalizacionPrestamo(resultado.error).signedAt,
        ).toBe(MENSAJE_FECHA_FIRMA_PRESTAMO_REQUERIDA)
      }
    }
  })

  it("rechaza formatos inválidos y fechas inexistentes", () => {
    for (const signedAt of ["20/02/2026", "2026-02-30", "2026-13-01", "ayer"]) {
      const resultado = esquemaFormalizacionConvenio.safeParse({
        ...valida,
        signedAt,
      })
      expect(resultado.success).toBe(false)
      if (!resultado.success) {
        expect(
          erroresValidacionFormalizacionPrestamo(resultado.error).signedAt,
        ).toBe(MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA)
      }
    }
  })

  it("rechaza identificadores de convenio inválidos", () => {
    for (const loanAgreementId of [0, -1, 1.5, "7", null]) {
      const resultado = esquemaFormalizacionConvenio.safeParse({
        ...valida,
        loanAgreementId,
      })
      expect(resultado.success).toBe(false)
      if (!resultado.success) {
        expect(
          erroresValidacionFormalizacionPrestamo(resultado.error)
            .loanAgreementId,
        ).toBe(MENSAJE_CONVENIO_INVALIDO)
      }
    }
  })
})
