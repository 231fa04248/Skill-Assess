const TOKEN_KEY = "token";
const USER_KEY = "authUser";

export const getToken = () => localStorage.getItem(TOKEN_KEY) || "";

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getStoredRole = () => getStoredUser()?.role || localStorage.getItem("role") || "";

export const saveSession = ({ token, user }) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem("role", user.role);
  localStorage.setItem("userEmail", user.email);
};

export const bootstrapSessionFromLaunchUrl = () => {
  if (typeof window === "undefined") {
    return false;
  }

  const hash = window.location.hash || "";
  const queryIndex = hash.indexOf("?");

  if (queryIndex === -1) {
    return false;
  }

  const hashPath = hash.slice(0, queryIndex);
  const params = new URLSearchParams(hash.slice(queryIndex + 1));
  const token = params.get("token") || "";
  const email = params.get("email") || "";
  const role = params.get("role") || "";
  const name = params.get("name") || "";

  if (!token || !email || !role) {
    return false;
  }

  saveSession({
    token,
    user: {
      name: name || email,
      email,
      role,
    },
  });

  params.delete("token");
  params.delete("email");
  params.delete("role");
  params.delete("name");

  const remainingQuery = params.toString();
  const nextHash = `${hashPath}${remainingQuery ? `?${remainingQuery}` : ""}`;
  window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${nextHash}`);

  return true;
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem("role");
  localStorage.removeItem("userEmail");
  localStorage.removeItem("currentExam");
};

export const isAuthenticated = () => Boolean(getToken());
