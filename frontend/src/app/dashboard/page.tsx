"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { createContent } from "@/lib/api";
import { canEditContent, getRole, getToken, type Role } from "@/lib/auth";

export default function DashboardPage() {
  const [role, setRole] = useState<Role>("guest");
  const [moduleKey, setModuleKey] = useState("module-1");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setRole(getRole());
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEditContent(role)) {
      setMessage("当前账号没有编辑权限，请使用 admin 或 instructor 登录。");
      return;
    }

    try {
      const token = getToken();
      await createContent({ module_key: moduleKey, title, body_text: body }, token);
      setTitle("");
      setBody("");
      setMessage("发布成功");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "发布失败");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">课程内容编辑面板</h1>
          <div className="flex gap-3 text-sm">
            <Link className="text-blue-700" href="/">首页</Link>
            <Link className="text-blue-700" href="/modules">课程内容</Link>
          </div>
        </div>

        <p className="mb-3 text-sm text-slate-600">当前角色：{role}</p>
        {message && <p className="mb-3 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-700">{message}</p>}

        <form className="space-y-3" onSubmit={onSubmit}>
          <div>
            <label className="text-sm">模块 key</label>
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={moduleKey}
              onChange={(e) => setModuleKey(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm">标题</label>
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm">正文</label>
            <textarea
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
          <button className="rounded-md bg-indigo-600 px-4 py-2 text-white" type="submit">发布课程内容</button>
        </form>
      </div>
    </main>
  );
}
