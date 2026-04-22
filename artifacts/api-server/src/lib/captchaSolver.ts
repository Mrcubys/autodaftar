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
      max_tokens: 20,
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
              text: "This is a CAPTCHA image containing ONLY numbers (digits). Look very carefully at each digit. Respond with ONLY the exact digits you see in the image from left to right, with NO spaces, NO letters, NO punctuation, NO explanation. Just the number sequence.",
            },
          ],
        },
      ],
    });

    const text = response.content[0];
    if (text.type === "text") {
      // Strip everything except digits and letters (in case of alphanumeric captcha)
      const captchaText = text.text.trim().replace(/\s+/g, "").replace(/[^a-zA-Z0-9]/g, "");
      logger.info({ captchaText }, "Captcha solved");
      return captchaText;
    }
    throw new Error("No text response from AI");
  } catch (err) {
    logger.error({ err }, "Failed to solve captcha");
    throw err;
  }
}
