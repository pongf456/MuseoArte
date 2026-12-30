import {
  claveObra,
  type DemoCatalogo,
  type DemoExposicion,
  type DemoMuseoExterno,
  type DemoObra,
  type DemoUbicacion,
} from "./seed-demo-data";

export type ObraDemoInsertable = Omit<
  DemoObra,
  "locationName" | "ownerMuseumName"
> & {
  locationId: number;
  ownerMuseumId: number | null;
};

export type AsociacionDemoInsertable = {
  exhibitionId: number;
  artworkId: number;
};

export type ResumenSeedDemo = {
  ubicaciones: number;
  museosExternos: number;
  obras: number;
  exposiciones: number;
};

export interface RepositorioCatalogoSeed {
  listarUbicaciones(): Promise<Map<string, number>>;
  insertarUbicaciones(ubicaciones: DemoUbicacion[]): Promise<void>;
  listarMuseosExternos(): Promise<Map<string, number>>;
  insertarMuseosExternos(museos: DemoMuseoExterno[]): Promise<void>;
  listarObras(): Promise<Map<string, number>>;
  insertarObras(obras: ObraDemoInsertable[]): Promise<void>;
  listarExposiciones(): Promise<Map<string, number>>;
  insertarExposiciones(exposiciones: DemoExposicion[]): Promise<void>;
  insertarAsociaciones(asociaciones: AsociacionDemoInsertable[]): Promise<void>;
}

function resolverId(
  mapa: Map<string, number>,
  clave: string,
  entidad: string,
): number {
  const id = mapa.get(clave);
  if (id === undefined) {
    throw new Error(`${entidad} inexistente en el seed demo: ${clave}`);
  }
  return id;
}

/**
 * Inserta solo los registros demo ausentes según claves naturales
 * (nombre de ubicación/museo, nombre+autor de obra, título de exposición).
 * No actualiza ni elimina registros existentes.
 */
export async function sembrarCatalogoDemo(
  repositorio: RepositorioCatalogoSeed,
  demo: DemoCatalogo,
): Promise<ResumenSeedDemo> {
  let mapaUbicaciones = await repositorio.listarUbicaciones();
  const ubicacionesFaltantes = demo.ubicaciones.filter(
    (ubicacion) => !mapaUbicaciones.has(ubicacion.name),
  );
  if (ubicacionesFaltantes.length > 0) {
    await repositorio.insertarUbicaciones(ubicacionesFaltantes);
    mapaUbicaciones = await repositorio.listarUbicaciones();
  }

  let mapaMuseos = await repositorio.listarMuseosExternos();
  const museosFaltantes = demo.museosExternos.filter(
    (museo) => !mapaMuseos.has(museo.name),
  );
  if (museosFaltantes.length > 0) {
    await repositorio.insertarMuseosExternos(museosFaltantes);
    mapaMuseos = await repositorio.listarMuseosExternos();
  }

  let mapaObras = await repositorio.listarObras();
  const obrasFaltantes = demo.obras.filter(
    (obra) => !mapaObras.has(claveObra(obra)),
  );
  if (obrasFaltantes.length > 0) {
    const obrasInsertables: ObraDemoInsertable[] = obrasFaltantes.map(
      (obra) => {
        const locationId = resolverId(
          mapaUbicaciones,
          obra.locationName,
          "Ubicación",
        );
        let ownerMuseumId: number | null = null;
        if (!obra.isOwned) {
          if (obra.ownerMuseumName === null) {
            throw new Error(
              `Obra prestada sin museo propietario en el seed demo: ${claveObra(obra)}`,
            );
          }
          ownerMuseumId = resolverId(
            mapaMuseos,
            obra.ownerMuseumName,
            "Museo externo",
          );
        }
        return {
          locationId,
          ownerMuseumId,
          name: obra.name,
          type: obra.type,
          author: obra.author,
          conservationStatus: obra.conservationStatus,
          creationYear: obra.creationYear,
          displayDate: obra.displayDate,
          isOwned: obra.isOwned,
          insuredValue: obra.insuredValue,
          artisticMovement: obra.artisticMovement,
        };
      },
    );
    await repositorio.insertarObras(obrasInsertables);
    mapaObras = await repositorio.listarObras();
  }

  let mapaExposiciones = await repositorio.listarExposiciones();
  const exposicionesFaltantes = demo.exposiciones.filter(
    (exposicion) => !mapaExposiciones.has(exposicion.title),
  );
  if (exposicionesFaltantes.length > 0) {
    await repositorio.insertarExposiciones(exposicionesFaltantes);
    mapaExposiciones = await repositorio.listarExposiciones();
  }

  const asociacionesUnicas = new Map<string, AsociacionDemoInsertable>();
  for (const asociacion of demo.asociaciones) {
    const exhibitionId = resolverId(
      mapaExposiciones,
      asociacion.exhibitionTitle,
      "Exposición",
    );
    const artworkId = resolverId(
      mapaObras,
      asociacion.artworkKey,
      "Obra",
    );
    asociacionesUnicas.set(`${exhibitionId}:${artworkId}`, {
      exhibitionId,
      artworkId,
    });
  }
  if (asociacionesUnicas.size > 0) {
    await repositorio.insertarAsociaciones([...asociacionesUnicas.values()]);
  }

  return {
    ubicaciones: ubicacionesFaltantes.length,
    museosExternos: museosFaltantes.length,
    obras: obrasFaltantes.length,
    exposiciones: exposicionesFaltantes.length,
  };
}
