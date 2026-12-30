import { z } from "zod"

// Validación compartida entre formulario y Server Action.
export const esquemaCredencialesInicioSesion = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Ingresa tu correo electrónico")
    .email("Ingresa un correo electrónico válido"),
  password: z.string().min(1, "Ingresa tu contraseña"),
})

export type CredencialesInicioSesion = z.infer<
  typeof esquemaCredencialesInicioSesion
>
