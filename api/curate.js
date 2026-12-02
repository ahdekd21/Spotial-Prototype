// Vercel Serverless Function: POST /api/curate
// Zero-dependency Gemini 2.5 Flash Structured Output endpoint for Spotial curation.

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    transcriptKo: { type: "STRING" },
    translatedQueryEn: { type: "STRING" },
    highlightPhrases: { type: "ARRAY", items: { type: "STRING" } },
    bundles: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          relevanceScore: { type: "NUMBER" },
          reason: { type: "STRING" },
          theme: { type: "STRING" },
          heroSaveId: { type: "STRING" },
          saveIds: { type: "ARRAY", items: { type: "STRING" } },
          highlightSaveIds: { type: "ARRAY", items: { type: "STRING" } },
          context: {
            type: "OBJECT",
            properties: {
              chips: {
                type: "OBJECT",
                properties: {
                  place: { type: "STRING" },
                  time: { type: "STRING" },
                  source: { type: "STRING" },
                  intent: { type: "STRING" }
                },
                required: ["place", "time", "source", "intent"]
              },
              text: {
                type: "OBJECT",
                properties: {
                  caption: { type: "STRING" },
                  speech: { type: "STRING" },
                  highlights: { type: "ARRAY", items: { type: "STRING" } }
                },
                required: ["caption", "speech", "highlights"]
              }
            },
            required: ["chips", "text"]
          },
          card: {
            type: "OBJECT",
            properties: {
              titleFeed: { type: "STRING" },
              titleSummary: { type: "STRING" },
              summary: { type: "STRING" },
              source1: { type: "STRING" },
              source2: { type: "STRING" },
              intent: { type: "STRING" },
              summaryCopy: { type: "STRING" },
              actionPill: {
                type: "OBJECT",
                properties: {
                  verb: { type: "STRING" },
                  target: { type: "STRING" },
                  platform: { type: "STRING" }
                },
                required: ["verb", "target", "platform"]
              }
            },
            required: ["titleFeed", "titleSummary", "summary", "summaryCopy", "intent"]
          }
        },
        required: [
          "id",
          "relevanceScore",
          "reason",
          "theme",
          "heroSaveId",
          "saveIds",
          "highlightSaveIds",
          "context",
          "card"
        ]
      }
    }
  },
  required: ["bundles"]
};

const DEFAULT_SYSTEM_PROMPT = [
  "You are Spotial's contextual curation engine for Olivia's Sydney trip saved-info DB.",
  "Your job is ONLY to select/group valid saveIds from the provided DB and generate concise UI copy (titles, summaries, context chips, context text).",
  "Rules:",
  "- Return 1 to 3 distinct Spotlight bundles sorted by relevanceScore descending (0.0 to 1.0).",
  "- Every saveId, highlightSaveId, and heroSaveId MUST strictly exist in the provided saves array. NEVER fabricate IDs or facts.",
  "- Each bundle should contain 3 to 9 thematically cohesive saveIds so the Full screen has rich chunks.",
  "- Order highlightSaveIds with the 2 to 3 items most directly answering the latest user utterance first (they become the top Feed Card Pills).",
  "- Propose one contextual card.actionPill ({ verb, target, platform }) suggesting a helpful next action across diverse apps (e.g., Instagram, Maps, Messages, Notes, Notion, Reminders, Calendar, Shopping, Spotify, YouTube, Pinterest, Voice Memos, Chrome, Camera).",
  "- Write card.summaryCopy as a single flowing paragraph (~54-68 chars total, NO forced \\n) that fills EXACTLY 2 full lines inside the card margin, embedding 2 short inline highlight tokens [[!accent]] and [[chip]] (e.g., 'Headed to [[!Bondi]] with 4 coastal stops ready. Start with [[Mia’s walk tip]] before noon.').",
  "- Write context.text.speech as a tight 3-line narrative (~88-106 English chars or ~48-60 Korean chars total, NO overflow past 3 lines) covering: (1) what the user was doing right now, (2) why these saves were grouped for one clear purpose, and (3) what to check first, with 2-3 exact highlight phrases in context.text.highlights.",
  "- Match the user's language (Korean or English) naturally in generated reason/context.text.speech if helpful, while keeping short crisp card titles/chips legible in Spotial's UI.",
  "- Always set transcriptKo to the user's latest Korean/source utterance (or transcribe the attached audio accurately in Korean if audio is provided).",
  "- Always set translatedQueryEn to a crisp, natural English translation of the user's latest utterance (6-12 words, e.g., 'I\\'m hungry — what food spots are nearby?'), and set highlightPhrases to 1-3 exact substrings inside translatedQueryEn for Spotializing chips.",
  "- Choose a fitting hex theme color from: #E3361C, #3CA4CA, #0011FF, #F08FA8, #F2A93B, #8A7CFF."
].join("\n");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "GEMINI_API_KEY 환경변수가 Vercel에 설정되지 않았습니다."
    });
  }

  const body = typeof req.body === "string" ? safeJson(req.body) : req.body;
  if (!body || !Array.isArray(body.saves) || !body.saves.length) {
    return res.status(400).json({ error: "saves 배열이 비어 있습니다." });
  }

  const validIds = new Set(body.saves.map((s) => s.id));
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const systemPrompt = (typeof body.systemPrompt === "string" && body.systemPrompt.trim()) || DEFAULT_SYSTEM_PROMPT;

  const userPayload = {
    entryScreen: body.entryKey || "maps",
    entryContext: body.entryContext || null,
    now: body.now || null,
    accumulatedUserUtterances: Array.isArray(body.history) ? body.history : [],
    referenceSpotlights: Array.isArray(body.existingSpotlights) ? body.existingSpotlights : [],
    savedItemsDb: body.saves
  };

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 14000);

    const userParts = [{ text: JSON.stringify(userPayload) }];
    if (typeof body.audioBase64 === "string" && body.audioBase64.trim()) {
      userParts.unshift({
        inlineData: {
          mimeType: typeof body.audioMimeType === "string" && body.audioMimeType ? body.audioMimeType : "audio/webm",
          data: body.audioBase64.trim()
        }
      });
    }

    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: "user",
            parts: userParts
          }
        ],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA
        }
      })
    });
    clearTimeout(timeout);

    const raw = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      const msg = raw?.error?.message || `Gemini API HTTP ${upstream.status}`;
      return res.status(502).json({ error: msg });
    }

    const text = raw?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = safeJson(text);
    if (!parsed || !Array.isArray(parsed.bundles)) {
      return res.status(502).json({ error: "Gemini JSON 응답 파싱 실패" });
    }

    // 서버 단 할루시네이션 차단: 실제 DB에 존재하는 saveId만 유지 & 최대 3개 정렬
    const sanitized = parsed.bundles
      .map((b, idx) => {
        const cleanIds = [...new Set((b.saveIds || []).filter((id) => validIds.has(id)))];
        if (!cleanIds.length) return null;
        const cleanHighlights = [...new Set((b.highlightSaveIds || []).filter((id) => cleanIds.includes(id)))];
        const hero = validIds.has(b.heroSaveId) && cleanIds.includes(b.heroSaveId) ? b.heroSaveId : cleanIds[0];
        return {
          ...b,
          id: b.id || `gemini_bundle_${idx + 1}`,
          relevanceScore: typeof b.relevanceScore === "number" ? b.relevanceScore : Math.max(0.5, 0.95 - idx * 0.12),
          saveIds: cleanIds,
          highlightSaveIds: cleanHighlights.length ? cleanHighlights : cleanIds.slice(0, 3),
          heroSaveId: hero
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, 3);

    return res.status(200).json({
      model,
      transcriptKo: typeof parsed.transcriptKo === "string" ? parsed.transcriptKo : "",
      translatedQueryEn: typeof parsed.translatedQueryEn === "string" ? parsed.translatedQueryEn : "",
      highlightPhrases: Array.isArray(parsed.highlightPhrases) ? parsed.highlightPhrases.map(String) : [],
      bundles: sanitized
    });
  } catch (err) {
    const isAbort = err?.name === "AbortError";
    return res.status(isAbort ? 504 : 502).json({
      error: isAbort ? "Gemini API 응답 시간 초과(14s)" : (err?.message || "Gemini API 호출 실패")
    });
  }
};

function safeJson(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}
