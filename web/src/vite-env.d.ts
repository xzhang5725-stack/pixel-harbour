/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 后端 API 基地址，留空表示同域调用 */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
