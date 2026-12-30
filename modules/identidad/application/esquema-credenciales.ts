import { z } from "zod"

// Límite para evitar que contraseñas gigantes consuman Argon2 en cada intento.
export const MAX_LONGITUD_PASSWORD = 128

// Validación compartida entre formulario y Server Action.
export const esquemaCredencialesInicioSesion = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Ingresa tu correo electrónico")
    .email("Ingresa un correo electrónico válido"),
  password: z
    .string()
    .min(1, "Ingresa tu contraseña")
    .max(MAX_LONGITUD_PASSWORD, "La contraseña es demasiado larga"),
})

export type CredencialesInicioSesion = z.infer<
  typeof esquemaCredencialesInicioSesion
>
