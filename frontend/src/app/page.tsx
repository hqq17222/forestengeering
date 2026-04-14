"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearSession, getRole, getUser, type Role } from "@/lib/auth";

export default function Home() {
  const [role, setRole] = useState<Role>("guest");
  const [username, setUsername] = useState<string>("");

  useEffect(() => {
    const user = getUser();
    setRole(getRole());
    setUsername(user?.username || "游客");
  }, []);

  function handleLogout() {
    clearSession();
    setRole("guest");
    setUsername("游客");
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-3xl font-bold">森林工程专论网站（Next.js 本机预览）</h1>
        <p className="mt-2 text-sm text-slate-600">当前身份：{username}（{role}）</p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-semibold">课程功能</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
              <li>游客：只浏览课程内容</li>
              <li>注册用户：浏览 + 留言</li>
              <li>管理员/辅导员：可编辑课程内容</li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-semibold">快速入口</h2>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              <Link className="rounded-md bg-blue-600 px-3 py-2 text-white" href="/modules">浏览课程内容</Link>
              <Link className="rounded-md bg-emerald-600 px-3 py-2 text-white" href="/login">登录</Link>
              <Link className="rounded-md bg-amber-600 px-3 py-2 text-white" href="/register">注册</Link>
              <Link className="rounded-md bg-indigo-600 px-3 py-2 text-white" href="/dashboard">编辑面板</Link>
              <button className="rounded-md bg-slate-700 px-3 py-2 text-white" onClick={handleLogout}>退出登录</button>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          <p>内置测试账号：</p>
          <p className="mt-2">admin@local / admin123</p>
          <p>instructor@local / instructor123</p>
          <p>member@local / member123</p>
        </div>
      </div>
    </main>
  );
}
