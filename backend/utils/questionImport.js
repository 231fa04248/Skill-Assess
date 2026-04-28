const path = require("path");
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");

const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const DEFAULT_OPENAI_MODEL = "gpt-4.1-mini";
const DEFAULT_OLLAMA_BASE_URL = "http://127.0.0.1:11434";
const MAX_DOCUMENT_CHARACTERS = 60000;

const MCQ_IMPORT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["questions"],
  properties: {
    questions: {
      type: "array",
      minItems: 1,
      maxItems: 100,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["question", "options", "answerIndex"],
        properties: {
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
          marks: {
            type: "number",
            minimum: 0,
          },
          negativeMarks: {
            type: "number",
            minimum: 0,
          },
        },
      },
    },
  },
};

const CODING_IMPORT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["questions"],
  properties: {
    questions: {
      type: "array",
      minItems: 1,
      maxItems: 40,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "description", "sampleCases"],
        properties: {
          title: {
            type: "string",
          },
          description: {
            type: "string",
          },
          inputFormat: {
            type: "string",
          },
          outputFormat: {
            type: "string",
          },
          constraints: {
            type: "string",
          },
          difficulty: {
            type: "string",
            enum: ["easy", "medium", "hard"],
          },
          sampleCases: {
            type: "array",
            minItems: 1,
            maxItems: 5,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["input", "output"],
              properties: {
                input: {
                  type: "string",
                },
                output: {
                  type: "string",
                },
              },
            },
          },
          hiddenCases: {
            type: "array",
            minItems: 1,
            maxItems: 6,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["input", "output"],
              properties: {
                input: {
                  type: "string",
                },
                output: {
                  type: "string",
                },
              },
            },
          },
        },
      },
    },
  },
};

const IMPORT_PROMPTS = {
  mcq: `
You convert source documents into multiple-choice questions for an online exam portal.

Return JSON that matches the provided schema exactly.

Rules:
- Extract as many valid MCQ questions as possible from the source document.
- Keep each question clear and concise.
- Return exactly 4 options per question.
- Use answerIndex for the correct option, zero-based.
- Do not invent brand-new questions that are not present in the source.
- Do not duplicate questions.
- Preserve marks and negative marks only if the source clearly includes them.
- If the source does not clearly specify marks, use 1.
- If the source does not clearly specify negative marks, use 0.25.
- Skip broken or unreadable questions instead of guessing wildly.
- Do not include explanations, markdown, or extra text outside the JSON.
`.trim(),
  coding: `
You convert source documents into programming questions for an online exam portal.

Return JSON that matches the provided schema exactly.

Rules:
- Extract as many valid coding questions as possible from the source document.
- Preserve the original problem statement faithfully.
- Do not invent brand-new problems that are not present in the source.
- Do not duplicate questions.
- Fill inputFormat, outputFormat, and constraints when available.
- Include at least one sample case per question.
- Include hiddenCases when the source provides them.
- If hidden cases are missing but the problem is clear enough, generate 1 to 3 reasonable hidden test cases.
- Use difficulty only when it is clear from the source, otherwise use "medium".
- Skip broken or unreadable questions instead of inventing a completely new problem.
- Do not include markdown, explanations, or extra text outside the JSON.
`.trim(),
};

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
    throw new Error("The uploaded document could not be converted into questions.");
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

  throw new Error("The AI response for question import was not valid JSON.");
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
      "Ollama is running, but no local models are installed yet. Pull one first, for example: ollama pull gemma3:1b"
    );
    noModelsError.statusCode = 503;
    throw noModelsError;
  }

  return installedModels[0].name || installedModels[0].model;
};

const readTextBuffer = (buffer) => buffer.toString("utf8").replace(/^\uFEFF/, "").trim();

const tryParseDirectJsonImport = (content, targetType) => {
  if (!content) return [];

  try {
    const parsed = JSON.parse(content);
    const candidates = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
    return normalizeImportedQuestions(candidates, targetType);
  } catch {
    return [];
  }
};

async function extractDocumentText({ buffer, originalName = "", mimeType = "" }) {
  const extension = path.extname(String(originalName || "")).toLowerCase();

  if (
    extension === ".txt" ||
    extension === ".md" ||
    extension === ".csv" ||
    extension === ".json" ||
    String(mimeType).startsWith("text/")
  ) {
    return readTextBuffer(buffer);
  }

  if (extension === ".docx") {
    const result = await mammoth.extractRawText({ buffer });
    return String(result.value || "").trim();
  }

  if (extension === ".pdf" || mimeType === "application/pdf") {
    const result = await pdfParse(buffer);
    return String(result.text || "").trim();
  }

  const unsupportedError = new Error(
    "Unsupported document type. Upload TXT, MD, CSV, JSON, PDF, or DOCX files."
  );
  unsupportedError.statusCode = 400;
  throw unsupportedError;
}

const buildImportSchema = (targetType) =>
  targetType === "coding" ? CODING_IMPORT_SCHEMA : MCQ_IMPORT_SCHEMA;

const buildImportPrompt = (targetType) =>
  targetType === "coding" ? IMPORT_PROMPTS.coding : IMPORT_PROMPTS.mcq;

const normalizeMcqQuestion = (item) => {
  const question = String(item?.question || item?.title || "").trim();
  const options = Array.isArray(item?.options)
    ? item.options.map((option) => String(option || "").trim()).filter(Boolean)
    : [];

  let answerIndex = Number(item?.answerIndex);
  if (
    (Number.isNaN(answerIndex) || answerIndex < 0 || answerIndex > options.length - 1) &&
    typeof item?.answer === "string"
  ) {
    answerIndex = options.findIndex(
      (option) => option.toLowerCase() === String(item.answer || "").trim().toLowerCase()
    );
  }

  if (!question || options.length < 4 || answerIndex < 0 || answerIndex > 3) {
    return null;
  }

  return {
    type: "mcq",
    question,
    options: options.slice(0, 4),
    answer: options[answerIndex],
    marks: Number(item?.marks) > 0 ? Number(item.marks) : 1,
    negativeMarks: Number(item?.negativeMarks) >= 0 ? Number(item.negativeMarks) : 0.25,
  };
};

const normalizeTestCases = (cases) =>
  (Array.isArray(cases) ? cases : [])
    .map((testCase) => ({
      input: String(testCase?.input || "").trim(),
      output: String(testCase?.output || "").trim(),
    }))
    .filter((testCase) => testCase.input || testCase.output);

const deduplicateImportedQuestions = (questions, targetType) => {
  const seen = new Set();

  return questions.filter((question) => {
    const keySource = targetType === "coding" ? question.title : question.question;
    const key = String(keySource || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
};

const normalizeCodingQuestion = (item) => {
  const title = String(item?.title || item?.question || "").trim();
  const description = String(item?.description || item?.problem || "").trim();
  const sampleCases = normalizeTestCases(item?.sampleCases);
  const hiddenCases = normalizeTestCases(item?.hiddenCases);

  if (!title || !description || !sampleCases.length) {
    return null;
  }

  return {
    type: "coding",
    title,
    description,
    inputFormat: String(item?.inputFormat || "").trim(),
    outputFormat: String(item?.outputFormat || "").trim(),
    constraints: String(item?.constraints || "").trim(),
    difficulty: ["easy", "medium", "hard"].includes(String(item?.difficulty || "").trim().toLowerCase())
      ? String(item.difficulty).trim().toLowerCase()
      : "medium",
    sampleCases,
    hiddenCases: hiddenCases.length ? hiddenCases : sampleCases.slice(0, 2),
  };
};

function normalizeImportedQuestions(items, targetType) {
  const candidates = Array.isArray(items) ? items : [];
  const normalizer = targetType === "coding" ? normalizeCodingQuestion : normalizeMcqQuestion;

  return deduplicateImportedQuestions(
    candidates.map((item) => normalizer(item)).filter(Boolean),
    targetType
  );
}

const stripLeadingQuestionNumber = (line) =>
  String(line || "")
    .replace(/^\s*(?:q(?:uestion)?\s*)?\d+[\].):-]?\s*/i, "")
    .trim();

const parseMcqOptionLine = (line) => {
  const match = String(line || "").match(/^\s*([A-D])[\).:-]?\s+(.+)$/i);
  if (!match) {
    return null;
  }

  return {
    label: match[1].toUpperCase(),
    text: String(match[2] || "").trim(),
  };
};

const parseAnswerToken = (value, options) => {
  const answerToken = String(value || "").trim();
  if (!answerToken) return -1;

  if (/^[A-D]$/i.test(answerToken)) {
    return answerToken.toUpperCase().charCodeAt(0) - 65;
  }

  if (/^[1-4]$/.test(answerToken)) {
    return Number(answerToken) - 1;
  }

  return options.findIndex(
    (option) => option.toLowerCase() === answerToken.toLowerCase()
  );
};

const tryHeuristicMcqImport = (content) => {
  const lines = String(content || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    return [];
  }

  const imported = [];
  let current = {
    questionLines: [],
    options: [],
    answerToken: "",
  };

  const finalizeCurrent = () => {
    const question = current.questionLines.join(" ").trim();
    const options = current.options.map((option) => option.text).filter(Boolean);
    const answerIndex = parseAnswerToken(current.answerToken, options);

    if (question && options.length >= 4 && answerIndex >= 0 && answerIndex <= 3) {
      imported.push({
        type: "mcq",
        question,
        options: options.slice(0, 4),
        answer: options[answerIndex],
        marks: 1,
        negativeMarks: 0.25,
      });
    }

    current = {
      questionLines: [],
      options: [],
      answerToken: "",
    };
  };

  lines.forEach((line) => {
    const answerMatch = line.match(/^(?:answer|correct answer)\s*[:\-]\s*(.+)$/i);
    if (answerMatch) {
      current.answerToken = String(answerMatch[1] || "").trim();
      return;
    }

    const option = parseMcqOptionLine(line);
    if (option) {
      current.options.push(option);
      return;
    }

    if (current.options.length) {
      finalizeCurrent();
    }

    current.questionLines.push(stripLeadingQuestionNumber(line));
  });

  finalizeCurrent();

  return deduplicateImportedQuestions(imported, "mcq");
};

const generateWithOpenAi = async ({ targetType, sourceText }) => {
  const apiKey = getOpenAiKey();

  if (!apiKey) {
    const configError = new Error(
      "OpenAI import is not configured. Add OPENAI_API_KEY or switch AI_PROVIDER to ollama."
    );
    configError.statusCode = 503;
    throw configError;
  }

  const requestBody = {
    model: getOpenAiModel(),
    store: false,
    max_output_tokens: 5000,
    instructions: buildImportPrompt(targetType),
    input: [
      {
        role: "user",
        content: sourceText,
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: `${targetType}_question_import`,
        schema: buildImportSchema(targetType),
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

  const parsed = parseStructuredJson(extractOpenAiText(payload));

  return {
    provider: "openai",
    model: getOpenAiModel(),
    questions: normalizeImportedQuestions(parsed?.questions, targetType),
  };
};

const generateWithOllama = async ({ targetType, sourceText }) => {
  const model = await resolveOllamaModel();

  const requestBody = {
    model,
    stream: false,
    format: buildImportSchema(targetType),
    messages: [
      {
        role: "system",
        content: buildImportPrompt(targetType),
      },
      {
        role: "user",
        content: sourceText,
      },
    ],
    options: {
      temperature: 0.15,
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

  const parsed = parseStructuredJson(payload?.message?.content || "");

  return {
    provider: "ollama",
    model,
    questions: normalizeImportedQuestions(parsed?.questions, targetType),
  };
};

async function generateImportedQuestions({ targetType, sourceText }) {
  const provider = getAiProvider();

  if (provider === "openai") {
    return generateWithOpenAi({ targetType, sourceText });
  }

  if (provider === "ollama") {
    return generateWithOllama({ targetType, sourceText });
  }

  const unsupportedProviderError = new Error(
    `Unsupported AI_PROVIDER "${provider}". Use "ollama" or "openai".`
  );
  unsupportedProviderError.statusCode = 500;
  throw unsupportedProviderError;
}

async function importQuestionsFromDocument({ file, targetType }) {
  if (!file?.buffer?.length) {
    const fileError = new Error("Upload a document file first.");
    fileError.statusCode = 400;
    throw fileError;
  }

  if (!["mcq", "coding"].includes(targetType)) {
    const typeError = new Error('targetType must be either "mcq" or "coding".');
    typeError.statusCode = 400;
    throw typeError;
  }

  const extractedText = await extractDocumentText({
    buffer: file.buffer,
    originalName: file.originalname,
    mimeType: file.mimetype,
  });

  if (!extractedText) {
    const emptyError = new Error("Could not read any text from the uploaded document.");
    emptyError.statusCode = 400;
    throw emptyError;
  }

  const directJsonQuestions =
    path.extname(String(file.originalname || "")).toLowerCase() === ".json"
      ? tryParseDirectJsonImport(extractedText, targetType)
      : [];

  if (directJsonQuestions.length) {
    return {
      provider: "direct-json",
      model: "n/a",
      sourcePreview: extractedText.slice(0, 300),
      questions: directJsonQuestions,
    };
  }

  const heuristicMcqQuestions = targetType === "mcq" ? tryHeuristicMcqImport(extractedText) : [];

  if (heuristicMcqQuestions.length) {
    return {
      provider: "heuristic-parser",
      model: "n/a",
      sourcePreview: extractedText.slice(0, 300),
      questions: heuristicMcqQuestions,
    };
  }

  const sourceText = extractedText.length > MAX_DOCUMENT_CHARACTERS
    ? extractedText.slice(0, MAX_DOCUMENT_CHARACTERS)
    : extractedText;

  const result = await generateImportedQuestions({
    targetType,
    sourceText: [
      `Document name: ${file.originalname || "uploaded-document"}`,
      `Question type to extract: ${targetType}`,
      "Source document text:",
      sourceText,
    ].join("\n\n"),
  });

  if (!result.questions.length) {
    const importError = new Error(
      "No valid questions could be extracted from that document. Try a clearer file or use PDF/DOCX/TXT with readable text."
    );
    importError.statusCode = 422;
    throw importError;
  }

  return {
    ...result,
    sourcePreview: extractedText.slice(0, 300),
  };
}

module.exports = {
  importQuestionsFromDocument,
};
