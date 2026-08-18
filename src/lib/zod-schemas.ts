import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z
    .string()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "lowercase letters, numbers, and hyphens only"),
  description: z.string().max(500).optional(),
});

export const endpointDraftSchema = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  path: z.string().regex(/^\//, "path must start with /"),
  description: z.string().optional(),
  requestSchema: z.record(z.string(), z.unknown()).optional(),
  responseSchema: z.record(z.string(), z.unknown()).optional(),
  sampleResponse: z.unknown(),
  sampleRecords: z.array(z.record(z.string(), z.unknown())).default([]),
});

// What Claude must return for an AI-generated API spec draft.
export const apiSpecDraftSchema = z.object({
  summary: z.string(),
  endpoints: z.array(endpointDraftSchema).min(1),
});

export type ApiSpecDraft = z.infer<typeof apiSpecDraftSchema>;
