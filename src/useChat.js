import { useState, useRef, useCallback } from "react";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const abortRef = useRef(null);
  const messagesRef = useRef([]);

  const send = useCallback(async (text) => {
    if (!text.trim()) return;
    setLoading(true);

    const userMsg = { role: "user", content: text };
    messagesRef.current = [...messagesRef.current, userMsg];
    setMessages(messagesRef.current);

    const assistantMsg = { role: "assistant", content: "" };
    messagesRef.current = [...messagesRef.current, assistantMsg];
    setMessages([...messagesRef.current]);

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${import.meta.env.VITE_GROQ_API_KEY || ""}`,
        },
        body: JSON.stringify({
          model: MODEL,
          messages: messagesRef.current.slice(0, -1),
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`API error ${response.status}: ${errBody}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta?.content || "";
              if (delta) {
                const last = messagesRef.current[messagesRef.current.length - 1];
                if (last?.role === "assistant") {
                  last.content += delta;
                  messagesRef.current = [...messagesRef.current.slice(0, -1), { ...last }];
                  setMessages([...messagesRef.current]);
                }
              }
            } catch {}
          }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        messagesRef.current = [...messagesRef.current, { role: "assistant", content: `Error: ${err.message}` }];
        setMessages([...messagesRef.current]);
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }, []);

  const clear = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    messagesRef.current = [];
    setMessages([]);
    setLoading(false);
  }, []);

  return { messages, loading, open, setOpen, send, clear, hasKey: !!import.meta.env.VITE_GROQ_API_KEY };
}
