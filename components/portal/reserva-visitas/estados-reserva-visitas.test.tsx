import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { EsqueletoReservaVisitas } from "./esqueleto-reserva-visitas";
import { EstadoErrorReservaVisitas } from "./estado-reserva-visitas";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("estados de la reserva de visitas guiadas", () => {
  it("el esqueleto anuncia la carga del formulario", () => {
    render(<EsqueletoReservaVisitas />);

    const estado = screen.getByRole("status");
    expect(estado.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Cargando formulario de reserva…")).toBeTruthy();
  });

  it("el error muestra un mensaje comprensible sin detalles técnicos", () => {
    render(<EstadoErrorReservaVisitas />);

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "No pudimos cargar la reserva de visitas guiadas",
      }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Ir al catálogo" })
        .getAttribute("href"),
    ).toBe("/exposiciones");
  });
});
