'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createBrowserSupabaseClient } from '@/shared/db/client';

interface SearchResult {
  id: string;
  title: string;
  content: string;
  memory_type: string;
  source: string;
  similarity: number;
}

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

export default function KnowledgeSearchPage() {
  const [query, setQuery] = useState<string>('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  async function handleSearch(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (query.trim().length < 2) return;

    setLoading(true);
    setError('');
    try {
      const supabase = createBrowserSupabaseClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      if (!token) {
        setError('Please sign in first at /auth to search club memories.');
        setLoading(false);
        return;
      }

      const url = `/api/v1/memory/search?club_id=${encodeURIComponent(DEFAULT_CLUB_ID)}&q=${encodeURIComponent(query.trim())}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const body = (await res.json()) as {
        results?: SearchResult[];
        error?: { message?: string };
      };

      if (!res.ok) {
        setError(body.error?.message ?? 'Search request failed.');
        setResults([]);
        return;
      }

      setResults(body.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error during search.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h1 style={{ marginTop: 0 }}>Knowledge Search</h1>
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask about SOPs, auditorium permission, budget rules..."
          style={{
            flex: 1,
            padding: '10px 12px',
            borderRadius: 8,
            border: '1px solid #374151',
            background: '#111827',
            color: '#f9fafb',
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '10px 16px',
            borderRadius: 8,
            border: 'none',
            background: '#2563eb',
            color: '#ffffff',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && <p style={{ color: '#f87171', fontSize: 14 }}>{error}</p>}

      <div style={{ display: 'grid', gap: 12 }}>
        {results.map((item) => (
          <article
            key={item.id}
            style={{
              padding: 16,
              borderRadius: 10,
              background: '#111827',
              border: '1px solid #1f2937',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Link
                href={`/knowledge/${item.id}`}
                style={{ color: '#60a5fa', fontWeight: 600, textDecoration: 'none', fontSize: 16 }}
              >
                {item.title}
              </Link>
              <span style={{ fontSize: 12, color: '#9ca3af' }}>
                {item.memory_type} · {Math.round(item.similarity * 100)}% match
              </span>
            </div>
            <p style={{ margin: '8px 0 6px', color: '#d1d5db', fontSize: 14 }}>{item.content}</p>
            <small style={{ color: '#6b7280' }}>Source: {item.source}</small>
          </article>
        ))}
      </div>
    </section>
  );
}