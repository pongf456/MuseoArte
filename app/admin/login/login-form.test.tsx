import { act, fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { LoginForm } from "./login-form"
import { iniciarSesionAction } from "./actions"

vi.mock("./actions", () => ({
  iniciarSesionAction: vi.fn(),
}))

const actionMock = vi.mocked(iniciarSesionAction)

async function llenarYEnviar(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Correo electrónico"), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText("Contraseña"), {
    target: { value: password },
  })
  fireEvent.click(screen.getByRole("button", { name: "Ingresar" }))
}

describe("formulario de inicio de sesión", () => {
  beforeEach(() => {
    actionMock.mockReset()
  })

  it("muestra errores de validación sin llamar a la acción", async () => {
    render(<LoginForm />)

    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }))

    expect(await screen.findByText("Ingresa tu correo electrónico")).toBeTruthy()
    expect(screen.getByText("Ingresa tu contraseña")).toBeTruthy()
    expect(actionMock).not.toHaveBeenCalled()
  })

  it("rechaza correo con formato inválido", async () => {
    render(<LoginForm />)

    await llenarYEnviar("no-es-correo", "clave")

    expect(
      await screen.findByText("Ingresa un correo electrónico válido")
    ).toBeTruthy()
    expect(actionMock).not.toHaveBeenCalled()
  })

  it("muestra el error genérico de credenciales inválidas", async () => {
    actionMock.mockResolvedValue({
      error: "Correo o contraseña incorrectos.",
    })
    render(<LoginForm />)

    await llenarYEnviar("admin@museoarte.local", "incorrecta")

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(screen.getByText("Correo o contraseña incorrectos.")).toBeTruthy()
    expect(actionMock).toHaveBeenCalledWith({
      email: "admin@museoarte.local",
      password: "incorrecta",
    })
  })

  it("muestra el rechazo de usuario inactivo", async () => {
    actionMock.mockResolvedValue({
      error: "Tu cuenta está inactiva. Contacta al administrador.",
    })
    render(<LoginForm />)

    await llenarYEnviar("admin@museoarte.local", "clave")

    expect(
      await screen.findByText(
        "Tu cuenta está inactiva. Contacta al administrador."
      )
    ).toBeTruthy()
  })

  it("deshabilita el envío mientras la petición está pendiente", async () => {
    let resolver: (valor: { error: string }) => void = () => {}
    actionMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        })
    )
    render(<LoginForm />)

    await llenarYEnviar("admin@museoarte.local", "clave")

    const boton = await screen.findByRole("button", { name: "Ingresando…" })
    expect(boton.hasAttribute("disabled")).toBe(true)

    await act(async () => {
      resolver({ error: "Correo o contraseña incorrectos." })
    })

    expect(
      (
        await screen.findByRole("button", { name: "Ingresar" })
      ).hasAttribute("disabled")
    ).toBe(false)
    expect(actionMock).toHaveBeenCalledTimes(1)
  })
})
