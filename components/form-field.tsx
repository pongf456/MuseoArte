"use client"

import type { ReactNode } from "react"
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"

export type FormControlProps = {
  id: string
  "aria-describedby"?: string
  "aria-invalid"?: true
  required?: boolean
  disabled?: boolean
}

type FormFieldProps = {
  id: string
  label: string
  description?: string
  error?: string
  success?: string
  required?: boolean
  disabled?: boolean
  children: (control: FormControlProps) => ReactNode
}

/** Campo de formulario: etiqueta accesible, ayuda, error y éxito. */
function FormField({
  id,
  label,
  description,
  error,
  success,
  required = false,
  disabled = false,
  children,
}: FormFieldProps) {
  const describedBy = [
    description && `${id}-description`,
    error && `${id}-error`,
    success && `${id}-success`,
  ]
    .filter(Boolean)
    .join(" ")

  return (
    <Field data-disabled={disabled || undefined} data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </FieldLabel>
      {children({
        id,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
        required,
        disabled,
      })}
      {description && (
        <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
      )}
      {error && (
        <FieldError id={`${id}-error`} className="flex items-center gap-1.5">
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </FieldError>
      )}
      {!error && success && (
        <p
          id={`${id}-success`}
          role="status"
          className="flex items-center gap-1.5 text-sm font-normal text-success"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {success}
        </p>
      )}
    </Field>
  )
}

export { FormField }
