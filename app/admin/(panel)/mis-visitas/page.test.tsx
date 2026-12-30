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

const datosConVisitas = {
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  visitas: [
    {
      id: 20,
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 10,
      boletosReservados: 2,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
    },
  ],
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
    consultarMisVisitasMock.mockResolvedValue(datosConVisitas);
  });

  it("muestra las visitas asignadas con cupo, reservas y enlace al detalle", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);

    const { html } = await renderizarPagina();
    const sinComentarios = html.replace(/<!--.*?-->/g, "");

    expect(requerirRolMock).toHaveBeenCalledWith("guide");
    expect(consultarMisVisitasMock).toHaveBeenCalledWith(10);
    expect(html).toContain("Mis visitas");
    expect(html).toContain("Martes");
    expect(html).toContain("09:00");
    expect(html).toContain("11:00");
    expect(sinComentarios).toContain("Cupo máximo 10");
    expect(sinComentarios).toContain("Reservas: 2");
    expect(sinComentarios).toContain("Cupos disponibles: 8");
    expect(sinComentarios).toContain("Sofía Vargas");
    expect(html).toContain('href="/admin/mis-visitas/20"');
    expect(html).toContain("Ver detalle");
    expect(html).not.toContain("Sección en construcción");
  });

  it("muestra estado vacío cuando el guía no tiene visitas asignadas", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);
    consultarMisVisitasMock.mockResolvedValue({
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      visitas: [],
    });

    const { html } = await renderizarPagina();

    expect(html).toContain("Aún no tienes visitas guiadas asignadas.");
  });

  it("muestra aviso de configuración y lista vacía cuando el usuario no tiene registro de guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);
    consultarMisVisitasMock.mockResolvedValue({ guia: null, visitas: [] });

    const { html } = await renderizarPagina();

    expect(html).toContain("Tu cuenta aún no está configurada como guía.");
    expect(html).not.toContain("Aún no tienes visitas guiadas asignadas.");
    expect(html).not.toContain("Ver detalle");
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

  it("muestra mensaje comprensible si falla la carga", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia);
    consultarMisVisitasMock.mockRejectedValue(new Error("Falta DB"));
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const { html } = await renderizarPagina();

    expect(html).toContain("No pudimos cargar tus visitas");
    expect(html).not.toContain("Falta DB");
    consoleSpy.mockRestore();
  });
});
