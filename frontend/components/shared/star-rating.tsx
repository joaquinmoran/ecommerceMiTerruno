"use client"

import { Star } from "lucide-react"
import { cn } from "@/lib/utils"

interface StarRatingProps {
  value: number
  onChange?: (value: number) => void
  size?: "sm" | "md" | "lg"
  className?: string
}

const sizes = { sm: "h-3.5 w-3.5", md: "h-5 w-5", lg: "h-6 w-6" }

export function StarRating({ value, onChange, size = "sm", className }: StarRatingProps) {
  const interactive = !!onChange

  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(star)}
          className={cn(
            interactive ? "cursor-pointer transition-transform hover:scale-110" : "cursor-default"
          )}
          aria-label={`${star} estrellas`}
        >
          <Star
            className={cn(
              sizes[size],
              star <= Math.round(value)
                ? "fill-primary text-primary"
                : "fill-transparent text-muted-foreground/40"
            )}
          />
        </button>
      ))}
    </div>
  )
}
