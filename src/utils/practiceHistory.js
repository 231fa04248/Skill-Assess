const PRACTICE_STORAGE_KEY = "practiceAttempts";

export const getPracticeAttempts = () => {
  try {
    const raw = localStorage.getItem(PRACTICE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const savePracticeAttempt = (attempt) => {
  const existing = getPracticeAttempts().filter((item) => item?.id !== attempt.id);
  const nextAttempts = [attempt, ...existing].slice(0, 25);
  localStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(nextAttempts));
  return nextAttempts;
};
