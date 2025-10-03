import { NextResponse } from "next/server";
import { CohereClient } from "cohere-ai";
import { rateLimiter } from "@/app/lib/rateLimiter";

const cohere = new CohereClient({
  token: process.env.COHERE_API_KEY as string,
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "unknown";

  try {
    const rlRes = await rateLimiter.consume(ip);
    const { text } = await req.json();

    const chatResponse = await cohere.chat({
      model: "command-a-03-2025",
      message: `
You are an AI that detects biased or exclusionary language in job descriptions.
Identify biased phrases and suggest inclusive alternatives.

Return only valid JSON. Do not include markdown, code fences, or explanations.

The JSON format must be:
{
  "biased_phrases": [ { "phrase": "...", "suggestion": "..." } ],
  "summary": "..."
}

Job Description:
"""${text}"""
`
    });

    let respText = chatResponse.text.trim();
    respText = respText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();

    const json = JSON.parse(respText);

    return NextResponse.json(json, {
      headers: {
        "X-RateLimit-Limit": "10",
        "X-RateLimit-Remaining": rlRes.remainingPoints.toString(),
        "X-RateLimit-Reset": (Date.now() + rlRes.msBeforeNext).toString(),
      },
    });
  } catch (err: any) {
    if (err.msBeforeNext) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": "10",
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": (Date.now() + err.msBeforeNext).toString(),
          },
        }
      );
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
