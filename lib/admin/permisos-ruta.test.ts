import { describe, expect, it } from "vitest"
import {
  puedeAccederRuta,
  rolesRequeridosParaRuta,
} from "./permisos-ruta"

describe("permisos de rutas administrativas", () => {
  it("mapea cada ruta con los roles permitidos", () => {
    expect(rolesRequeridosParaRuta("/admin/taquilla")).toEqual(["operator"])
    expect(rolesRequeridosParaRuta("/admin/validar")).toEqual(["operator"])
    expect(rolesRequeridosParaRuta("/admin/reservas")).toEqual(["operator"])
    expect(rolesRequeridosParaRuta("/admin/guias")).toEqual(["operator"])
    expect(rolesRequeridosParaRuta("/admin/horarios")).toEqual(["operator"])
    expect(rolesRequeridosParaRuta("/admin/visitas-guiadas")).toEqual([
      "operator",
    ])
    expect(rolesRequeridosParaRuta("/admin/museos-externos")).toEqual([
      "curator",
    ])
    expect(rolesRequeridosParaRuta("/admin/exposiciones")).toEqual(["curator"])
    expect(rolesRequeridosParaRuta("/admin/convenios")).toEqual(["curator"])
    expect(rolesRequeridosParaRuta("/admin/ubicaciones")).toEqual([
      "curator",
      "inventory_manager",
    ])
    expect(rolesRequeridosParaRuta("/admin/obras/reubicar")).toEqual([
      "inventory_manager",
    ])
    expect(rolesRequeridosParaRuta("/admin/obras")).toEqual([
      "curator",
      "inventory_manager",
    ])
    expect(rolesRequeridosParaRuta("/admin/mis-visitas")).toEqual(["guide"])
    expect(rolesRequeridosParaRuta("/admin/mis-idiomas")).toEqual(["guide"])
    expect(rolesRequeridosParaRuta("/admin/mi-horario")).toEqual(["guide"])
  })

  it("permite el panel y las rutas sin restricción a cualquier sesión", () => {
    expect(rolesRequeridosParaRuta("/admin")).toBeNull()
    expect(rolesRequeridosParaRuta("/admin/acceso-denegado")).toBeNull()
    expect(puedeAccederRuta([], "/admin")).toBe(true)
  })

  it("ignora la barra final y las subrutas", () => {
    expect(puedeAccederRuta(["operator"], "/admin/taquilla/")).toBe(true)
    expect(puedeAccederRuta(["operator"], "/admin/taquilla/venta")).toBe(true)
    expect(puedeAccederRuta(["curator"], "/admin/taquilla/venta")).toBe(false)
  })

  it("permite la unión de roles", () => {
    expect(puedeAccederRuta(["curator", "guide"], "/admin/ubicaciones")).toBe(
      true,
    )
    expect(
      puedeAccederRuta(["inventory_manager"], "/admin/ubicaciones"),
    ).toBe(true)
    expect(puedeAccederRuta(["operator", "guide"], "/admin/mi-horario")).toBe(
      true,
    )
  })

  it("deniega roles no permitidos o inválidos", () => {
    expect(puedeAccederRuta(["operator"], "/admin/convenios")).toBe(false)
    expect(puedeAccederRuta([], "/admin/convenios")).toBe(false)
    expect(puedeAccederRuta(["desconocido"], "/admin/taquilla")).toBe(false)
  })

  it("protege también el detalle dinámico de convenios para Curador", () => {
    expect(rolesRequeridosParaRuta("/admin/convenios/7")).toEqual(["curator"])
    expect(puedeAccederRuta(["curator"], "/admin/convenios/7")).toBe(true)
    expect(puedeAccederRuta(["operator"], "/admin/convenios/7")).toBe(false)
    expect(
      puedeAccederRuta(["inventory_manager"], "/admin/convenios/7"),
    ).toBe(false)
  })

  it("permite consultar obras a curador y encargado y rechaza a operador y guía", () => {
    expect(puedeAccederRuta(["curator"], "/admin/obras")).toBe(true)
    expect(puedeAccederRuta(["curator"], "/admin/obras/12")).toBe(true)
    expect(puedeAccederRuta(["inventory_manager"], "/admin/obras")).toBe(true)
    expect(puedeAccederRuta(["inventory_manager"], "/admin/obras/12")).toBe(
      true,
    )
    expect(puedeAccederRuta(["operator"], "/admin/obras")).toBe(false)
    expect(puedeAccederRuta(["guide"], "/admin/obras/12")).toBe(false)
  })

  it("restringe la reubicación de obras solo al encargado de inventario", () => {
    expect(rolesRequeridosParaRuta("/admin/obras/reubicar")).toEqual([
      "inventory_manager",
    ])
    expect(
      puedeAccederRuta(["inventory_manager"], "/admin/obras/reubicar"),
    ).toBe(true)
    expect(puedeAccederRuta(["curator"], "/admin/obras/reubicar")).toBe(false)
    expect(puedeAccederRuta(["operator"], "/admin/obras/reubicar")).toBe(false)
    expect(puedeAccederRuta(["guide"], "/admin/obras/reubicar")).toBe(false)
    expect(puedeAccederRuta(["inventory_manager"], "/admin/obras/12")).toBe(
      true,
    )
  })
})
