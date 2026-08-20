import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { getCurrentProfile } from "@/lib/auth";
import { apiSpecDraftSchema } from "@/lib/zod-schemas";

const requestSchema = z.object({
  description: z.string().min(1).max(4000),
  previousDraft: apiSpecDraftSchema.optional(),
});

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SPEC_TOOL = {
  name: "propose_api_spec",
  description:
    "Propose a mock REST API spec (endpoints + sample response data) matching the user's plain-English description.",
  input_schema: {
    type: "object" as const,
    properties: {
      summary: { type: "string" },
      endpoints: {
        type: "array",
        items: {
          type: "object",
          properties: {
            method: { type: "string", enum: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
            path: { type: "string" },
            description: { type: "string" },
            requestSchema: { type: "object" },
            responseSchema: { type: "object" },
            sampleResponse: {},
          },
          required: ["method", "path", "sampleResponse"],
        },
      },
    },
    required: ["summary", "endpoints"],
  },
};

// POST /api/ai/generate-spec — turn a plain-English description into a
// draft API spec, or revise a previous draft given a follow-up instruction
// (e.g. "add pagination"). Returns the draft only; nothing is persisted
// here -- the composer UI POSTs each accepted endpoint separately via the
// existing /api/projects/[slug]/endpoints route once the user confirms.
export async function POST(request: Request) {
  const current = await getCurrentProfile();
  if (!current || current.profile.status !== "APPROVED") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const pathConvention =
    "Path parameters must use a leading colon, e.g. /tickets/:id -- never curly braces like /tickets/{id}.";
  const scopeBound =
    "Cap this at the 8 most essential endpoints for the request. For a broad or vague request, pick the core CRUD operations on the one or two most central resources rather than exhaustively covering every possible resource -- a focused draft the user can extend later beats an oversized one that runs out of room mid-generation.";

  const prompt = parsed.data.previousDraft
    ? `Here is the current draft API spec as JSON:\n${JSON.stringify(parsed.data.previousDraft)}\n\nApply this change and return the complete, updated spec (not just the diff): ${parsed.data.description}\n\n${pathConvention}\n${scopeBound}`
    : `Design a mock REST API for this request. sampleResponse must be the complete response body a caller would receive -- for a list endpoint that means an array of 3-5 realistic sample records directly, not a wrapper object. ${pathConvention}\n${scopeBound}\n\nRequest: ${parsed.data.description}`;

  let message;
  try {
    message = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 8192,
      tools: [SPEC_TOOL],
      tool_choice: { type: "tool", name: SPEC_TOOL.name },
      messages: [{ role: "user", content: prompt }],
    });
  } catch (err) {
    const message = err instanceof Anthropic.APIError ? err.message : "Failed to reach the AI model";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  if (message.stop_reason === "max_tokens") {
    return NextResponse.json(
      { error: "That request produced too large a spec and got cut off. Try a narrower or more specific description." },
      { status: 502 },
    );
  }

  const toolUse = message.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    return NextResponse.json({ error: "Model did not return a spec" }, { status: 502 });
  }

  const draft = apiSpecDraftSchema.safeParse(toolUse.input);
  if (!draft.success) {
    return NextResponse.json(
      { error: "Model returned an invalid spec", details: draft.error.flatten() },
      { status: 502 },
    );
  }

  return NextResponse.json({ draft: draft.data });
}
