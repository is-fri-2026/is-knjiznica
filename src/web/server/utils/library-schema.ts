import { z } from 'zod'
import { optionalText } from './params'

/** Loan rules of a library, shared by create and update. */
export const libraryRulesSchema = {
  loanDays: z.coerce.number().int().min(1, 'Vsaj 1 dan.').max(365),
  maxLoans: z.coerce.number().int().min(1, 'Vsaj 1.').max(50),
  maxRenewals: z.coerce.number().int().min(0).max(20),
  holdDays: z.coerce.number().int().min(1, 'Vsaj 1 dan.').max(60),
}

export const libraryFields = {
  name: z.string().trim().min(1, 'Vpiši ime knjižnice.').max(120),
  description: optionalText(1000),
}
