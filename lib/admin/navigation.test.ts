import { describe, expect, it } from "vitest"
import {
  getNavItems,
  isActiveHref,
  isAdminRole,
} from "./navigation"

describe("navegación del backoffice", () => {
  it("filtra las secciones exactas del rol Operador", () => {
    expect(getNavItems("operator").map((item) => item.label)).toEqual([
      "Panel",
      "Taquilla",
      "Validar boleto",
      "Reservas",
      "Guías",
      "Horarios",
      "Visitas guiadas",
    ])
  })

  it("filtra las secciones exactas del rol Curador", () => {
    expect(getNavItems("curator").map((item) => item.label)).toEqual([
      "Panel",
      "Museos externos",
      "Ubicaciones",
      "Exposiciones",
      "Convenios",
      "Obras",
    ])
  })

  it("filtra las secciones exactas del rol Encargado de inventario", () => {
    const items = getNavItems("inventory_manager")
    expect(items.map((item) => item.label)).toEqual([
      "Panel",
      "Obras",
      "Reubicar obras",
      "Ubicaciones (consulta)",
    ])
    expect(items.find((item) => item.label === "Reubicar obras")?.href).toBe(
      "/admin/obras/reubicar"
    )
    expect(items.find((item) => item.label === "Ubicaciones (consulta)")?.href).toBe(
      "/admin/ubicaciones"
    )
  })

  it("filtra las secciones exactas del rol Guía", () => {
    expect(getNavItems("guide").map((item) => item.label)).toEqual([
      "Panel",
      "Mis visitas",
      "Mis idiomas",
      "Mi horario",
    ])
  })

  it("sin rol solo deja el Panel", () => {
    expect(getNavItems(null).map((item) => item.label)).toEqual(["Panel"])
    expect(getNavItems([]).map((item) => item.label)).toEqual(["Panel"])
  })

  it("combina secciones de varios roles sin rutas duplicadas", () => {
    const items = getNavItems(["operator", "guide"])
    expect(items.map((item) => item.label)).toContain("Taquilla")
    expect(items.map((item) => item.label)).toContain("Mis visitas")

    const conUbicaciones = getNavItems(["curator", "inventory_manager"])
    const rutas = conUbicaciones.filter(
      (item) => item.href === "/admin/ubicaciones"
    )
    expect(rutas).toHaveLength(1)
  })

  it("valida roles conocidos", () => {
    expect(isAdminRole("operator")).toBe(true)
    expect(isAdminRole("guide")).toBe(true)
    expect(isAdminRole("desconocido")).toBe(false)
    expect(isAdminRole(null)).toBe(false)
  })

  it("detecta la ruta activa", () => {
    expect(isActiveHref("/admin", "/admin")).toBe(true)
    expect(isActiveHref("/admin/taquilla", "/admin")).toBe(false)
    expect(isActiveHref("/admin/taquilla/venta", "/admin/taquilla")).toBe(true)
    expect(isActiveHref("/admin/taquilla", "/admin/taquilla")).toBe(true)
    expect(isActiveHref("/admin/taquillax", "/admin/taquilla")).toBe(false)
  })
})
