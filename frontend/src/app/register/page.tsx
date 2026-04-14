"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { register } from "@/lib/api";

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const data = await register({ username, email, password });
      setMessage(data.message === "registered" ? "注册成功，请去登录" : data.message);
      setUsername("");
      setEmail("");
      setPassword("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "注册失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold">注册</h1>
        <p className="mt-2 text-sm text-slate-600">默认注册为普通用户（member）。</p>

        <form className="mt-5 space-y-3" onSubmit={onSubmit}>
          <div>
            <label className="text-sm">用户名</label>
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-sm">邮箱</label>
            <input
              type="email"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-sm">密码</label>
            <input
              type="password"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-amber-600 px-3 py-2 text-white disabled:opacity-60"
          >
            {loading ? "注册中..." : "注册"}
          </button>
        </form>

        {message && <p className="mt-3 text-sm text-blue-700">{message}</p>}

        <div className="mt-5 flex justify-between text-sm">
          <Link className="text-blue-700" href="/login">去登录</Link>
          <Link className="text-blue-700" href="/">返回首页</Link>
        </div>
      </div>
    </main>
  );
}
