const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

type HttpMethod = "GET" | "POST";

async function request<T>(path: string, method: HttpMethod = "GET", body?: unknown, token?: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { detail?: string }).detail || "Request failed");
  }

  return data as T;
}

export type Role = "admin" | "instructor" | "member";

export interface UserInfo {
  id: number;
  username: string;
  email: string;
  role: Role;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: UserInfo;
}

export interface ContentItem {
  id: number;
  module_key: string;
  title: string;
  body_text: string;
  updated_at: number;
}

export interface CommentItem {
  id: number;
  body: string;
  created_at: number;
  username: string;
}

export async function register(payload: { username: string; email: string; password: string }) {
  return request<{ message: string }>("/auth/register", "POST", payload);
}

export async function login(payload: { email: string; password: string }) {
  return request<LoginResponse>("/auth/login", "POST", payload);
}

export async function getContent() {
  return request<{ items: ContentItem[] }>("/content");
}

export async function createContent(
  payload: { module_key: string; title: string; body_text: string },
  token: string
) {
  return request<{ message: string }>("/content", "POST", payload, token);
}

export async function createComment(payload: { content_item_id: number; body: string }, token: string) {
  return request<{ message: string }>("/comments", "POST", payload, token);
}

export async function getComments(contentItemId: number) {
  return request<{ items: CommentItem[] }>(`/comments?content_item_id=${contentItemId}`);
}
