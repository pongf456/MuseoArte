import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { HorarioDTO } from "@/modules/guias/application"
import { GestionHorarios } from "./gestion-horarios"
import type { ResultadoRegistroHorarioUI } from "./tipos"

const accionMock =
  vi.fn<(datos: unknown) => Promise<ResultadoRegistroHorarioUI>>()

const horarios: HorarioDTO[] = [
  { id: 3, day: 5, startTime: "10:00", endTime: "12:00" },
  { id: 1, day: 1, startTime: "14:00", endTime: "16:00" },
  { id: 2, day: 1, startTime: "09:00", endTime: "11:00" },
]

function renderGestion(horariosIniciales: HorarioDTO[] = []) {
  return render(
    <GestionHorarios
      horariosIniciales={horariosIniciales}
      accionRegistrar={accionMock}
    />,
  )
}

function llenarFormulario(day: string, startTime: string, endTime: string) {
  fireEvent.change(screen.getByLabelText(/Día/), { target: { value: day } })
  fireEvent.change(screen.getByLabelText(/Hora de inicio/), {
    target: { value: startTime },
  })
  fireEvent.change(screen.getByLabelText(/Hora de fin/), {
    target: { value: endTime },
  })
}

describe("gestión de horarios", () => {
  beforeEach(() => {
    accionMock.mockReset()
  })

  it("muestra estado vacío cuando no hay horarios", () => {
    renderGestion([])

    expect(screen.getByText("Aún no hay horarios registrados")).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
  })

  it("lista los horarios ordenados por día y hora con días en español", () => {
    renderGestion(horarios)

    const filas = screen.getAllByRole("row").slice(1)
    expect(filas).toHaveLength(3)
    expect(within(filas[0]).getByRole("rowheader").textContent).toBe("Lunes")
    expect(within(filas[0]).getByText("09:00")).toBeTruthy()
    expect(within(filas[1]).getByRole("rowheader").textContent).toBe("Lunes")
    expect(within(filas[1]).getByText("14:00")).toBeTruthy()
    expect(within(filas[2]).getByRole("rowheader").textContent).toBe("Viernes")
    expect(within(filas[2]).getByText("10:00")).toBeTruthy()
  })

  it("valida campos vacíos sin llamar a la acción", async () => {
    renderGestion()

    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )

    expect(await screen.findByText("Ingresa la hora de inicio")).toBeTruthy()
    expect(screen.getByText("Ingresa la hora de fin")).toBeTruthy()
    expect(accionMock).not.toHaveBeenCalled()
  })

  it("rechaza día 0 y día 8 por campo", async () => {
    renderGestion()

    llenarFormulario("0", "09:00", "10:00")
    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )
    expect(
      await screen.findByText(
        "El día debe estar entre 1 (lunes) y 7 (domingo)",
      ),
    ).toBeTruthy()

    llenarFormulario("8", "09:00", "10:00")
    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )
    expect(
      await screen.findByText(
        "El día debe estar entre 1 (lunes) y 7 (domingo)",
      ),
    ).toBeTruthy()
    expect(accionMock).not.toHaveBeenCalled()
  })

  it("rechaza hora de fin igual o menor que la de inicio", async () => {
    renderGestion()

    llenarFormulario("1", "10:00", "10:00")
    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )
    expect(
      await screen.findByText(
        "La hora de fin debe ser posterior a la hora de inicio",
      ),
    ).toBeTruthy()

    llenarFormulario("1", "10:00", "09:00")
    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )
    expect(
      await screen.findByText(
        "La hora de fin debe ser posterior a la hora de inicio",
      ),
    ).toBeTruthy()
    expect(accionMock).not.toHaveBeenCalled()
  })

  it("registra un horario válido, muestra éxito y actualiza el listado", async () => {
    accionMock.mockResolvedValue({
      ok: true,
      horario: { id: 9, day: 2, startTime: "10:00", endTime: "12:00" },
    })
    renderGestion()

    llenarFormulario("2", "10:00", "12:00")
    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )

    const estado = await screen.findByRole("status")
    expect(estado.textContent).toContain("Se registró el horario")
    expect(estado.textContent).toContain("martes")
    expect(accionMock).toHaveBeenCalledWith({
      day: 2,
      startTime: "10:00",
      endTime: "12:00",
    })

    const fila = screen.getByRole("rowheader", { name: "Martes" })
    expect(fila).toBeTruthy()
    expect(screen.getByText("10:00")).toBeTruthy()
    expect(screen.getByText("12:00")).toBeTruthy()
    expect((screen.getByLabelText(/Día/) as HTMLInputElement).value).toBe("1")
    expect(
      (screen.getByLabelText(/Hora de inicio/) as HTMLInputElement).value,
    ).toBe("")
  })

  it("muestra el error de duplicado sin agregar filas", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje:
        "Ya existe un horario para ese día con la misma hora de inicio y de fin",
    })
    renderGestion()

    llenarFormulario("1", "09:00", "11:00")
    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(
      screen.getByText(
        "Ya existe un horario para ese día con la misma hora de inicio y de fin",
      ),
    ).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
    expect(accionMock).toHaveBeenCalledTimes(1)
  })

  it("deshabilita el envío mientras la petición está pendiente", async () => {
    let resolver: (valor: ResultadoRegistroHorarioUI) => void = () => {}
    accionMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderGestion()

    llenarFormulario("1", "09:00", "11:00")
    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )

    const boton = await screen.findByRole("button", { name: "Registrando…" })
    expect(boton.hasAttribute("disabled")).toBe(true)

    await act(async () => {
      resolver({
        ok: true,
        horario: { id: 10, day: 1, startTime: "09:00", endTime: "11:00" },
      })
    })

    const botonFinal = await screen.findByRole("button", {
      name: "Registrar horario",
    })
    expect(botonFinal.hasAttribute("disabled")).toBe(false)
    expect(accionMock).toHaveBeenCalledTimes(1)
  })

  it("muestra errores de validación devueltos por el servidor", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos del horario.",
      errores: { day: "Día inválido desde el servidor" },
    })
    renderGestion()

    llenarFormulario("1", "09:00", "11:00")
    fireEvent.click(
      screen.getByRole("button", { name: "Registrar horario" }),
    )

    expect(
      await screen.findByText("Revisa los datos del horario."),
    ).toBeTruthy()
    expect(
      await screen.findByText("Día inválido desde el servidor"),
    ).toBeTruthy()
    expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(2)
  })
})
