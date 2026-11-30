import { z } from 'zod'
import { optionalText } from './params'

const isbn = z.string().trim().nullish().transform(v => (v ? v.replace(/[\s-]/g, '').toUpperCase() : null))
  .refine(v => v === null || /^([0-9]{9}[0-9X]|[0-9]{13})$/.test(v), 'ISBN ima 10 ali 13 števk.')

/** Book fields for create and update. */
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
