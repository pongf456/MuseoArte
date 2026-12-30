import { describe, expect, it } from "vitest"
import {
  compararGuias,
  etiquetaIdioma,
  evaluarElegibilidadUsuario,
  MENSAJE_APELLIDOS_REQUERIDOS,
  MENSAJE_IDIOMA_INVALIDO,
  MENSAJE_IDIOMAS_REQUERIDOS,
  MENSAJE_NOMBRES_REQUERIDOS,
  MENSAJE_USUARIO_INACTIVO,
  MENSAJE_USUARIO_REQUERIDO,
  MENSAJE_USUARIO_YA_ES_GUIA,
  normalizarDatosGuia,
  normalizarIdiomas,
} from "./guia"

describe("dominio de guías", () => {
  it("normaliza nombres y apellidos y exige ambos", () => {
    expect(
      normalizarDatosGuia({
        userId: 3,
        names: "  Sofía ",
        surnames: " Vargas Mendoza ",
      }),
    ).toEqual({ userId: 3, names: "Sofía", surnames: "Vargas Mendoza" })

    expect(() =>
      normalizarDatosGuia({ userId: 3, names: "  ", surnames: "Vargas" }),
    ).toThrow(MENSAJE_NOMBRES_REQUERIDOS)
    expect(() =>
      normalizarDatosGuia({ userId: 3, names: "Sofía", surnames: "" }),
    ).toThrow(MENSAJE_APELLIDOS_REQUERIDOS)
    expect(() =>
      normalizarDatosGuia({
        userId: 0,
        names: "Sofía",
        surnames: "Vargas",
      }),
    ).toThrow(MENSAJE_USUARIO_REQUERIDO)
  })

  it("acepta solo usuarios activos sin guía", () => {
    expect(
      evaluarElegibilidadUsuario({ activo: true, yaEsGuia: false }),
    ).toEqual({ elegible: true })
    expect(
      evaluarElegibilidadUsuario({ activo: false, yaEsGuia: false }),
    ).toEqual({ elegible: false, mensaje: MENSAJE_USUARIO_INACTIVO })
    expect(
      evaluarElegibilidadUsuario({ activo: true, yaEsGuia: true }),
    ).toEqual({ elegible: false, mensaje: MENSAJE_USUARIO_YA_ES_GUIA })
  })

  it("valida idiomas positivos, elimina duplicados y exige al menos uno", () => {
    expect(normalizarIdiomas([2, 1, 2, 1])).toEqual([2, 1])
    expect(() => normalizarIdiomas([])).toThrow(MENSAJE_IDIOMAS_REQUERIDOS)
    expect(() => normalizarIdiomas([1, 0])).toThrow(MENSAJE_IDIOMA_INVALIDO)
    expect(() => normalizarIdiomas([1.5])).toThrow(MENSAJE_IDIOMA_INVALIDO)
  })

  it("ordena guías por apellidos y nombres y etiqueta idiomas conocidos", () => {
    const guias = [
      { id: 2, names: "Ana", surnames: "Zapata" },
      { id: 1, names: "Luis", surnames: "Álvarez" },
      { id: 3, names: "Beto", surnames: "Álvarez" },
    ]
    expect([...guias].sort(compararGuias).map((g) => g.id)).toEqual([3, 1, 2])

    expect(etiquetaIdioma("es")).toBe("Español")
    expect(etiquetaIdioma("en")).toBe("Inglés")
    expect(etiquetaIdioma("xx")).toBe("XX")
  })
})
