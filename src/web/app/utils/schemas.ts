import { z } from 'zod'
import { ISBN_PATTERN, normalizeIsbn } from '#shared/utils/isbn'

export const libraryFormSchema = z.object({
  name: z.string().trim().min(1, 'Vpiši ime knjižnice.').max(120),
  description: z.string().max(1000).optional(),
  loanDays: z.number().int().min(1, 'Vsaj 1 dan.').max(365),
  maxLoans: z.number().int().min(1, 'Vsaj 1.').max(50),
  maxRenewals: z.number().int().min(0).max(20),
  holdDays: z.number().int().min(1, 'Vsaj 1 dan.').max(60),
  reason: z.string().max(1000).optional(),
})
export type LibraryFormData = z.output<typeof libraryFormSchema>

export const libraryRequestFormSchema = libraryFormSchema.extend({
  reason: z.string().trim().min(1, 'Napiši, za koga je knjižnica in kje so knjige.').max(1000),
})

export const bookFormSchema = z.object({
  title: z.string().trim().min(1, 'Vpiši naslov.').max(300),
  authors: z.string().trim().min(1, 'Vpiši avtorja.').max(300),
  isbn: z.string().trim().max(20).refine(v => !v || ISBN_PATTERN.test(normalizeIsbn(v)), 'ISBN ima 10 ali 13 števk.').optional(),
  genre: z.string().trim().max(60).optional(),
  language: z.string().optional(),
  publishedYear: z.number().int().min(0).max(3000).nullish(),
  description: z.string().max(4000).optional(),
  coverUrl: z.union([z.url('Vpiši veljaven URL.'), z.literal('')]).optional(),
  copyLabels: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
})
export type BookFormData = z.output<typeof bookFormSchema>
