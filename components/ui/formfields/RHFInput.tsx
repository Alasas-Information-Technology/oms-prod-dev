"use client"

import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useFormContext, Controller } from "react-hook-form"
import { cn } from "@/lib/utils"

type RHFInputProps = {
  name: string
  label: string
  labelAction?: React.ReactNode
  type: string
  placeholder: string
  className?: string
}

export default function RHFInput({
  name,
  label,
  labelAction,
  type,
  placeholder,
  className,
}: RHFInputProps) {
  const {
    control,
    formState: { errors },
  } = useFormContext()
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === "password"

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Field className={cn("flex flex-col gap-1",className)}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel className="text-xs lg:text-[13px font-normal" htmlFor={name}>{label}</FieldLabel>
            {labelAction}
          </div>

          {isPassword ? (
            <div className="relative">
              <Input
                id={name}
                type={showPassword ? "text" : "password"}
                placeholder={placeholder}
                className="pr-10 min-h-10"
                {...field}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-r-md cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
          ) : (
            <Input
              id={name}
              type={type}
              placeholder={placeholder}
              {...field}
              className="min-h-10"
            />
          )}

          {errors[name] && (
            <p className="text-destructive text-[14px] font-medium ">
              {errors[name]?.message as string}
            </p>
          )}
        </Field>
      )}
    />
  )
}