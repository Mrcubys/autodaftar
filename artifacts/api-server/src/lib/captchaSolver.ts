import Anthropic from "@anthropic-ai/sdk";
import { logger } from "./logger";

const client = new Anthropic({
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY ?? "dummy",
});

export async function solveCaptcha(imageBase64: string, mimeType: string = "image/png"): Promise<string> {
  try {
    logger.info("Solving captcha with AI vision");
    const response = await client.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 100,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mimeType as "image/png" | "image/jpeg" | "image/gif" | "image/webp",
                data: imageBase64,
              },
            },
            {
              type: "text",
              text: "This is a CAPTCHA image. Please read the numbers or text shown in this image and respond with ONLY the characters/numbers you see, nothing else. No explanations, just the captcha text.",
            },
          ],
        },
      ],
    });

    const text = response.content[0];
    if (text.type === "text") {
      const captchaText = text.text.trim().replace(/\s+/g, "");
      logger.info({ captchaText }, "Captcha solved");
      return captchaText;
    }
    throw new Error("No text response from AI");
  } catch (err) {
    logger.error({ err }, "Failed to solve captcha");
    throw err;
  }
}
