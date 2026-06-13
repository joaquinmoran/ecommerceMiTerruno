"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { BadgeCheck, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { StarRating } from "@/components/shared/star-rating"
import { Pagination } from "@/components/shared/pagination"
import {
  useProductReviews,
  useCreateReview,
  useDeleteReview,
} from "@/lib/hooks/use-reviews"
import { useAuth } from "@/lib/hooks/use-auth"
import { reviewSchema, type ReviewFormValues } from "@/lib/validations/review.schema"
import { formatDate } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"

const textareaCls =
  "w-full rounded-lg border border-input bg-input px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50 min-h-24 resize-y"

function ReviewForm({ productId }: { productId: string }) {
  const { mutate: createReview, isPending } = useCreateReview(productId)

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
  })

  const onSubmit = (data: ReviewFormValues) => {
    createReview(
      { rating: data.rating, comment: data.comment || undefined },
      {
        onSuccess: () => {
          toast.success("¡Gracias por tu reseña!")
          reset()
        },
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <p className="text-sm font-medium text-foreground">Dejá tu reseña</p>

      <div>
        <Controller
          control={control}
          name="rating"
          render={({ field }) => (
            <StarRating value={field.value} onChange={field.onChange} size="lg" />
          )}
        />
        {errors.rating && (
          <p className="mt-1 text-xs text-destructive">{errors.rating.message}</p>
        )}
      </div>

      <div>
        <textarea
          placeholder="Contanos qué te pareció este vino (opcional)"
          className={textareaCls}
          {...register("comment")}
        />
        {errors.comment && (
          <p className="mt-1 text-xs text-destructive">{errors.comment.message}</p>
        )}
      </div>

      <Button type="submit" disabled={isPending} size="sm">
        {isPending ? "Publicando..." : "Publicar reseña"}
      </Button>
    </form>
  )
}

export function ReviewSection({ productId }: { productId: string }) {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const { user, isAuthenticated, isAdmin } = useAuth()
  const { data, isPending } = useProductReviews(productId, { page, limit: 10 })
  const { mutate: deleteReview } = useDeleteReview(productId)

  const reviews = data?.data ?? []
  const meta = data?.meta

  const handleDelete = (id: string) => {
    deleteReview(id, {
      onSuccess: () => toast.success("Reseña eliminada"),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  return (
    <section>
      <h2 className="font-heading text-2xl font-semibold text-foreground">Reseñas</h2>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* List */}
        <div>
          {isPending && (
            <div className="flex justify-center py-10">
              <LoadingSpinner />
            </div>
          )}

          {!isPending && reviews.length === 0 && (
            <p className="py-10 text-sm text-muted-foreground">
              Este vino todavía no tiene reseñas. ¡Sé el primero en opinar!
            </p>
          )}

          {!isPending && reviews.length > 0 && (
            <ul className="space-y-5">
              {reviews.map((review) => (
                <li key={review.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {review.userFirstName} {review.userLastName}
                        </p>
                        {review.isVerifiedPurchase && (
                          <span className="flex items-center gap-1 text-[11px] text-emerald-500">
                            <BadgeCheck className="h-3.5 w-3.5" />
                            Compra verificada
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <StarRating value={review.rating} />
                        <span className="text-xs text-muted-foreground">
                          {formatDate(review.createdAt)}
                        </span>
                      </div>
                    </div>

                    {(isAdmin || user?.id === review.userId) && (
                      <button
                        onClick={() => handleDelete(review.id)}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Eliminar reseña"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {review.comment && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {review.comment}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {meta && meta.totalPages > 1 && (
            <Pagination meta={meta} page={page} onPageChange={setPage} />
          )}
        </div>

        {/* Form */}
        <div>
          {isAuthenticated ? (
            <ReviewForm productId={productId} />
          ) : (
            <div className="rounded-xl border border-border bg-card p-5 text-center">
              <p className="text-sm text-muted-foreground">
                Iniciá sesión para dejar tu reseña.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => router.push(`/login?redirect=/products/${productId}`)}
              >
                Iniciar sesión
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
