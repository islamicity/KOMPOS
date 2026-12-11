import { useCallback, useEffect, useState } from 'react';
import type {
  AssistantChatMessage,
  AssistantChatSession,
  AssistantPersona,
} from '../types/kompos';

const SESSIONS_KEY = 'kompos_assistant_sessions_v1';
const MAX_SESSIONS = 16;

function createEmptySession(persona: AssistantPersona = 'general'): AssistantChatSession {
  return {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Percakapan Baru',
    updatedAt: new Date().toISOString(),
    persona,
    messages: [],
  };
}

function loadSessions(): AssistantChatSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [createEmptySession()];
    const parsed = JSON.parse(raw) as AssistantChatSession[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createEmptySession()];
    }
    return parsed;
  } catch {
    return [createEmptySession()];
  }
}

function persistSessions(sessions: AssistantChatSession[]) {
  try {
    const compact = sessions.slice(0, MAX_SESSIONS).map((sess) => ({
      ...sess,
      messages: sess.messages.slice(-40).map((msg) => {
        const { imagePreview: _omitted, ...rest } = msg;
        return rest;
      }),
    }));
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function useAssistantSessions() {
  const [sessions, setSessions] = useState<AssistantChatSession[]>(loadSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0].id);

  useEffect(() => {
    persistSessions(sessions);
  }, [sessions]);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];

  const createSession = useCallback((persona: AssistantPersona = 'general') => {
    const fresh = createEmptySession(persona);
    setSessions((prev) => [fresh, ...prev].slice(0, MAX_SESSIONS));
    setActiveSessionId(fresh.id);
    return fresh.id;
  }, []);

  const updateSessionMessages = useCallback(
    (
      sessionId: string,
      updater: (messages: AssistantChatMessage[]) => AssistantChatMessage[],
      meta?: { titleCandidate?: string; persona?: AssistantPersona }
    ) => {
      setSessions((prev) =>
        prev.map((sess) => {
          if (sess.id !== sessionId) return sess;
          const nextMessages = updater(sess.messages);
          const shouldRetitle =
            meta?.titleCandidate &&
            (sess.title === 'Percakapan Baru' || sess.messages.length === 0);
          const nextTitle = shouldRetitle
            ? meta.titleCandidate!.trim().replace(/\s+/g, ' ').slice(0, 52)
            : sess.title;
          return {
            ...sess,
            title: nextTitle || sess.title,
            persona: meta?.persona ?? sess.persona,
            updatedAt: new Date().toISOString(),
            messages: nextMessages,
          };
        })
      );
    },
    []
  );

  const setSessionPersona = useCallback((sessionId: string, persona: AssistantPersona) => {
    setSessions((prev) =>
      prev.map((sess) => (sess.id === sessionId ? { ...sess, persona } : sess))
    );
  }, []);

  const deleteSession = useCallback(
    (sessionId: string) => {
      setSessions((prev) => {
        const remaining = prev.filter((s) => s.id !== sessionId);
        if (remaining.length === 0) {
          const fresh = createEmptySession();
          setActiveSessionId(fresh.id);
          return [fresh];
        }
        if (activeSessionId === sessionId) {
          setActiveSessionId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeSessionId]
  );

  return {
    sessions,
    activeSession,
    activeSessionId: activeSession.id,
    setActiveSessionId,
    createSession,
    updateSessionMessages,
    setSessionPersona,
    deleteSession,
  };
}
