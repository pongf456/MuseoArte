import { beforeEach, describe, expect, it, vi } from "vitest";
import { tickets } from "@/database/schema";

const { deleteMock, whereMock, returningMock } = vi.hoisted(() => {
  const returningMock = vi.fn();
  const whereMock = vi.fn(() => ({ returning: returningMock }));
  const deleteMock = vi.fn(() => ({ where: whereMock }));
  return { deleteMock, whereMock, returningMock };
});

vi.mock("./cliente-drizzle", () => ({
  obtenerDb: () => ({ delete: deleteMock }),
}));

import { RepositorioBoletosDrizzle } from "./repositorio-boletos-drizzle";

describe("RepositorioBoletosDrizzle.reclamarPorId", () => {
  beforeEach(() => {
    deleteMock.mockClear();
    whereMock.mockClear();
    returningMock.mockReset();
  });

  it("elimina de forma condicional por id y devuelve true cuando borra una fila", async () => {
    returningMock.mockResolvedValue([{ id: 4 }]);
    const repositorio = new RepositorioBoletosDrizzle();

    const eliminado = await repositorio.reclamarPorId(4, "2027-01-04");

    expect(eliminado).toBe(true);
    expect(deleteMock).toHaveBeenCalledWith(tickets);
    expect(whereMock).toHaveBeenCalledTimes(1);
    expect(returningMock).toHaveBeenCalledTimes(1);
  });

  it("devuelve false si la fila ya no existía o no cumplía las condiciones", async () => {
    returningMock.mockResolvedValue([]);
    const repositorio = new RepositorioBoletosDrizzle();

    expect(await repositorio.reclamarPorId(99, "2027-01-04")).toBe(false);
  });

  it("no consulta la base para ids o fechas inválidas", async () => {
    const repositorio = new RepositorioBoletosDrizzle();

    expect(await repositorio.reclamarPorId(0, "2027-01-04")).toBe(false);
    expect(await repositorio.reclamarPorId(-3, "2027-01-04")).toBe(false);
    expect(await repositorio.reclamarPorId(1.5, "2027-01-04")).toBe(false);
    expect(await repositorio.reclamarPorId(4, "2027-02-30")).toBe(false);
    expect(await repositorio.reclamarPorId(4, "04/01/2027")).toBe(false);
    expect(deleteMock).not.toHaveBeenCalled();
  });
});
