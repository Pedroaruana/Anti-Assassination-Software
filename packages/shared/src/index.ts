import { z } from 'zod'

export const purposeSchema = z.enum(['protecao_executiva', 'avanco_de_evento', 'treinamento'])
export const legalBasisSchema = z.enum(['lgpd_art7_ix', 'lgpd_art7_i'])

/** Objeto estrito: campo que não está aqui é recusado. */
export const newCaseSchema = z.strictObject({
  address: z.string().trim().min(3).max(200),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  eventDate: z.iso.date(),
  radius: z.union([z.literal(300), z.literal(500)]),
  purpose: purposeSchema,
  legalBasis: legalBasisSchema,
  // só o codinome: o nome real do protegido não entra no sistema
  codename: z.string().trim().min(2).max(40),
  // sem a declaração de uso defensivo o caso não nasce
  defensiveUse: z.literal(true),
})

export const caseSchema = newCaseSchema.omit({ defensiveUse: true }).extend({
  id: z.string(),
  stage: z.int().min(0).max(5),
  createdAt: z.iso.datetime(),
})

export const lgpdRequestSchema = z.strictObject({
  email: z.email(),
  right: z.enum(['acesso', 'correcao', 'eliminacao', 'portabilidade', 'revogacao']),
})

export const apiErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string(), requestId: z.string() }),
})

export type NewCase = z.infer<typeof newCaseSchema>
export type Case = z.infer<typeof caseSchema>
export type LgpdRequest = z.infer<typeof lgpdRequestSchema>
export type ApiError = z.infer<typeof apiErrorSchema>
