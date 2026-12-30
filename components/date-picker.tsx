"use client"

import { Input } from "@/components/ui/input"
import { FormField } from "@/components/form-field"

type DatePickerProps = {
  id: string
  label: string
  description?: string
  error?: string
  success?: string
  required?: boolean
  disabled?: boolean
  value?: string
  defaultValue?: string
  min?: string
  max?: string
  name?: string
  onChange?: (value: string) => void
}

/** Selector de fecha nativo, accesible por teclado y con etiqueta asociada. */
function DatePicker({
  id,
  label,
  description,
  error,
  success,
  required,
  disabled,
  value,
  defaultValue,
  min,
  max,
  name,
  onChange,
}: DatePickerProps) {
  return (
    <FormField
      id={id}
      label={label}
      description={description}
      error={error}
      success={success}
      required={required}
      disabled={disabled}
    >
      {(control) => (
        <Input
          {...control}
          type="date"
          value={value}
          defaultValue={defaultValue}
          min={min}
          max={max}
          name={name}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        />
      )}
    </FormField>
  )
}

export { DatePicker }
