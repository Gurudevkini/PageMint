const openRouterUrl = "https://openrouter.ai/api/v1/chat/completions";
const model = "deepseek/deepseek-chat";
const DEFAULT_TIMEOUT_MS = Number(process.env.OPENROUTER_TIMEOUT_MS) || 90000;

export class AiServiceError extends Error {
    constructor(message, statusCode = 502) {
        super(message);
        this.name = "AiServiceError";
        this.statusCode = statusCode;
    }
}

export const generateResponse = async (prompt, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) => {
    if (!process.env.OPENROUTER_API_KEY) {
        throw new AiServiceError("AI service is not configured", 500);
    }

    let res;
    try {
        res = await fetch(openRouterUrl, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model,
                messages: [
                    { role: "system", content: "You must return ONLY valid raw JSON." },
                    { role: "user", content: prompt },
                ],
                temperature: 0.2,
            }),
            signal: AbortSignal.timeout(timeoutMs),
        });
    } catch (error) {
        if (error?.name === "TimeoutError" || error?.name === "AbortError") {
            throw new AiServiceError("AI generation timed out. Please try again.", 504);
        }
        throw new AiServiceError("Failed to reach AI provider. Please try again.", 502);
    }

    if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error(`[OpenRouter Error] status=${res.status}`, errText.slice(0, 300));
        if (res.status === 429) {
            throw new AiServiceError("AI rate limit exceeded. Please try again shortly.", 429);
        }
        if (res.status >= 500) {
            throw new AiServiceError("AI provider is temporarily unavailable. Please try again.", 502);
        }
        throw new AiServiceError("AI provider rejected the request.", 502);
    }

    let data;
    try {
        data = await res.json();
    } catch {
        throw new AiServiceError("AI provider returned malformed response JSON.", 502);
    }

    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
        throw new AiServiceError("AI provider returned an empty response.", 502);
    }

    return content;
};
