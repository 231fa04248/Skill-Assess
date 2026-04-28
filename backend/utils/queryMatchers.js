const escapeRegExp = (value) => String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeComparableValue = (value) => String(value || "").trim().toLowerCase();

const buildCaseInsensitiveExactRegex = (value) =>
  new RegExp(`^${escapeRegExp(String(value || "").trim())}$`, "i");

module.exports = {
  buildCaseInsensitiveExactRegex,
  normalizeComparableValue,
};
