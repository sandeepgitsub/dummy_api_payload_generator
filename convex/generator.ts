import { action, mutation, query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

export const generatePayload = action({
  args: {
    schema: v.string(),
  },
  handler: async (ctx, args) => {
    const prompt = `Generate realistic dummy data for the following API schema. Return only valid JSON that matches the schema structure. Use realistic values (real-looking names, emails, addresses, etc.) but make sure they are clearly fake/dummy data.

Schema:
${args.schema}

Requirements:
- Return only the JSON payload, no explanations
- Use realistic but obviously fake data
- Follow the exact structure of the provided schema
- If arrays are present, include 2-3 sample items
- Use proper data types (strings, numbers, booleans, etc.)`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      });

      const generatedPayload = response.choices[0].message.content || "{}";
      
      // Save to database
      const userId = await getAuthUserId(ctx);
      await ctx.runMutation(internal.generator.saveGeneration, {
        userId: userId || undefined,
        schema: args.schema,
        generatedPayload,
      });

      return generatedPayload;
    } catch (error) {
      throw new Error(`Failed to generate payload: ${error}`);
    }
  },
});

export const saveGeneration = internalMutation({
  args: {
    userId: v.optional(v.id("users")),
    schema: v.string(),
    generatedPayload: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("generations", {
      userId: args.userId,
      schema: args.schema,
      generatedPayload: args.generatedPayload,
      timestamp: Date.now(),
    });
  },
});

export const getRecentGenerations = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    
    return await ctx.db
      .query("generations")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(10);
  },
});
