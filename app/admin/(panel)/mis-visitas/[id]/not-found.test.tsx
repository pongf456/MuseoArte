import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import VisitaAsignadaNotFound from "./not-found";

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

describe("VisitaAsignadaNotFound", () => {
  it("informa que la visita no está disponible y enlaza al listado", () => {
    render(<VisitaAsignadaNotFound />);

    expect(screen.getByText("404")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Visita no disponible" }),
    ).toBeTruthy();
    expect(
      screen.getByText(/no existe o no está asignada a tu cuenta/),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Volver a mis visitas" })
        .getAttribute("href"),
    ).toBe("/admin/mis-visitas");
  });
});
