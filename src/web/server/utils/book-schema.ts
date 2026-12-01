import { z } from 'zod'
import { ISBN_PATTERN, normalizeIsbn } from '#shared/utils/isbn'
import { paginationQuery } from '#shared/utils/pagination'
import { optionalText } from './params'

const isbn = z.string().trim().nullish().transform(v => (v ? normalizeIsbn(v) : null))
  .refine(v => v === null || ISBN_PATTERN.test(v), 'ISBN ima 10 ali 13 števk.')

export const bookSearchQuery = paginationQuery.extend({
  q: z.string().trim().max(200).optional(),
  genre: z.string().trim().max(60).optional(),
  language: z.string().trim().length(2).optional(),
  available: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
  sort: z.enum(['title', 'newest', 'relevance']).optional(),
})

export const bookFields = {
  isbn,
  title: z.string().trim().min(1, 'Vpiši naslov.').max(300),
  authors: z.string().trim().min(1, 'Vpiši avtorja.').max(300),
  genre: z.string().trim().max(60).nullish().transform(v => (v ? v.toLowerCase() : null)),
  language: z.string().trim().nullish().transform(v => (v ? v.toLowerCase() : null))
    .refine(v => v === null || /^[a-z]{2}$/.test(v), 'Jezik je dvočrkovna koda, npr. sl ali en.'),
  publishedYear: z.coerce.number().int().min(0).max(3000).nullish(),
  description: optionalText(4000),
  coverUrl: z.union([z.url('Vpiši veljaven URL.'), z.literal('').transform(() => null)]).nullish(),
}

export const copyLabel = z.string().trim().min(1, 'Vpiši oznako izvoda.').max(40)
