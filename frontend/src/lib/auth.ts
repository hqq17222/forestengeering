export type Role = "admin" | "instructor" | "member" | "guest";

export interface SessionUser {
  id: number;
  username: string;
  email: string;
  role: Exclude<Role, "guest">;
}

const TOKEN_KEY = "forest_token";
const USER_KEY = "forest_user";

export function setSession(token: string, user: SessionUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function getUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function getRole(): Role {
  const user = getUser();
  return user?.role || "guest";
}

export function canEditContent(role: Role): boolean {
  return role === "admin" || role === "instructor";
}

export function canComment(role: Role): boolean {
  return role === "admin" || role === "instructor" || role === "member";
}
