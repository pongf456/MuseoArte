import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario";

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>();
const obtenerOpcionesMock = vi.fn();
const obtenerOpcionesVisitaMock = vi.fn();

vi.mock("next/cache", () => ({
  io: async () => {},
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/modules/identidad", () => {
  class ErrorAutorizacion extends Error {
    readonly motivo: string;
    constructor(motivo: string, mensaje: string) {
      super(mensaje);
      this.name = "ErrorAutorizacion";
      this.motivo = motivo;
    }
  }
  return {
    ErrorAutorizacion,
    obtenerSesionActual: () => obtenerSesionActualMock(),
    requerirRol: vi.fn(),
  };
});

vi.mock("@/modules/ventas", () => ({
  obtenerOpcionesCompraEntrada: () => obtenerOpcionesMock(),
  obtenerOpcionesReservaVisitaGuiada: () => obtenerOpcionesVisitaMock(),
  comprarEntrada: vi.fn(),
  reservarVisitaGuiada: vi.fn(),
  consultarToursVisitaGuiada: vi.fn(),
  esquemaComandoCompraEntrada: { safeParse: vi.fn() },
  esquemaComandoReservaVisitaGuiada: { safeParse: vi.fn() },
  esquemaConsultaToursVisitaGuiada: { safeParse: vi.fn() },
  generarQrDataUrlSerial: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import TaquillaPage from "./page";

const sesionOperador: UsuarioSesion = {
  id: 1,
  email: "operador@museoarte.local",
  fullName: "Operador",
  roles: ["operator"],
};

const sesionCurador: UsuarioSesion = {
  id: 2,
  email: "curador@museoarte.local",
  fullName: "Curador",
  roles: ["curator"],
};

async function renderizarPagina(
  searchParams?: Promise<Record<string, string | string[] | undefined>>,
) {
  let error: unknown;
  const stream = await renderToReadableStream(
    <TaquillaPage searchParams={searchParams} />,
    {
      onError(capturado) {
        error = capturado;
      },
    },
  );
  await stream.allReady;
  return { html: await new Response(stream).text(), error };
}

describe("página de taquilla", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset();
    obtenerOpcionesMock.mockReset();
    obtenerOpcionesVisitaMock.mockReset();
    obtenerOpcionesVisitaMock.mockResolvedValue({
      exposiciones: [
        {
          id: 3,
          title: "Luz y materia",
          type: "temporary",
          startDate: "2026-03-15",
          endDate: "2026-06-30",
          ticketPrice: 25000,
        },
      ],
      tiposEntrada: [{ id: 1, tag: "General", discountPercentage: 0 }],
      idiomas: [{ id: 1, tag: "es" }],
    });
    obtenerOpcionesMock.mockResolvedValue({
      exposiciones: [
        {
          id: 3,
          title: "Luz y materia",
          type: "temporary",
          startDate: "2026-03-15",
          endDate: "2026-06-30",
          ticketPrice: 25000,
        },
      ],
      tiposEntrada: [{ id: 1, tag: "General", discountPercentage: 0 }],
    });
  });

  it("muestra la pantalla de venta al operador autenticado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador);

    const { html } = await renderizarPagina();

    expect(html).toContain("Taquilla");
    expect(html).toContain("Exposición y fecha");
    expect(html).toContain("Selección de la visita");
    expect(html).not.toContain("No tienes permiso para ver esta sección");
  });

  it("deniega el acceso a un rol distinto de Operador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador);

    const { html } = await renderizarPagina();

    expect(html).toContain("No tienes permiso para ver esta sección");
    expect(html).not.toContain("Selección de la visita");
  });

  it("muestra el modo de reserva de visita guiada al operador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador);

    const { html } = await renderizarPagina(
      Promise.resolve({ modo: "visita-guiada" }),
    );

    expect(html).toContain("Reserva de visita guiada");
    expect(html).toContain("Datos de la visita guiada");
    expect(html).not.toContain("Selección de la visita");
  });

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null);

    const { error } = await renderizarPagina();

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("REDIRECT:/admin/login");
  });
});
