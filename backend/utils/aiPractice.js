const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const DEFAULT_OPENAI_MODEL = "gpt-4.1-mini";
const DEFAULT_OLLAMA_BASE_URL = "http://127.0.0.1:11434";

const PRACTICE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "topicTitle",
    "difficulty",
    "estimatedMinutes",
    "overview",
    "studyGuide",
    "keyTakeaways",
    "practiceQuestions",
  ],
  properties: {
    topicTitle: {
      type: "string",
    },
    difficulty: {
      type: "string",
      enum: ["beginner", "intermediate", "advanced"],
    },
    estimatedMinutes: {
      type: "integer",
      minimum: 5,
      maximum: 45,
    },
    overview: {
      type: "string",
    },
    studyGuide: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["heading", "content"],
        properties: {
          heading: {
            type: "string",
          },
          content: {
            type: "string",
          },
        },
      },
    },
    keyTakeaways: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "string",
      },
    },
    practiceQuestions: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "question", "options", "answerIndex", "explanation"],
        properties: {
          id: {
            type: "string",
          },
          question: {
            type: "string",
          },
          options: {
            type: "array",
            minItems: 4,
            maxItems: 4,
            items: {
              type: "string",
            },
          },
          answerIndex: {
            type: "integer",
            minimum: 0,
            maximum: 3,
          },
          explanation: {
            type: "string",
          },
        },
      },
    },
  },
};

const PRACTICE_INSTRUCTIONS = `
You are an AI study coach built into an online exam portal.
Create a practice-only learning pack for the student's requested topic.

Return JSON that matches the provided schema exactly.

Rules:
- Keep the explanation accurate, student-friendly, and easy to revise from.
- Stay focused on the requested topic.
- Write an overview plus 3 to 5 study guide sections.
- Keep the total study guide detailed but concise, usually around 450 to 750 words.
- End with 3 to 5 multiple-choice practice questions.
- Each question must have exactly 4 options and one correct answer.
- The quiz is practice only, not an official exam.
- Avoid markdown, code fences, or extra commentary outside the JSON.
`.trim();

const getAiProvider = () => String(process.env.AI_PROVIDER || "ollama").trim().toLowerCase();

const getOpenAiKey = () => String(process.env.OPENAI_API_KEY || "").trim();

const getOpenAiModel = () => String(process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL).trim();

const getOllamaBaseUrl = () =>
  String(process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_BASE_URL)
    .trim()
    .replace(/\/+$/, "");

const getConfiguredOllamaModel = () => String(process.env.OLLAMA_MODEL || "").trim();

const parseStructuredJson = (content) => {
  const text = String(content || "").trim();

  if (!text) {
    throw new Error("The AI did not return any study content. Please try again.");
  }

  try {
    return JSON.parse(text);
  } catch {}

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1));
    } catch {}
  }

  throw new Error("The AI response could not be read as structured practice content.");
};

const normalizePracticeSession = (rawSession, fallbackTopic) => {
  const studyGuide = Array.isArray(rawSession.studyGuide) ? rawSession.studyGuide : [];
  const keyTakeaways = Array.isArray(rawSession.keyTakeaways) ? rawSession.keyTakeaways : [];
  const practiceQuestions = Array.isArray(rawSession.practiceQuestions)
    ? rawSession.practiceQuestions
    : [];

  if (!studyGuide.length || !practiceQuestions.length) {
    throw new Error("The AI response was incomplete. Please try again.");
  }

  return {
    topicTitle: String(rawSession.topicTitle || fallbackTopic).trim(),
    difficulty: String(rawSession.difficulty || "intermediate").trim(),
    estimatedMinutes: Number(rawSession.estimatedMinutes) || 10,
    overview: String(rawSession.overview || "").trim(),
    studyGuide: studyGuide.map((section, index) => ({
      heading: String(section?.heading || `Section ${index + 1}`).trim(),
      content: String(section?.content || "").trim(),
    })),
    keyTakeaways: keyTakeaways.map((point) => String(point || "").trim()).filter(Boolean),
    practiceQuestions: practiceQuestions.map((question, index) => ({
      id: String(question?.id || `q-${index + 1}`),
      question: String(question?.question || "").trim(),
      options: Array.isArray(question?.options)
        ? question.options.map((option) => String(option || "").trim()).filter(Boolean).slice(0, 4)
        : [],
      answerIndex: Number(question?.answerIndex),
      explanation: String(question?.explanation || "").trim(),
    })),
  };
};

const validatePracticeSession = (session, topic) => {
  const normalizedSession = normalizePracticeSession(session, topic);
  const invalidQuestion = normalizedSession.practiceQuestions.find(
    (question) =>
      !question.question ||
      question.options.length !== 4 ||
      Number.isNaN(question.answerIndex) ||
      question.answerIndex < 0 ||
      question.answerIndex > 3
  );

  if (invalidQuestion) {
    throw new Error("The AI generated an invalid practice quiz. Please try again.");
  }

  return normalizedSession;
};

const extractOpenAiText = (payload) => {
  if (typeof payload?.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }

  const outputItems = Array.isArray(payload?.output) ? payload.output : [];
  const textParts = [];

  outputItems.forEach((item) => {
    if (!Array.isArray(item?.content)) {
      return;
    }

    item.content.forEach((part) => {
      if (part?.type === "output_text" && typeof part.text === "string") {
        textParts.push(part.text);
      }
    });
  });

  return textParts.join("\n").trim();
};

const extractOpenAiRefusal = (payload) => {
  const outputItems = Array.isArray(payload?.output) ? payload.output : [];

  for (const item of outputItems) {
    if (!Array.isArray(item?.content)) {
      continue;
    }

    for (const part of item.content) {
      if (part?.type === "refusal" && typeof part.refusal === "string") {
        return part.refusal;
      }
    }
  }

  return "";
};

const listOllamaModels = async () => {
  const response = await fetch(`${getOllamaBaseUrl()}/api/tags`, {
    method: "GET",
  }).catch(() => null);

  if (!response) {
    const unavailableError = new Error(
      "Ollama is not reachable. Start Ollama and make sure it is running on http://127.0.0.1:11434."
    );
    unavailableError.statusCode = 503;
    throw unavailableError;
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const upstreamMessage = payload?.error || payload?.message || "Failed to reach Ollama";
    const apiError = new Error(upstreamMessage);
    apiError.statusCode = response.status;
    throw apiError;
  }

  return Array.isArray(payload?.models) ? payload.models : [];
};

const resolveOllamaModel = async () => {
  const installedModels = await listOllamaModels();
  const configuredModel = getConfiguredOllamaModel();

  if (configuredModel) {
    const exactMatch = installedModels.find(
      (model) => model?.name === configuredModel || model?.model === configuredModel
    );

    if (exactMatch) {
      return exactMatch.name || exactMatch.model;
    }

    const missingModelError = new Error(
      `Ollama is running, but the configured model "${configuredModel}" is not installed. Pull it first or clear OLLAMA_MODEL to use an installed model automatically.`
    );
    missingModelError.statusCode = 503;
    throw missingModelError;
  }

  if (!installedModels.length) {
    const noModelsError = new Error(
      "Ollama is running, but no local models are installed yet. Pull one first, for example: ollama pull gemma3"
    );
    noModelsError.statusCode = 503;
    throw noModelsError;
  }

  return installedModels[0].name || installedModels[0].model;
};

const generateWithOpenAi = async ({ topic, learnerName }) => {
  const apiKey = getOpenAiKey();

  if (!apiKey) {
    const configError = new Error(
      "OpenAI practice is not configured. Add OPENAI_API_KEY or switch AI_PROVIDER to ollama."
    );
    configError.statusCode = 503;
    throw configError;
  }

  const requestBody = {
    model: getOpenAiModel(),
    store: false,
    max_output_tokens: 1800,
    instructions: PRACTICE_INSTRUCTIONS,
    input: [
      {
        role: "user",
        content: `Student: ${learnerName || "Learner"}\nTopic: ${topic}`,
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "practice_session",
        schema: PRACTICE_SCHEMA,
        strict: true,
      },
    },
  };

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const upstreamMessage =
      payload?.error?.message || payload?.message || "OpenAI request failed";
    const apiError = new Error(upstreamMessage);
    apiError.statusCode = response.status;
    throw apiError;
  }

  const refusal = extractOpenAiRefusal(payload);
  if (refusal) {
    const refusalError = new Error(refusal);
    refusalError.statusCode = 400;
    throw refusalError;
  }

  const parsedSession = parseStructuredJson(extractOpenAiText(payload));
  const normalizedSession = validatePracticeSession(parsedSession, topic);

  return {
    sessionId: String(payload.id || `practice-${Date.now()}`),
    generatedAt: new Date().toISOString(),
    provider: "openai",
    model: getOpenAiModel(),
    ...normalizedSession,
  };
};

const generateWithOllama = async ({ topic, learnerName }) => {
  const model = await resolveOllamaModel();

  const requestBody = {
    model,
    stream: false,
    format: PRACTICE_SCHEMA,
    messages: [
      {
        role: "system",
        content: PRACTICE_INSTRUCTIONS,
      },
      {
        role: "user",
        content: `Student: ${learnerName || "Learner"}\nTopic: ${topic}`,
      },
    ],
    options: {
      temperature: 0.2,
    },
  };

  const response = await fetch(`${getOllamaBaseUrl()}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  }).catch(() => null);

  if (!response) {
    const unavailableError = new Error(
      "Ollama is not reachable. Start Ollama and make sure it is running on http://127.0.0.1:11434."
    );
    unavailableError.statusCode = 503;
    throw unavailableError;
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const upstreamMessage = payload?.error || payload?.message || "Ollama request failed";
    const apiError = new Error(upstreamMessage);
    apiError.statusCode = response.status;
    throw apiError;
  }

  const content = payload?.message?.content || "";
  const parsedSession = parseStructuredJson(content);
  const normalizedSession = validatePracticeSession(parsedSession, topic);

  return {
    sessionId: String(payload?.created_at || `practice-${Date.now()}`),
    generatedAt: new Date().toISOString(),
    provider: "ollama",
    model,
    ...normalizedSession,
  };
};

const generatePracticeSession = async ({ topic, learnerName }) => {
  const provider = getAiProvider();

  if (provider === "openai") {
    return generateWithOpenAi({ topic, learnerName });
  }

  if (provider === "ollama") {
    return generateWithOllama({ topic, learnerName });
  }

  const unsupportedProviderError = new Error(
    `Unsupported AI_PROVIDER "${provider}". Use "ollama" or "openai".`
  );
  unsupportedProviderError.statusCode = 500;
  throw unsupportedProviderError;
};

module.exports = {
  generatePracticeSession,
};
