"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { createContent } from "@/lib/api";
import { canEditContent, getRole, getToken, type Role } from "@/lib/auth";

export default function DashboardPage() {
  const [role, setRole] = useState<Role>("guest");
  const [moduleKey, setModuleKey] = useState("module-1");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");

  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setRole(getRole());
  }, []);

  const canEdit = canEditContent(role);

  function insertMarkdown(before: string, after = "", placeholder = "文本") {
    if (!canEdit) {
      setMessage("当前账号没有编辑权限，请使用 admin 或 instructor 登录。");
      return;
    }

    const textarea = bodyRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const selected = body.slice(start, end);
    const content = selected || placeholder;
    const inserted = `${before}${content}${after}`;
    const nextBody = body.slice(0, start) + inserted + body.slice(end);

    setBody(nextBody);

    requestAnimationFrame(() => {
      textarea.focus();
      const selStart = start + before.length;
      const selEnd = selStart + content.length;
      textarea.setSelectionRange(selStart, selEnd);
    });
  }

  function onClickImport() {
    if (!canEdit) {
      setMessage("当前账号没有编辑权限，请使用 admin 或 instructor 登录。");
      return;
    }
    fileInputRef.current?.click();
  }

  async function onImportMarkdown(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";

    if (!file) return;

    if (!canEdit) {
      setMessage("当前账号没有编辑权限，请使用 admin 或 instructor 登录。");
      return;
    }

    const isMarkdown =
      file.name.toLowerCase().endsWith(".md") ||
      file.type === "text/markdown" ||
      file.type === "text/plain";

    if (!isMarkdown) {
      setMessage("仅支持导入 .md 文件。");
      return;
    }

    try {
      const text = await file.text();
      if (!text.trim()) {
        setMessage("导入失败：文件为空。");
        return;
      }

      setBody(text);

      if (!title.trim()) {
        const heading = text.match(/^\s*#\s+(.+)$/m);
        if (heading?.[1]) {
          setTitle(heading[1].trim());
        }
      }

      setMessage(`已导入 Markdown 文件：${file.name}`);
    } catch {
      setMessage("导入失败，请重试。");
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit) {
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
            <Link className="text-blue-700" href="/">
              首页
            </Link>
            <Link className="text-blue-700" href="/modules">
              课程内容
            </Link>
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
              disabled={!canEdit}
            />
          </div>
          <div>
            <label className="text-sm">标题</label>
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!canEdit}
            />
          </div>

          <div>
            <div className="mb-2 flex flex-wrap gap-2 rounded-md border border-slate-200 bg-slate-50 p-2 text-sm">
              <button
                type="button"
                className="rounded bg-slate-700 px-2 py-1 text-white disabled:opacity-50"
                onClick={() => insertMarkdown("**", "**", "粗体")}
                disabled={!canEdit}
              >
                加粗
              </button>
              <button
                type="button"
                className="rounded bg-slate-700 px-2 py-1 text-white disabled:opacity-50"
                onClick={() => insertMarkdown("*", "*", "斜体")}
                disabled={!canEdit}
              >
                斜体
              </button>
              <button
                type="button"
                className="rounded bg-slate-700 px-2 py-1 text-white disabled:opacity-50"
                onClick={() => insertMarkdown("## ", "", "二级标题")}
                disabled={!canEdit}
              >
                标题
              </button>
              <button
                type="button"
                className="rounded bg-slate-700 px-2 py-1 text-white disabled:opacity-50"
                onClick={() => insertMarkdown("- ", "", "列表项")}
                disabled={!canEdit}
              >
                列表
              </button>
              <button
                type="button"
                className="rounded bg-slate-700 px-2 py-1 text-white disabled:opacity-50"
                onClick={() => insertMarkdown("> ", "", "引用")}
                disabled={!canEdit}
              >
                引用
              </button>
              <button
                type="button"
                className="rounded bg-slate-700 px-2 py-1 text-white disabled:opacity-50"
                onClick={() => insertMarkdown("`", "`", "code")}
                disabled={!canEdit}
              >
                行内代码
              </button>
              <button
                type="button"
                className="rounded bg-slate-700 px-2 py-1 text-white disabled:opacity-50"
                onClick={() => insertMarkdown("[", "](https://)", "链接文本")}
                disabled={!canEdit}
              >
                链接
              </button>
              <button
                type="button"
                className="rounded bg-indigo-600 px-2 py-1 text-white disabled:opacity-50"
                onClick={onClickImport}
                disabled={!canEdit}
              >
                导入 .md
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,text/markdown,text/plain"
                className="hidden"
                onChange={onImportMarkdown}
              />
            </div>

            <label className="text-sm">正文（支持 Markdown）</label>
            <textarea
              ref={bodyRef}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              rows={10}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              disabled={!canEdit}
            />
          </div>

          <button
            className="rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
            type="submit"
            disabled={!canEdit}
          >
            发布课程内容
          </button>
        </form>
      </div>
    </main>
  );
}
