import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { EsqueletoCompraEntradas } from "./esqueleto-compra-entradas";
import { EstadoErrorCompraEntradas } from "./estado-compra-entradas";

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

describe("estados de la compra de entradas", () => {
  it("el esqueleto anuncia la carga del formulario", () => {
    render(<EsqueletoCompraEntradas />);

    const estado = screen.getByRole("status");
    expect(estado.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByText("Cargando formulario de compra…")).toBeTruthy();
  });

  it("el error muestra un mensaje comprensible sin detalles técnicos", () => {
    render(<EstadoErrorCompraEntradas />);

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "No pudimos cargar la compra de entradas",
      }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Ir al catálogo" })
        .getAttribute("href"),
    ).toBe("/exposiciones");
  });
});
