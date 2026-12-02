const extractJson = async (text) => {
    if (typeof text !== "string" || !text.trim()) {
        return null;
    }

    const cleaned = text
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    const firstBrace = cleaned.indexOf("{");
    const closeBrace = cleaned.lastIndexOf("}");
    if (firstBrace === -1 || closeBrace === -1 || closeBrace < firstBrace) {
        return null;
    }

    const jsonString = cleaned.slice(firstBrace, closeBrace + 1);
    try {
        const parsed = JSON.parse(jsonString);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
};

export default extractJson;
