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

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(["EDITOR", "VIEWER"]),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(["EDITOR", "VIEWER"]),
});

export const updateUserAdminSchema = z.object({
  status: z.enum(["PENDING", "APPROVED"]).optional(),
  platformRole: z.enum(["ADMIN", "USER"]).optional(),
});

export const createEndpointSchema = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  path: z
    .string()
    .min(1)
    .regex(/^\/[a-zA-Z0-9\-_/:]*$/, "path must start with / and use URL-safe characters"),
  description: z.string().max(300).optional(),
  responseMode: z.enum(["STATIC"]).default("STATIC"), // TEMPLATED/CRUD land in Phases 5-6
  staticResponse: z.unknown(),
  statusCode: z.number().int().min(100).max(599).default(200),
  latencyMs: z.number().int().min(0).max(10000).default(0),
  authRequired: z.boolean().default(false),
});

export const updateEndpointSchema = createEndpointSchema.partial().extend({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).optional(),
  path: z
    .string()
    .min(1)
    .regex(/^\/[a-zA-Z0-9\-_/:]*$/, "path must start with / and use URL-safe characters")
    .optional(),
});

// sampleResponse is the complete response body -- for a GET-list endpoint
// that means Claude returns an array of a few realistic sample records
// directly, since STATIC is the only responseMode Phase 3 supports. No
// separate "sampleRecords" field: that would just be the same data twice.
export const endpointDraftSchema = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  path: z.string().regex(/^\//, "path must start with /"),
  description: z.string().optional(),
  requestSchema: z.record(z.string(), z.unknown()).optional(),
  responseSchema: z.record(z.string(), z.unknown()).optional(),
  sampleResponse: z.unknown(),
});

// What Claude must return for an AI-generated API spec draft.
export const apiSpecDraftSchema = z.object({
  summary: z.string(),
  endpoints: z.array(endpointDraftSchema).min(1),
});

export type ApiSpecDraft = z.infer<typeof apiSpecDraftSchema>;
