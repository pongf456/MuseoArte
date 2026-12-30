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

describe("RepositorioBoletosDrizzle.eliminarPorId", () => {
  beforeEach(() => {
    deleteMock.mockClear();
    whereMock.mockClear();
    returningMock.mockReset();
  });

  it("elimina por id y devuelve true cuando borra una fila", async () => {
    returningMock.mockResolvedValue([{ id: 4 }]);
    const repositorio = new RepositorioBoletosDrizzle();

    const eliminado = await repositorio.eliminarPorId(4);

    expect(eliminado).toBe(true);
    expect(deleteMock).toHaveBeenCalledWith(tickets);
    expect(whereMock).toHaveBeenCalledTimes(1);
    expect(returningMock).toHaveBeenCalledTimes(1);
  });

  it("devuelve false si la fila ya no existía", async () => {
    returningMock.mockResolvedValue([]);
    const repositorio = new RepositorioBoletosDrizzle();

    expect(await repositorio.eliminarPorId(99)).toBe(false);
  });

  it("no consulta la base para ids inválidos", async () => {
    const repositorio = new RepositorioBoletosDrizzle();

    expect(await repositorio.eliminarPorId(0)).toBe(false);
    expect(await repositorio.eliminarPorId(-3)).toBe(false);
    expect(await repositorio.eliminarPorId(1.5)).toBe(false);
    expect(deleteMock).not.toHaveBeenCalled();
  });
});
