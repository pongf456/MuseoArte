import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario";

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>();
const requerirRolMock = vi.fn();
const obtenerVisitaAsignadaMock = vi.fn();
const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/cache", () => ({
  io: async () => {},
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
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
    requerirRol: (...args: unknown[]) => requerirRolMock(...args),
  };
});

vi.mock("@/modules/guias", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/guias")>();
  return {
    ...actual,
    obtenerVisitaAsignada: (...args: unknown[]) =>
      obtenerVisitaAsignadaMock(...args),
  };
});

import DetalleVisitaPage from "./page";

const sesionGuia: UsuarioSesion = {
  id: 10,
  email: "guia@museoarte.local",
  fullName: "Sofía Vargas",
  roles: ["guide"],
};

const sesionOperador: UsuarioSesion = {
  id: 1,
  email: "operador@museoarte.local",
  fullName: "Operador",
  roles: ["operator"],
};

const detalle = {
  id: 20,
  guideId: 4,
  scheduleId: 7,
  maxCapacity: 10,
  boletosReservados: 2,
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
  reservas: [
    {
      id: 101,
      names: "Ana",
      surnames: "Pérez",
      visitDate: "2026-04-14",
    },
    {
      id: 102,
      names: "Luis",
      surnames: "Gómez",
      visitDate: "2026-04-21",
    },
  ],
};

async function renderizarPagina(id = "20") {
  let error: unknown;
  const stream = await renderToReadableStream(
    <DetalleVisitaPage params={Promise.resolve({ id })} />,
    {
      onError(capturado) {
        error = capturado;
      },
    },
  );
  await stream.allReady;
  return { html: await new Response(stream).text(), error };
}

describe("página de detalle de visita asignada", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset();
    requerirRolMock.mockReset();
    obtenerVisitaAsignadaMock.mockReset();
    notFoundMock.mockClear();
    requerirRolMock.mockResolvedValue(sesionGuia);
    obtenerVisitaAsignadaMock.mockResolvedValue(detalle);
  });

  it("muestra horario, cupo y reservas de una visita propia", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);

    const { html } = await renderizarPagina();
    const sinComentarios = html.replace(/<!--.*?-->/g, "");

    expect(requerirRolMock).toHaveBeenCalledWith("guide");
    expect(obtenerVisitaAsignadaMock).toHaveBeenCalledWith(10, 20);
    expect(html).toContain("Visita guiada");
    expect(html).toContain("Martes");
    expect(html).toContain("09:00");
    expect(html).toContain("11:00");
    expect(html).toContain("Cupo máximo");
    expect(html).toContain("Reservas");
    expect(sinComentarios).toContain("Ana Pérez");
    expect(sinComentarios).toContain("Luis Gómez");
    expect(html).toContain("14 de abril de 2026");
    expect(html).toContain('href="/admin/mis-visitas"');
    expect(html).not.toContain("No tienes permiso para ver esta sección");
  });

  it("deniega el acceso a un tour de otro guía o inexistente", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);
    obtenerVisitaAsignadaMock.mockResolvedValue(null);

    const { error } = await renderizarPagina("21");

    expect(notFoundMock).toHaveBeenCalled();
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("NEXT_NOT_FOUND");
    expect(obtenerVisitaAsignadaMock).toHaveBeenCalledWith(10, 21);
  });

  it("muestra no encontrada con id inválido sin consultar el caso de uso", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);

    const { error } = await renderizarPagina("abc");

    expect(notFoundMock).toHaveBeenCalled();
    expect((error as Error).message).toBe("NEXT_NOT_FOUND");
    expect(obtenerVisitaAsignadaMock).not.toHaveBeenCalled();
  });

  it("deniega el acceso a un rol distinto de Guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador);

    const { html } = await renderizarPagina();

    expect(html).toContain("No tienes permiso para ver esta sección");
    expect(obtenerVisitaAsignadaMock).not.toHaveBeenCalled();
  });

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null);

    const { error } = await renderizarPagina();

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("REDIRECT:/admin/login");
  });

  it("muestra mensaje comprensible si falla la carga", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);
    obtenerVisitaAsignadaMock.mockRejectedValue(new Error("Falta DB"));
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const { html } = await renderizarPagina();

    expect(html).toContain("No pudimos cargar la visita");
    expect(html).not.toContain("Falta DB");
    consoleSpy.mockRestore();
  });
});
