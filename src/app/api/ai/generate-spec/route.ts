import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { apiSpecDraftSchema } from "@/lib/zod-schemas";

const requestSchema = z.object({
  description: z.string().min(1).max(4000),
});

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SPEC_TOOL = {
  name: "propose_api_spec",
  description:
    "Propose a mock REST API spec (endpoints + sample data) matching the user's plain-English description.",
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
            sampleRecords: { type: "array", items: { type: "object" } },
          },
          required: ["method", "path", "sampleResponse"],
        },
      },
    },
    required: ["summary", "endpoints"],
  },
};

// POST /api/ai/generate-spec — turn a plain-English description into a
// draft API spec. Returns the draft only; nothing is persisted here.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const message = await anthropic.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 4096,
    tools: [SPEC_TOOL],
    tool_choice: { type: "tool", name: SPEC_TOOL.name },
    messages: [
      {
        role: "user",
        content: `Design a mock REST API for this request. Include 3-5 sample records per collection where useful.\n\nRequest: ${parsed.data.description}`,
      },
    ],
  });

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
