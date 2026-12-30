import { describe, expect, it } from "vitest";
import {
  sembrarCatalogoDemo,
  type ObraDemoInsertable,
  type RepositorioCatalogoSeed,
} from "./seed-catalogo";
import {
  claveObra,
  generarCatalogoDemo,
  type DemoExposicion,
  type DemoMuseoExterno,
  type DemoUbicacion,
} from "./seed-demo-data";

const HOY = "2026-06-15";

class RepositorioCatalogoEnMemoria implements RepositorioCatalogoSeed {
  readonly ubicaciones = new Map<string, number>();
  readonly museosExternos = new Map<string, number>();
  readonly obras = new Map<string, number>();
  readonly exposiciones = new Map<string, number>();
  readonly asociaciones = new Set<string>();
  readonly obrasInsertadas: ObraDemoInsertable[] = [];
  private siguienteId = { ubicaciones: 1, museos: 1, obras: 1, exposiciones: 1 };

  async listarUbicaciones() {
    return new Map(this.ubicaciones);
  }

  async insertarUbicaciones(ubicaciones: DemoUbicacion[]) {
    for (const ubicacion of ubicaciones) {
      if (!this.ubicaciones.has(ubicacion.name)) {
        this.ubicaciones.set(ubicacion.name, this.siguienteId.ubicaciones++);
      }
    }
  }

  async listarMuseosExternos() {
    return new Map(this.museosExternos);
  }

  async insertarMuseosExternos(museos: DemoMuseoExterno[]) {
    for (const museo of museos) {
      if (!this.museosExternos.has(museo.name)) {
        this.museosExternos.set(museo.name, this.siguienteId.museos++);
      }
    }
  }

  async listarObras() {
    return new Map(this.obras);
  }

  async insertarObras(obras: ObraDemoInsertable[]) {
    for (const obra of obras) {
      const clave = claveObra(obra);
      if (!this.obras.has(clave)) {
        this.obras.set(clave, this.siguienteId.obras++);
        this.obrasInsertadas.push(obra);
      }
    }
  }

  async listarExposiciones() {
    return new Map(this.exposiciones);
  }

  async insertarExposiciones(exposiciones: DemoExposicion[]) {
    for (const exposicion of exposiciones) {
      if (!this.exposiciones.has(exposicion.title)) {
        this.exposiciones.set(
          exposicion.title,
          this.siguienteId.exposiciones++,
        );
      }
    }
  }

  async insertarAsociaciones(
    asociaciones: { exhibitionId: number; artworkId: number }[],
  ) {
    for (const asociacion of asociaciones) {
      this.asociaciones.add(
        `${asociacion.exhibitionId}:${asociacion.artworkId}`,
      );
    }
  }
}

describe("sembrarCatalogoDemo", () => {
  it("inserta el catálogo una sola vez y es idempotente al repetir", async () => {
    const demo = generarCatalogoDemo({ hoy: HOY });
    const repositorio = new RepositorioCatalogoEnMemoria();

    const primera = await sembrarCatalogoDemo(repositorio, demo);
    expect(primera).toEqual({
      ubicaciones: 8,
      museosExternos: 3,
      obras: 30,
      exposiciones: 6,
    });
    expect(repositorio.ubicaciones.size).toBe(8);
    expect(repositorio.museosExternos.size).toBe(3);
    expect(repositorio.obras.size).toBe(30);
    expect(repositorio.exposiciones.size).toBe(6);
    expect(repositorio.asociaciones.size).toBe(demo.asociaciones.length);

    const segunda = await sembrarCatalogoDemo(repositorio, demo);
    expect(segunda).toEqual({
      ubicaciones: 0,
      museosExternos: 0,
      obras: 0,
      exposiciones: 0,
    });
    expect(repositorio.ubicaciones.size).toBe(8);
    expect(repositorio.museosExternos.size).toBe(3);
    expect(repositorio.obras.size).toBe(30);
    expect(repositorio.exposiciones.size).toBe(6);
    expect(repositorio.asociaciones.size).toBe(demo.asociaciones.length);
  });

  it("resuelve las referencias y conserva registros ajenos al demo", async () => {
    const repositorio = new RepositorioCatalogoEnMemoria();
    repositorio.ubicaciones.set("Sala Previa", 999);
    repositorio.museosExternos.set("Museo Ajeno", 888);

    const demo = generarCatalogoDemo({ hoy: HOY });
    await sembrarCatalogoDemo(repositorio, demo);

    expect(repositorio.ubicaciones.get("Sala Previa")).toBe(999);
    expect(repositorio.museosExternos.get("Museo Ajeno")).toBe(888);
    expect(repositorio.ubicaciones.size).toBe(9);
    expect(repositorio.museosExternos.size).toBe(4);

    const idsUbicaciones = new Set(repositorio.ubicaciones.values());
    const idsMuseos = new Set(repositorio.museosExternos.values());
    for (const obra of repositorio.obrasInsertadas) {
      expect(idsUbicaciones.has(obra.locationId)).toBe(true);
      if (obra.isOwned) {
        expect(obra.ownerMuseumId).toBeNull();
      } else {
        expect(obra.ownerMuseumId).not.toBeNull();
        expect(idsMuseos.has(obra.ownerMuseumId!)).toBe(true);
      }
    }
  });

  it("falla si una obra referencia una ubicación inexistente", async () => {
    const demo = generarCatalogoDemo({ hoy: HOY });
    const ubicacionInexistente = demo.obras[0].locationName;
    const demoInvalido = {
      ...demo,
      ubicaciones: demo.ubicaciones.filter(
        (ubicacion) => ubicacion.name !== ubicacionInexistente,
      ),
    };
    const repositorio = new RepositorioCatalogoEnMemoria();

    await expect(
      sembrarCatalogoDemo(repositorio, demoInvalido),
    ).rejects.toThrow(/Ubicación inexistente/);
    expect(repositorio.obras.size).toBe(0);
  });

  it("falla si una asociación referencia una obra inexistente", async () => {
    const demo = generarCatalogoDemo({ hoy: HOY });
    const demoInvalido = {
      ...demo,
      asociaciones: [
        {
          exhibitionTitle: demo.exposiciones[0].title,
          artworkKey: "Obra inexistente::Autor inexistente",
        },
      ],
    };
    const repositorio = new RepositorioCatalogoEnMemoria();

    await expect(
      sembrarCatalogoDemo(repositorio, demoInvalido),
    ).rejects.toThrow(/Obra inexistente en el seed demo/);
    expect(repositorio.asociaciones.size).toBe(0);
  });
});
