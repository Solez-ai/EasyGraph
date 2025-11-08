// /src/lib/services/GeminiClient.ts
// Gemini API client for chart suggestions with strict schema validation (ajv).
// This exists to turn natural-language intent and data metadata into chart configs.
// RELEVANT FILES: src/app/settings/page.tsx, src/lib/services/StorageManager.ts, src/lib/utils/inference.ts
import Ajv, { JSONSchemaType } from "ajv";
import { StorageManager } from "./StorageManager";
import type { ColumnProfile } from "@/lib/utils/inference";

export type ChartConfig = {
  type:
    | "bar"
    | "grouped-bar"
    | "stacked-bar"
    | "line"
    | "scatter"
    | "pie"
    | "histogram";
  mappings: {
    x?: string;
    y?: string | string[];
    color?: string;
    size?: string;
    group?: string;
  };
  options?: Record<string, unknown>;
  explanation?: string;
};

export type ClarifyingQuestion = {
  id: string;
  kind: "multiple-choice" | "text" | "boolean";
  text: string;
  required: boolean;
  choices?: string[];
  why?: string;
};

export type AIResponse =
  | { clarifyingQuestions: ClarifyingQuestion[]; chartConfig?: undefined; confidence: number }
  | { chartConfig: ChartConfig; clarifyingQuestions?: undefined; confidence: number };

const aiResponseSchema: JSONSchemaType<AIResponse> = {
  oneOf: [
    {
      type: "object",
      properties: {
        clarifyingQuestions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              kind: { type: "string", enum: ["multiple-choice", "text", "boolean"] as any },
              text: { type: "string" },
              required: { type: "boolean" },
              choices: { type: "array", items: { type: "string" }, nullable: true },
              why: { type: "string", nullable: true },
            },
            required: ["id", "kind", "text", "required"],
            additionalProperties: true,
          },
        },
        confidence: { type: "number" },
      },
      required: ["clarifyingQuestions", "confidence"],
      additionalProperties: false,
    },
    {
      type: "object",
      properties: {
        chartConfig: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: ["bar", "grouped-bar", "stacked-bar", "line", "scatter", "pie", "histogram"] as any,
            },
            mappings: {
              type: "object",
              properties: {
                x: { type: "string", nullable: true },
                y: { type: ["string", "array"], items: { type: "string" } as any, nullable: true } as any,
                color: { type: "string", nullable: true },
                size: { type: "string", nullable: true },
                group: { type: "string", nullable: true },
              },
              required: [],
              additionalProperties: true,
            },
            options: { type: "object", nullable: true, additionalProperties: true },
            explanation: { type: "string", nullable: true },
          },
          required: ["type", "mappings"],
          additionalProperties: true,
        },
        confidence: { type: "number" },
      },
      required: ["chartConfig", "confidence"],
      additionalProperties: false,
    },
  ],
} as any;

const ajv = new Ajv({ allErrors: true, strict: false });
const validateResponse = ajv.compile(aiResponseSchema);

type GenerateOptions = {
  preferredTypes?: ChartConfig["type"][];
  style?: "minimal" | "colorful" | "professional" | "playful";
  audience?: "executive" | "technical" | "public" | "academic";
  model?: string;
};

export const GeminiClient = {
  async generateChartSuggestion(params: {
    columns: Record<string, ColumnProfile>;
    sampleRows: Array<Record<string, unknown>>;
    prompt: string;
    options?: GenerateOptions;
    answers?: Record<string, unknown>;
  }): Promise<AIResponse> {
    const apiKey = await StorageManager.get<string>("eg_v1_apiKey");
    if (!apiKey) {
      throw new Error("Missing Gemini API key. Add one in Settings.");
    }
    const model = params.options?.model ?? "gemini-1.5-pro";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const system = [
      "You are an expert data visualization assistant.",
      "Return either clarifyingQuestions[] or chartConfig with confidence 0..1.",
      "Never reference columns that do not exist.",
    ].join(" ");

    const payload = {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: JSON.stringify({
                system,
                prompt: params.prompt,
                metadata: {
                  columns: params.columns,
                  sampleRows: params.sampleRows,
                  preferredTypes: params.options?.preferredTypes ?? null,
                  style: params.options?.style ?? null,
                  audience: params.options?.audience ?? null,
                  answers: params.answers ?? null,
                },
                expectedSchema: "AIResponse",
              }),
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1200,
      },
    };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini error: ${res.status} ${text}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("Gemini returned non-JSON response.");
    }
    if (!validateResponse(parsed)) {
      throw new Error("Invalid AI response schema.");
    }
    const result = parsed as AIResponse;
    if (result.confidence < 0 || result.confidence > 1) {
      throw new Error("Invalid confidence value in AI response.");
    }
    // Ensure referenced columns exist when chartConfig present
    if ("chartConfig" in result) {
      const { mappings } = result.chartConfig;
      const cols = new Set(Object.keys(params.columns));
      for (const key of ["x", "y", "color", "size", "group"] as const) {
        const ref = (mappings as any)[key];
        if (!ref) continue;
        if (Array.isArray(ref)) {
          if (!ref.every((r) => cols.has(r)))
            throw new Error("AI referenced columns that do not exist.");
        } else if (!cols.has(ref)) {
          throw new Error("AI referenced columns that do not exist.");
        }
      }
    }
    return result;
  },
};


