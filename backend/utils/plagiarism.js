const RESERVED_TOKENS = new Set([
  "and",
  "as",
  "async",
  "await",
  "bool",
  "break",
  "case",
  "catch",
  "char",
  "class",
  "const",
  "continue",
  "default",
  "def",
  "do",
  "double",
  "else",
  "enum",
  "extends",
  "false",
  "final",
  "finally",
  "float",
  "for",
  "function",
  "if",
  "import",
  "in",
  "int",
  "interface",
  "let",
  "long",
  "main",
  "new",
  "not",
  "null",
  "or",
  "package",
  "private",
  "protected",
  "public",
  "return",
  "short",
  "static",
  "string",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "var",
  "void",
  "while",
]);

const IDENTIFIER_PATTERN = /^[a-z_][a-z0-9_]*$/i;
const NUMBER_PATTERN = /^\d+(\.\d+)?$/;
const TOKEN_PATTERN = /[A-Za-z_]\w*|\d+(?:\.\d+)?|==|!=|<=|>=|&&|\|\||=>|[{}()[\];,.:+\-*/%<>=!]/g;

const normalizeCode = (code = "") => {
  let content = String(code || "").replace(/\r\n/g, "\n");

  content = content
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/.*$/gm, " ")
    .replace(/^\s*#.*$/gm, " ")
    .replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, " STR ");

  const rawTokens = content.match(TOKEN_PATTERN) || [];

  return rawTokens.map((token) => {
    const lowered = token.toLowerCase();

    if (NUMBER_PATTERN.test(lowered)) {
      return "NUM";
    }

    if (IDENTIFIER_PATTERN.test(lowered) && !RESERVED_TOKENS.has(lowered)) {
      return "ID";
    }

    return lowered;
  });
};

const createShingles = (tokens) => {
  if (!tokens.length) return new Set();

  const size = tokens.length < 6 ? 2 : 3;
  if (tokens.length <= size) {
    return new Set([tokens.join(" ")]);
  }

  const shingles = new Set();
  for (let index = 0; index <= tokens.length - size; index += 1) {
    shingles.add(tokens.slice(index, index + size).join(" "));
  }

  return shingles;
};

const jaccardSimilarity = (left, right) => {
  if (!left.size && !right.size) return 1;
  if (!left.size || !right.size) return 0;

  let intersection = 0;
  left.forEach((item) => {
    if (right.has(item)) {
      intersection += 1;
    }
  });

  const union = new Set([...left, ...right]).size;
  return union ? intersection / union : 0;
};

const compareCode = (leftCode = "", rightCode = "") => {
  const leftTokens = normalizeCode(leftCode);
  const rightTokens = normalizeCode(rightCode);

  if (!leftTokens.length || !rightTokens.length) {
    return 0;
  }

  const leftNormalized = leftTokens.join(" ");
  const rightNormalized = rightTokens.join(" ");
  if (leftNormalized === rightNormalized) {
    return 1;
  }

  const similarity = jaccardSimilarity(createShingles(leftTokens), createShingles(rightTokens));
  return Number(similarity.toFixed(2));
};

const pickLatestAttemptsPerStudent = (results = []) => {
  const latestByEmail = new Map();

  results.forEach((result) => {
    const email = String(result.email || "").toLowerCase();
    if (!email) return;

    const existing = latestByEmail.get(email);
    if (!existing || new Date(result.submittedAt || 0) > new Date(existing.submittedAt || 0)) {
      latestByEmail.set(email, result);
    }
  });

  return [...latestByEmail.values()];
};

const analyzePlagiarismMatches = (results = [], options = {}) => {
  const { threshold = 0.72, limit = 12 } = options;
  const attempts = pickLatestAttemptsPerStudent(results);
  const matches = [];

  for (let leftIndex = 0; leftIndex < attempts.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < attempts.length; rightIndex += 1) {
      const leftAttempt = attempts[leftIndex];
      const rightAttempt = attempts[rightIndex];
      const leftSubmissions = Array.isArray(leftAttempt.codingSubmissions) ? leftAttempt.codingSubmissions : [];
      const rightSubmissions = Array.isArray(rightAttempt.codingSubmissions) ? rightAttempt.codingSubmissions : [];

      if (!leftSubmissions.length || !rightSubmissions.length) {
        continue;
      }

      const rightByQuestion = new Map(
        rightSubmissions.map((submission) => [
          submission.questionId || submission.title || `${submission.language}-${submission.code?.length || 0}`,
          submission,
        ])
      );

      const questionBreakdown = [];

      leftSubmissions.forEach((submission) => {
        const key = submission.questionId || submission.title || `${submission.language}-${submission.code?.length || 0}`;
        const matchingSubmission = rightByQuestion.get(key);

        if (!matchingSubmission) return;
        if (!submission.code || !matchingSubmission.code) return;
        if (submission.language && matchingSubmission.language && submission.language !== matchingSubmission.language) {
          return;
        }

        const similarity = compareCode(submission.code, matchingSubmission.code);
        if (similarity < 0.45) return;

        questionBreakdown.push({
          questionId: submission.questionId || matchingSubmission.questionId || "",
          title: submission.title || matchingSubmission.title || "Coding Question",
          language: submission.language || matchingSubmission.language || "unknown",
          similarity,
        });
      });

      if (!questionBreakdown.length) {
        continue;
      }

      const highestQuestionSimilarity = Math.max(...questionBreakdown.map((item) => item.similarity));
      const averageQuestionSimilarity =
        questionBreakdown.reduce((total, item) => total + item.similarity, 0) / questionBreakdown.length;
      const similarity = Number(((averageQuestionSimilarity * 0.65) + (highestQuestionSimilarity * 0.35)).toFixed(2));

      matches.push({
        leftResultId: leftAttempt._id?.toString?.() || "",
        rightResultId: rightAttempt._id?.toString?.() || "",
        studentA: {
          email: leftAttempt.email,
          score: leftAttempt.score,
          riskScore: leftAttempt.proctoringSummary?.riskScore || 0,
        },
        studentB: {
          email: rightAttempt.email,
          score: rightAttempt.score,
          riskScore: rightAttempt.proctoringSummary?.riskScore || 0,
        },
        similarity,
        highestQuestionSimilarity,
        sharedQuestions: questionBreakdown.length,
        flagged: similarity >= threshold || highestQuestionSimilarity >= 0.82,
        questionBreakdown: questionBreakdown.sort((left, right) => right.similarity - left.similarity),
      });
    }
  }

  return matches
    .sort((left, right) => right.similarity - left.similarity)
    .slice(0, limit);
};

module.exports = {
  analyzePlagiarismMatches,
};
