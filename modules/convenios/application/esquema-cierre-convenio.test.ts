import { describe, expect, it } from "vitest"
import { MENSAJE_CONVENIO_INVALIDO } from "../domain/prestamo"
import {
  erroresValidacionCierrePrestamo,
  esquemaCierreConvenio,
} from "./esquema-cierre-convenio"

describe("esquema de cierre de convenio", () => {
  it("acepta un identificador válido", () => {
    expect(esquemaCierreConvenio.safeParse({ loanAgreementId: 7 }).success).toBe(
      true,
    )
  })

  it("rechaza identificadores inválidos", () => {
    for (const loanAgreementId of [0, -1, 1.5, "7", null, undefined]) {
      const resultado = esquemaCierreConvenio.safeParse({ loanAgreementId })
      expect(resultado.success).toBe(false)
      if (!resultado.success) {
        expect(
          erroresValidacionCierrePrestamo(resultado.error).loanAgreementId,
        ).toBe(MENSAJE_CONVENIO_INVALIDO)
      }
    }
  })
})
