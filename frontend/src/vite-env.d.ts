/// <reference types="vite/client" />

// Typed VITE_* variables (otherwise import.meta.env.* is `any`).
interface ImportMetaEnv {
    readonly VITE_BASE_URL?: string
    readonly VITE_ENABLE_BUGREPORTER?: string
}
