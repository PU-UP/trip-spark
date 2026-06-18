import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { synthesizeDestinationFromKeyword } from "@/lib/destinations/synthesize-from-keyword";
import { isMinimaxConfigured } from "@/lib/llm/minimax";

const bodySchema = z.object({
  keyword: z.string().min(1, "请输入关键词").max(50),
});

export async function POST(request: NextRequest) {
  if (!isMinimaxConfigured() && !process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "未配置大模型 API（MINIMAX_API_KEY 或 OPENAI_API_KEY）" },
      { status: 503 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await synthesizeDestinationFromKeyword(parsed.data.keyword);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "综合失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
