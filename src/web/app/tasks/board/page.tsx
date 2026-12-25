'use client';

import { useState } from 'react';
import { createBrowserSupabaseClient } from '@/shared/db/client';

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';
const COLUMNS = ['todo', 'in_progress', 'review', 'done'] as const;
type TaskStatus = (typeof COLUMNS)[number];

interface TaskItem {
  id: string;
  title: string;
  status: TaskStatus;
  priority: string;
}

export default function TasksBoardPage() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('');

  async function loadTasks(): Promise<void> {
    setStatusMsg('');
    const supabase = createBrowserSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setStatusMsg('Sign in at /auth first to load tasks.');
      return;
    }

    const res = await fetch(`/api/v1/tasks?club_id=${encodeURIComponent(DEFAULT_CLUB_ID)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = (await res.json()) as { tasks?: TaskItem[]; error?: { message?: string } };
    if (!res.ok) {
      setStatusMsg(body.error?.message ?? 'Failed to load tasks.');
      return;
    }
    setTasks(body.tasks ?? []);
  }

  async function moveTask(taskId: string, nextStatus: TaskStatus): Promise<void> {
    const supabase = createBrowserSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;

    const res = await fetch('/api/v1/tasks', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        id: taskId,
        club_id: DEFAULT_CLUB_ID,
        status: nextStatus,
      }),
    });
    if (res.ok) {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)));
      setStatusMsg(`Moved task to ${nextStatus}.`);
    }
  }

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Tasks Board</h1>
        <button
          type="button"
          onClick={loadTasks}
          style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
        >
          Refresh Board
        </button>
      </div>
      {statusMsg && <p style={{ color: '#93c5fd', fontSize: 14 }}>{statusMsg}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        {COLUMNS.map((col) => (
          <div key={col} style={{ padding: 12, borderRadius: 10, background: '#111827', border: '1px solid #1f2937' }}>
            <h2 style={{ fontSize: 14, textTransform: 'uppercase', marginTop: 0, color: '#9ca3af' }}>{col}</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              {tasks
                .filter((t) => t.status === col)
                .map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragEnd={() => {
                      const nextIdx = (COLUMNS.indexOf(col) + 1) % COLUMNS.length;
                      void moveTask(task.id, COLUMNS[nextIdx] ?? 'todo');
                    }}
                    style={{ padding: 10, borderRadius: 8, background: '#0b0f17', border: '1px solid #374151', fontSize: 13 }}
                  >
                    <div>{task.title}</div>
                    <small style={{ color: '#6b7280' }}>Priority: {task.priority} (drag to advance)</small>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}