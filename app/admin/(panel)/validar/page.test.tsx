import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario";

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>();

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

vi.mock("./actions", () => ({
  validarBoletoAction: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import ValidarBoletoPage from "./page";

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

async function renderizarPagina() {
  let error: unknown;
  const stream = await renderToReadableStream(<ValidarBoletoPage />, {
    onError(capturado) {
      error = capturado;
    },
  });
  await stream.allReady;
  return { html: await new Response(stream).text(), error };
}

describe("página de validación de boleto", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset();
  });

  it("muestra la pantalla de validación al operador autenticado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador);

    const { html } = await renderizarPagina();

    expect(html).toContain("Validar boleto");
    expect(html).toContain("Escanear código QR");
    expect(html).toContain("Validación manual");
    expect(html).not.toContain("No tienes permiso para ver esta sección");
  });

  it("deniega el acceso a un rol distinto de Operador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador);

    const { html } = await renderizarPagina();

    expect(html).toContain("No tienes permiso para ver esta sección");
    expect(html).not.toContain("Escanear código QR");
  });

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null);

    const { error } = await renderizarPagina();

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("REDIRECT:/admin/login");
  });
});
