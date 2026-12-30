export const TIPOS_UBICACION = ["room", "vault"] as const;
export const TIPOS_OBRA_DEMO = ["painting", "sculpture", "photography"] as const;
export const TIPOS_EXPOSICION_DEMO = ["permanent", "temporary"] as const;

export type TipoUbicacionDemo = (typeof TIPOS_UBICACION)[number];
export type TipoObraDemo = (typeof TIPOS_OBRA_DEMO)[number];
export type TipoExposicionDemo = (typeof TIPOS_EXPOSICION_DEMO)[number];

export type DemoUbicacion = {
  name: string;
  type: TipoUbicacionDemo;
};

export type DemoMuseoExterno = {
  name: string;
};

export type DemoObra = {
  name: string;
  author: string;
  type: TipoObraDemo;
  conservationStatus: string;
  creationYear: number;
  displayDate: string | null;
  isOwned: boolean;
  ownerMuseumName: string | null;
  insuredValue: number;
  artisticMovement: string;
  locationName: string;
};

export type DemoExposicion = {
  title: string;
  type: TipoExposicionDemo;
  startDate: string | null;
  endDate: string | null;
  ticketPrice: number;
};

export type DemoAsociacion = {
  exhibitionTitle: string;
  artworkKey: string;
};

export type DemoCatalogo = {
  ubicaciones: DemoUbicacion[];
  museosExternos: DemoMuseoExterno[];
  obras: DemoObra[];
  exposiciones: DemoExposicion[];
  asociaciones: DemoAsociacion[];
};

export type OpcionesGeneradorDemo = {
  hoy?: string;
  semilla?: number;
};

export const SEMILLA_DEMO_POR_DEFECTO = 20261229;

export function claveObra(obra: Pick<DemoObra, "name" | "author">): string {
  return `${obra.name}::${obra.author}`;
}

/** Fecha calendario local en formato YYYY-MM-DD. */
export function fechaLocalISO(fecha: Date = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

export function sumarDias(fechaISO: string, dias: number): string {
  const { anio, mes, dia } = partesFechaISO(fechaISO);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + dias));
  return fecha.toISOString().slice(0, 10);
}

function partesFechaISO(fecha: string): {
  anio: number;
  mes: number;
  dia: number;
} {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!coincidencia) {
    throw new Error(`Fecha ISO inválida (se espera YYYY-MM-DD): "${fecha}"`);
  }
  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    fechaUtc.getUTCFullYear() !== anio ||
    fechaUtc.getUTCMonth() !== mes - 1 ||
    fechaUtc.getUTCDate() !== dia
  ) {
    throw new Error(`Fecha ISO inválida (se espera YYYY-MM-DD): "${fecha}"`);
  }
  return { anio, mes, dia };
}

function crearRng(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function elegir<T>(rng: () => number, opciones: readonly T[]): T {
  return opciones[Math.floor(rng() * opciones.length)];
}

function mezclar<T>(rng: () => number, elementos: readonly T[]): T[] {
  const copia = [...elementos];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const UBICACIONES_DEMO: readonly DemoUbicacion[] = [
  { name: "Sala Principal", type: "room" },
  { name: "Sala de Maestros Europeos", type: "room" },
  { name: "Sala Contemporánea", type: "room" },
  { name: "Sala de Fotografía", type: "room" },
  { name: "Sala de Escultura", type: "room" },
  { name: "Bóveda Norte", type: "vault" },
  { name: "Bóveda de Esculturas", type: "vault" },
  { name: "Bóveda de Reserva", type: "vault" },
];

const MUSEOS_EXTERNOS_DEMO: readonly string[] = [
  "Museo Nacional de Bellas Artes",
  "Museo de Arte Moderno de Bogotá",
  "Pinacoteca del Caribe",
];

const UBICACIONES_POR_TIPO: Record<TipoObraDemo, readonly string[]> = {
  painting: [
    "Sala Principal",
    "Sala de Maestros Europeos",
    "Bóveda Norte",
    "Bóveda de Reserva",
  ],
  sculpture: [
    "Sala de Escultura",
    "Sala Contemporánea",
    "Bóveda de Esculturas",
    "Bóveda de Reserva",
  ],
  photography: [
    "Sala de Fotografía",
    "Sala Contemporánea",
    "Bóveda Norte",
    "Bóveda de Reserva",
  ],
};

const ESTADOS_CONSERVACION = [
  "Excelente",
  "Bueno",
  "Regular",
  "Estable",
  "Requiere restauración",
] as const;

const VALOR_BASE_POR_TIPO: Record<TipoObraDemo, number> = {
  painting: 250_000,
  sculpture: 320_000,
  photography: 60_000,
};

type ObraDemoBase = {
  nombre: string;
  autor: string;
  tipo: TipoObraDemo;
  movimiento: string;
  anio: number;
};

// 30 obras únicas por título (y por tanto por par nombre+autor).
const OBRAS_DEMO_BASE: readonly ObraDemoBase[] = [
  {
    nombre: "Amanecer sobre la ciénaga",
    autor: "Camila Rendón",
    tipo: "painting",
    movimiento: "Impresionismo",
    anio: 1897,
  },
  {
    nombre: "El mercado de los suspiros",
    autor: "Camila Rendón",
    tipo: "painting",
    movimiento: "Impresionismo",
    anio: 1902,
  },
  {
    nombre: "Retrato de una tarde lluviosa",
    autor: "Camila Rendón",
    tipo: "painting",
    movimiento: "Impresionismo",
    anio: 1910,
  },
  {
    nombre: "Vigía de piedra",
    autor: "Tomás Iriarte",
    tipo: "sculpture",
    movimiento: "Arte contemporáneo",
    anio: 1984,
  },
  {
    nombre: "Cuerpo en equilibrio",
    autor: "Tomás Iriarte",
    tipo: "sculpture",
    movimiento: "Arte contemporáneo",
    anio: 1991,
  },
  {
    nombre: "Monolito interior",
    autor: "Tomás Iriarte",
    tipo: "sculpture",
    movimiento: "Arte contemporáneo",
    anio: 2005,
  },
  {
    nombre: "Callejón sin sombra",
    autor: "Lucía Ferrer",
    tipo: "photography",
    movimiento: "Realismo",
    anio: 1968,
  },
  {
    nombre: "La espera en el andén",
    autor: "Lucía Ferrer",
    tipo: "photography",
    movimiento: "Realismo",
    anio: 1974,
  },
  {
    nombre: "Niños del puerto",
    autor: "Lucía Ferrer",
    tipo: "photography",
    movimiento: "Realismo",
    anio: 1980,
  },
  {
    nombre: "Naturaleza muerta con granadas",
    autor: "Andrés Salcedo",
    tipo: "painting",
    movimiento: "Barroco",
    anio: 1654,
  },
  {
    nombre: "La procesión de las velas",
    autor: "Andrés Salcedo",
    tipo: "painting",
    movimiento: "Barroco",
    anio: 1661,
  },
  {
    nombre: "Estudio de un santo",
    autor: "Andrés Salcedo",
    tipo: "painting",
    movimiento: "Barroco",
    anio: 1670,
  },
  {
    nombre: "Figura sedente",
    autor: "Marta Cárdenas",
    tipo: "sculpture",
    movimiento: "Neoclasicismo",
    anio: 1801,
  },
  {
    nombre: "El juramento del jardín",
    autor: "Marta Cárdenas",
    tipo: "sculpture",
    movimiento: "Neoclasicismo",
    anio: 1812,
  },
  {
    nombre: "Relieve de las estaciones",
    autor: "Marta Cárdenas",
    tipo: "sculpture",
    movimiento: "Neoclasicismo",
    anio: 1820,
  },
  {
    nombre: "Duna al atardecer",
    autor: "Sofía Beltrán",
    tipo: "photography",
    movimiento: "Arte abstracto",
    anio: 2001,
  },
  {
    nombre: "Geometría del agua",
    autor: "Sofía Beltrán",
    tipo: "photography",
    movimiento: "Arte abstracto",
    anio: 2008,
  },
  {
    nombre: "Reflejo fragmentado",
    autor: "Sofía Beltrán",
    tipo: "photography",
    movimiento: "Arte abstracto",
    anio: 2015,
  },
  {
    nombre: "El sueño del cartógrafo",
    autor: "Julián Ospina",
    tipo: "painting",
    movimiento: "Surrealismo",
    anio: 1936,
  },
  {
    nombre: "Reloj de arena sin tiempo",
    autor: "Julián Ospina",
    tipo: "painting",
    movimiento: "Surrealismo",
    anio: 1942,
  },
  {
    nombre: "Bosque de espejos",
    autor: "Julián Ospina",
    tipo: "painting",
    movimiento: "Surrealismo",
    anio: 1949,
  },
  {
    nombre: "Fragmentos de ciudad",
    autor: "Nicolás Duarte",
    tipo: "painting",
    movimiento: "Cubismo",
    anio: 1924,
  },
  {
    nombre: "Mujer con mandolina",
    autor: "Nicolás Duarte",
    tipo: "painting",
    movimiento: "Cubismo",
    anio: 1927,
  },
  {
    nombre: "Puerto fracturado",
    autor: "Nicolás Duarte",
    tipo: "painting",
    movimiento: "Cubismo",
    anio: 1931,
  },
  {
    nombre: "Torso ascendente",
    autor: "Valeria Montes",
    tipo: "sculpture",
    movimiento: "Expresionismo",
    anio: 1955,
  },
  {
    nombre: "Grito de bronce",
    autor: "Valeria Montes",
    tipo: "sculpture",
    movimiento: "Expresionismo",
    anio: 1960,
  },
  {
    nombre: "Semilla de hierro",
    autor: "Valeria Montes",
    tipo: "sculpture",
    movimiento: "Expresionismo",
    anio: 1966,
  },
  {
    nombre: "El faro silencioso",
    autor: "Emilio Navarro",
    tipo: "photography",
    movimiento: "Pictorialismo",
    anio: 1889,
  },
  {
    nombre: "Ruinas junto al río",
    autor: "Emilio Navarro",
    tipo: "photography",
    movimiento: "Pictorialismo",
    anio: 1893,
  },
  {
    nombre: "Camino de niebla",
    autor: "Emilio Navarro",
    tipo: "photography",
    movimiento: "Pictorialismo",
    anio: 1901,
  },
];

type DefinicionExposicion = {
  titulo: string;
  tipo: TipoExposicionDemo;
  precio: number;
  cantidadObras: number;
  fechas: { inicio: number; fin: number } | null;
};

const DEFINICIONES_EXPOSICIONES: readonly DefinicionExposicion[] = [
  {
    titulo: "Memoria y forma: recorrido permanente",
    tipo: "permanent",
    precio: 18000,
    cantidadObras: 8,
    fechas: null,
  },
  {
    titulo: "Diálogos con la colección",
    tipo: "permanent",
    precio: 0,
    cantidadObras: 0,
    fechas: null,
  },
  {
    titulo: "Luz de temporada: impresionismo vivo",
    tipo: "temporary",
    precio: 28000,
    cantidadObras: 8,
    fechas: { inicio: -30, fin: 60 },
  },
  {
    titulo: "Materia y silencio: escultura contemporánea",
    tipo: "temporary",
    precio: 32000,
    cantidadObras: 6,
    fechas: { inicio: -45, fin: 30 },
  },
  {
    titulo: "Fotografía en tránsito",
    tipo: "temporary",
    precio: 25000,
    cantidadObras: 7,
    fechas: { inicio: 15, fin: 90 },
  },
  {
    titulo: "Modernidad en diálogo",
    tipo: "temporary",
    precio: 22000,
    cantidadObras: 9,
    fechas: { inicio: -120, fin: -30 },
  },
];

function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function seleccionarObrasParaExposicion(
  rng: () => number,
  obras: readonly DemoObra[],
  cantidad: number,
): DemoObra[] {
  if (cantidad <= 0) return [];

  const propias = mezclar(
    rng,
    obras.filter((obra) => obra.isOwned),
  );
  const prestadas = mezclar(
    rng,
    obras.filter((obra) => !obra.isOwned),
  );

  const maximoPrestadas = Math.max(
    1,
    Math.min(prestadas.length, cantidad - 1),
  );
  const numeroPrestadas = Math.max(
    1,
    Math.min(maximoPrestadas, 1 + Math.floor(rng() * 2)),
  );
  const numeroPropias = Math.min(
    propias.length,
    Math.max(1, cantidad - numeroPrestadas),
  );

  const seleccion = [
    ...propias.slice(0, numeroPropias),
    ...prestadas.slice(0, numeroPrestadas),
  ];

  if (seleccion.length < cantidad) {
    const usadas = new Set(seleccion.map(claveObra));
    for (const obra of [...propias, ...prestadas]) {
      if (seleccion.length >= cantidad) break;
      const clave = claveObra(obra);
      if (!usadas.has(clave)) {
        seleccion.push(obra);
        usadas.add(clave);
      }
    }
  }

  return seleccion.slice(0, cantidad);
}

export function generarCatalogoDemo(
  opciones: OpcionesGeneradorDemo = {},
): DemoCatalogo {
  const hoy = opciones.hoy ?? fechaLocalISO();
  partesFechaISO(hoy);
  const rng = crearRng(opciones.semilla ?? SEMILLA_DEMO_POR_DEFECTO);

  const ubicaciones = UBICACIONES_DEMO.map((ubicacion) => ({
    name: ubicacion.name,
    type: ubicacion.type,
  }));
  const museosExternos = MUSEOS_EXTERNOS_DEMO.map((name) => ({ name }));

  const obras: DemoObra[] = OBRAS_DEMO_BASE.map((base, indice) => {
    const isOwned = (indice + 1) % 5 !== 0;
    const museo =
      museosExternos[Math.floor(indice / 5) % museosExternos.length];
    const locationName = elegir(rng, UBICACIONES_POR_TIPO[base.tipo]);
    const insuredValue = redondear2(
      VALOR_BASE_POR_TIPO[base.tipo] * (1 + rng() * 0.8),
    );
    const conservationStatus = elegir(rng, ESTADOS_CONSERVACION);

    return {
      name: base.nombre,
      author: base.autor,
      type: base.tipo,
      conservationStatus,
      creationYear: base.anio,
      displayDate: null,
      isOwned,
      ownerMuseumName: isOwned ? null : museo.name,
      insuredValue,
      artisticMovement: base.movimiento,
      locationName,
    };
  });

  const exposiciones: DemoExposicion[] = DEFINICIONES_EXPOSICIONES.map(
    (definicion) => ({
      title: definicion.titulo,
      type: definicion.tipo,
      startDate: definicion.fechas
        ? sumarDias(hoy, definicion.fechas.inicio)
        : null,
      endDate: definicion.fechas
        ? sumarDias(hoy, definicion.fechas.fin)
        : null,
      ticketPrice: definicion.precio,
    }),
  );

  const asociaciones: DemoAsociacion[] = [];
  for (const definicion of DEFINICIONES_EXPOSICIONES) {
    const seleccion = seleccionarObrasParaExposicion(
      rng,
      obras,
      definicion.cantidadObras,
    );
    for (const obra of seleccion) {
      asociaciones.push({
        exhibitionTitle: definicion.titulo,
        artworkKey: claveObra(obra),
      });
    }
  }

  return { ubicaciones, museosExternos, obras, exposiciones, asociaciones };
}
