import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario";

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>();
const requerirRolMock = vi.fn();
const consultarMisVisitasMock = vi.fn();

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
    requerirRol: (...args: unknown[]) => requerirRolMock(...args),
  };
});

vi.mock("@/modules/guias", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/guias")>();
  return {
    ...actual,
    consultarMisVisitas: (...args: unknown[]) =>
      consultarMisVisitasMock(...args),
  };
});

import MisVisitasPage from "./page";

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

async function renderizarPagina() {
  let error: unknown;
  const stream = await renderToReadableStream(<MisVisitasPage />, {
    onError(capturado) {
      error = capturado;
    },
  });
  await stream.allReady;
  return { html: await new Response(stream).text(), error };
}

describe("página de mis visitas", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset();
    requerirRolMock.mockReset();
    consultarMisVisitasMock.mockReset();
    requerirRolMock.mockResolvedValue(sesionGuia);
    consultarMisVisitasMock.mockResolvedValue([
      {
        id: 20,
        guideId: 4,
        scheduleId: 7,
        maxCapacity: 10,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      },
    ]);
  });

  it("muestra las visitas asignadas al guía autenticado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);

    const { html } = await renderizarPagina();

    expect(requerirRolMock).toHaveBeenCalledWith("guide");
    expect(consultarMisVisitasMock).toHaveBeenCalledWith(10);
    expect(html).toContain("Mis visitas");
    expect(html).toContain("Martes");
    expect(html).toContain("09:00");
    expect(html).toContain("11:00");
    expect(html.replace(/<!--.*?-->/g, "")).toContain("Sofía Vargas");
    expect(html).not.toContain("Sección en construcción");
  });

  it("muestra estado vacío cuando el guía no tiene visitas asignadas", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);
    consultarMisVisitasMock.mockResolvedValue([]);

    const { html } = await renderizarPagina();

    expect(html).toContain("Aún no tienes visitas guiadas asignadas.");
  });

  it("deniega el acceso a un rol distinto de Guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador);

    const { html } = await renderizarPagina();

    expect(html).toContain("No tienes permiso para ver esta sección");
    expect(consultarMisVisitasMock).not.toHaveBeenCalled();
  });

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null);

    const { error } = await renderizarPagina();

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("REDIRECT:/admin/login");
  });
});
