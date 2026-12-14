/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL del Cloudflare Worker del chat (chat-worker/) */
  readonly VITE_CHAT_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
