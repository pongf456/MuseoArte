import { describe, expect, it, vi } from "vitest";
import type { ExposicionCatalogo, ExposicionDetalle } from "@/modules/catalogo";
import {
  ConsultaExposicionesCatalogo,
  aExposicionVenta,
} from "./consulta-exposiciones-catalogo";

const catalogoTemporal: ExposicionDetalle = {
  id: 5,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
  obras: [
    {
      id: 1,
      name: "Obra",
      author: "Autor",
      type: "painting",
      creationYear: 2000,
      artisticMovement: "Contemporáneo",
    },
  ],
};

const catalogoPermanente: ExposicionCatalogo = {
  id: 6,
  title: "Colección permanente",
  type: "permanent",
  startDate: null,
  endDate: null,
  ticketPrice: 0,
};

describe("adaptador de catálogo para ventas", () => {
  it("traduce el DTO público de catalogo al DTO propio de ventas", () => {
    expect(aExposicionVenta(catalogoTemporal)).toEqual({
      id: 5,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    });
  });

  it("lista exposiciones usando el puerto publicado de catalogo", async () => {
    const fuente = {
      listar: vi.fn(async () => [catalogoPermanente]),
      obtenerDetalle: vi.fn(async () => null),
    };
    const adaptador = new ConsultaExposicionesCatalogo(fuente);

    const resultado = await adaptador.listarParaVenta();

    expect(fuente.listar).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([
      {
        id: 6,
        title: "Colección permanente",
        type: "permanent",
        startDate: null,
        endDate: null,
        ticketPrice: 0,
      },
    ]);
  });

  it("obtiene una exposición para compra y devuelve null si no existe", async () => {
    const fuente = {
      listar: vi.fn(async () => []),
      obtenerDetalle: vi.fn(async (id: number) =>
        id === 5 ? catalogoTemporal : null,
      ),
    };
    const adaptador = new ConsultaExposicionesCatalogo(fuente);

    const encontrada = await adaptador.obtenerParaCompra(5);
    const inexistente = await adaptador.obtenerParaCompra(999);

    expect(fuente.obtenerDetalle).toHaveBeenCalledWith(5);
    expect(encontrada?.title).toBe("Luz y materia");
    expect(encontrada).not.toHaveProperty("obras");
    expect(inexistente).toBeNull();
  });
});
