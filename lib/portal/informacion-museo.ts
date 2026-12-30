// Información institucional del museo. Editar aquí actualiza el portal público.
export const INFORMACION_MUSEO = {
  nombre: "MuseoArte",
  nombreCompleto: "Museo de Arte de la Ciudad",
  eslogan: "Arte, memoria y encuentro",
  descripcionCorta:
    "Un espacio para descubrir el arte y la historia de la ciudad a través de exposiciones, colecciones y experiencias guiadas.",
  textoInstitucional: [
    "MuseoArte reúne obras de arte nacionales e internacionales con el propósito de acercar la creación artística a todos los públicos. Sus salas permanentes y temporales proponen recorridos que conectan el patrimonio con las preguntas del presente.",
    "El museo desarrolla programas de investigación, conservación y mediación educativa, y trabaja con instituciones aliadas para ampliar el acceso a la cultura y fortalecer la vida artística de la ciudad.",
  ],
  horario: [
    { dias: "Martes a viernes", horas: "9:00 a. m. – 6:00 p. m." },
    { dias: "Sábados, domingos y festivos", horas: "10:00 a. m. – 5:00 p. m." },
    { dias: "Lunes", horas: "Cerrado" },
  ],
  direccion: "Calle 10 # 5-20, Centro Histórico",
  ciudad: "Bogotá, Colombia",
  telefono: "+57 (601) 555 0100",
  correo: "info@museoarte.org",
  enlaces: {
    inicio: "/",
    exposiciones: "/exposiciones",
    comprarEntradas: "/entradas/comprar",
    reservarVisitas: "/visitas-guiadas/reservar",
    consultarReserva: "/reservas/consultar",
  },
  navegacion: [
    { etiqueta: "Inicio", href: "/" },
    { etiqueta: "Exposiciones", href: "/exposiciones" },
    { etiqueta: "Consultar reserva", href: "/reservas/consultar" },
  ],
} as const
