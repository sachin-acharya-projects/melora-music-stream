import js from "@eslint/js"
import globals from "globals"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import tseslint from "typescript-eslint"
import { defineConfig, globalIgnores } from "eslint/config"
import { readdirSync } from "node:fs"

const FEATURES = readdirSync(new URL("./src/features", import.meta.url), {
    withFileTypes: true,
})
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)

const DEEP_FEATURE_IMPORT = {
    group: ["@/features/*/**"],
    message: "Import other features through their public API: '@/features/<name>'.",
}

// Module boundaries: features talk to each other only through index.ts;
// shared/ never depends on features/ or app/.
const boundaries = [
    ...FEATURES.map((feature) => ({
        files: [`src/features/${feature}/**/*.{ts,tsx}`],
        rules: {
            "no-restricted-imports": [
                "error",
                {
                    patterns: [
                        {
                            ...DEEP_FEATURE_IMPORT,
                            group: ["@/features/*/**", `!@/features/${feature}/**`],
                        },
                        { group: ["@/app/**"], message: "Features must not import from app/." },
                    ],
                },
            ],
        },
    })),
    {
        files: ["src/app/**/*.{ts,tsx}"],
        ignores: ["src/app/router/routes.tsx"],
        rules: { "no-restricted-imports": ["error", { patterns: [DEEP_FEATURE_IMPORT] }] },
    },
    {
        files: ["src/shared/**/*.{ts,tsx}"],
        rules: {
            "no-restricted-imports": [
                "error",
                {
                    patterns: [
                        { group: ["@/features/**", "@/app/**"], message: "shared/ must stay feature-agnostic." },
                    ],
                },
            ],
        },
    },
]

export default defineConfig([
    globalIgnores(["dist", "dev-dist"]),
    {
        files: ["**/*.{ts,tsx}"],
        extends: [
            js.configs.recommended,
            tseslint.configs.recommended,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
        ],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
        },
    },
    ...boundaries,
])
