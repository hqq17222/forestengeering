"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { createComment, getComments, getContent, type CommentItem, type ContentItem } from "@/lib/api";
import { canComment, getRole, getToken, type Role } from "@/lib/auth";

export default function ModulesPage() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [contentId, setContentId] = useState<number>(1);
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [message, setMessage] = useState("");
  const [role, setRole] = useState<Role>("guest");

  useEffect(() => {
    setRole(getRole());
    loadContent();
  }, []);

  async function loadContent() {
    try {
      const data = await getContent();
      setItems(data.items || []);
      if (data.items?.length) {
        setContentId(data.items[0].id);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "加载内容失败");
    }
  }

  async function loadCommentList() {
    try {
      const data = await getComments(contentId);
      setComments(data.items || []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "加载留言失败");
    }
  }

  async function onCreateComment(e: FormEvent) {
    e.preventDefault();
    if (!canComment(role)) {
      setMessage("当前角色无留言权限，请先登录注册用户");
      return;
    }

    try {
      await createComment({ content_item_id: contentId, body: comment }, getToken());
      setComment("");
      setMessage("留言成功");
      await loadCommentList();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "留言失败");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex items-center justify-between">
          <h1 className="text-2xl font-bold">课程内容浏览</h1>
          <div className="flex gap-3 text-sm">
            <Link className="text-blue-700" href="/">首页</Link>
            <Link className="text-blue-700" href="/dashboard">编辑面板</Link>
          </div>
        </div>

        {message && <p className="mb-3 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-700">{message}</p>}

        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold">公开课程内容（游客可浏览）</h2>
          <div className="mt-3 space-y-3">
            {items.length === 0 && <p className="text-sm text-slate-500">暂无内容</p>}
            {items.map((item) => (
              <article key={item.id} className="rounded-lg border border-slate-200 p-3">
                <h3 className="font-semibold">#{item.id} {item.title}</h3>
                <p className="text-xs text-slate-500">模块：{item.module_key}</p>
                <p className="mt-2 text-sm">{item.body_text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold">留言区（member 及以上）</h2>
          <form className="mt-3 space-y-3" onSubmit={onCreateComment}>
            <div>
              <label className="text-sm">内容ID</label>
              <input
                type="number"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                value={contentId}
                onChange={(e) => setContentId(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-sm">留言内容</label>
              <textarea
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="rounded-md bg-emerald-600 px-3 py-2 text-white">提交留言</button>
              <button type="button" className="rounded-md bg-slate-700 px-3 py-2 text-white" onClick={loadCommentList}>刷新留言</button>
            </div>
          </form>

          <div className="mt-4 space-y-2">
            {comments.length === 0 ? (
              <p className="text-sm text-slate-500">暂无留言</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
                  <p className="font-medium">{c.username}</p>
                  <p className="mt-1">{c.body}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
