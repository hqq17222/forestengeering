"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { login } from "@/lib/api";
import { setSession } from "@/lib/auth";

export default function LoginPage() {
  const [email, setEmail] = useState("member@local");
  const [password, setPassword] = useState("member123");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const data = await login({ email, password });
      setSession(data.access_token, data.user);
      setMessage(`登录成功：${data.user.username}（${data.user.role}）`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "登录失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold">登录</h1>
        <p className="mt-2 text-sm text-slate-600">登录后可按角色进行留言或编辑内容。</p>

        <form className="mt-5 space-y-3" onSubmit={onSubmit}>
          <div>
            <label className="text-sm">邮箱</label>
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm">密码</label>
            <input
              type="password"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-emerald-600 px-3 py-2 text-white disabled:opacity-60"
          >
            {loading ? "登录中..." : "登录"}
          </button>
        </form>

        {message && <p className="mt-3 text-sm text-blue-700">{message}</p>}

        <div className="mt-5 flex justify-between text-sm">
          <Link className="text-blue-700" href="/register">去注册</Link>
          <Link className="text-blue-700" href="/">返回首页</Link>
        </div>
      </div>
    </main>
  );
}
