"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlert } from "lucide-react"
import {
  esquemaCredencialesInicioSesion,
  type CredencialesInicioSesion,
} from "@/modules/identidad/application"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { iniciarSesionAction } from "./actions"

function LoginForm() {
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CredencialesInicioSesion>({
    resolver: zodResolver(esquemaCredencialesInicioSesion),
    defaultValues: { email: "", password: "" },
  })

  const onSubmit = handleSubmit(async (datos) => {
    if (enviando) return
    setEnviando(true)
    setErrorServidor(null)
    try {
      const resultado = await iniciarSesionAction(datos)
      if (resultado?.error) setErrorServidor(resultado.error)
    } catch {
      setErrorServidor("No se pudo iniciar sesión. Inténtalo de nuevo.")
    } finally {
      setEnviando(false)
    }
  })

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        <header className="flex flex-col gap-2">
          <p className="font-heading text-2xl font-semibold text-primary">
            MuseoArte
          </p>
          <h1 className="font-heading text-4xl font-semibold">
            Iniciar sesión
          </h1>
          <p className="text-muted-foreground">
            Accede al backoffice con tus credenciales institucionales.
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Credenciales</CardTitle>
            <CardDescription>
              Ingresa el correo y la contraseña de tu cuenta.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              noValidate
              onSubmit={onSubmit}
              className="flex flex-col gap-5"
            >
              {errorServidor && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  <CircleAlert
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>{errorServidor}</span>
                </div>
              )}

              <FormField
                id="email"
                label="Correo electrónico"
                error={errors.email?.message}
                required
              >
                {(control) => (
                  <Input
                    {...control}
                    type="email"
                    autoComplete="email"
                    aria-label="Correo electrónico"
                    {...register("email")}
                  />
                )}
              </FormField>

              <FormField
                id="password"
                label="Contraseña"
                error={errors.password?.message}
                required
              >
                {(control) => (
                  <Input
                    {...control}
                    type="password"
                    autoComplete="current-password"
                    aria-label="Contraseña"
                    {...register("password")}
                  />
                )}
              </FormField>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={enviando}
              >
                {enviando ? "Ingresando…" : "Ingresar"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

export { LoginForm }
