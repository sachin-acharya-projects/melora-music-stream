import js from "@eslint/js"
import globals from "globals"
import react from "eslint-plugin-react"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import tseslint from "typescript-eslint"
import { defineConfig, globalIgnores } from "eslint/config"
import jsxA11y from "eslint-plugin-jsx-a11y"
import betterTailwind from "eslint-plugin-better-tailwindcss"
import simpleImportSort from "eslint-plugin-simple-import-sort"
import pluginQuery from "@tanstack/eslint-plugin-query"
import vitest from "@vitest/eslint-plugin"
import testingLibrary from "eslint-plugin-testing-library"
import { readdirSync } from "node:fs"

const A11Y_SEVERITY = "error"

function withSeverity(rules, severity) {
    return Object.fromEntries(
        Object.entries(rules).map(([name, value]) => [
            name,
            Array.isArray(value) ? [severity, ...value.slice(1)] : value === "off" ? "off" : severity,
        ]),
    )
}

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
            // TypeScript: type-aware rules (floating promises, unsafe any, ...) + stylistic.
            tseslint.configs.recommendedTypeChecked,
            tseslint.configs.stylisticTypeChecked,
            // React: core rules for the automatic JSX runtime (no `import React`).
            react.configs.flat.recommended,
            react.configs.flat["jsx-runtime"],
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
            // Tailwind: canonical/deprecated/duplicate/conflicting/unknown classes.
            betterTailwind.configs["recommended-error"],
            // TanStack Query: exhaustive query keys, stable client, property order, ...
            pluginQuery.configs["flat/recommended-strict"],
        ],
        plugins: { "simple-import-sort": simpleImportSort },
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            react: { version: "detect" },
            "better-tailwindcss": { entryPoint: "src/app/index.css" },
        },
        rules: {
            // Async handlers in JSX props (onClick={async () => ...}) are idiomatic React;
            // still flag promises passed anywhere else a void callback is expected.
            "@typescript-eslint/no-misused-promises": [
                "error",
                { checksVoidReturn: { attributes: false } },
            ],
            // `a || b` on strings deliberately treats "" as missing (display_name || username);
            // `??` there would change behavior. Still enforced for objects/arrays/numbers.
            "@typescript-eslint/prefer-nullish-coalescing": [
                "error",
                { ignorePrimitives: { string: true, boolean: true } },
            ],
            // Quotes/apostrophes in JSX text are harmless; only `>` and `}` are ambiguous.
            "react/no-unescaped-entities": ["error", { forbid: [">", "}"] }],
            // Rest-destructuring a query result subscribes to every field (extra re-renders).
            "@tanstack/query/no-rest-destructuring": "error",
            // Import sort (autofix: `pnpm lint:fix`).
            "simple-import-sort/imports": "error",
            "simple-import-sort/exports": "error",
            // Class order and wrapping are owned by Prettier (prettier-plugin-tailwindcss);
            // enforcing them here too would fight the formatter.
            "better-tailwindcss/enforce-consistent-class-order": "off",
            "better-tailwindcss/enforce-consistent-line-wrapping": "off",
            // `drag-handle` is a JS hook (closest(".drag-handle")), not a style.
            "better-tailwindcss/no-unknown-classes": ["error", { ignore: ["^drag-handle$"] }],
        },
    },
    {
        files: ["**/*.tsx"],
        ...jsxA11y.flatConfigs.recommended,
        rules: withSeverity(jsxA11y.flatConfigs.recommended.rules, A11Y_SEVERITY),
    },
    ...boundaries,
    {
        // Vitest + Testing Library rules for tests. Tests also stub prototypes,
        // use no-op callbacks, and await act(async () => ...).
        files: ["**/*.test.{ts,tsx}", "src/test/**/*.{ts,tsx}"],
        extends: [vitest.configs.recommended, testingLibrary.configs["flat/react"]],
        rules: {
            "@typescript-eslint/unbound-method": "off",
            "@typescript-eslint/no-empty-function": "off",
            "@typescript-eslint/require-await": "off",
        },
    },
])
