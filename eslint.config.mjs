import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";
import globals from "globals";

const nextRecommended = nextPlugin.configs.recommended;
const nextCoreWebVitals = nextPlugin.configs["core-web-vitals"];

export default tseslint.config(
  {
    ignores: [
      "**/.next/**",
      "**/node_modules/**",
      "**/next-env.d.ts",
      "**/out/**",
      "**/build/**",
      "**/coverage/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs}"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ["apps/**/*.{ts,tsx}", "packages/**/*.{ts,tsx}"],
    plugins: {
      ...(nextRecommended.plugins ?? {}),
      ...(nextCoreWebVitals.plugins ?? {}),
      "react-hooks": reactHooks,
    },
    settings: { next: { rootDir: ["apps/merchant/", "apps/admin/", "apps/web/"] } },
    rules: {
      ...(nextRecommended.rules ?? {}),
      ...(nextCoreWebVitals.rules ?? {}),
      "@next/next/no-html-link-for-pages": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],

      // Styling: shadcn/ui first, then Tailwind classes. No inline or custom CSS.
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='style']",
          message: "Inline CSS is not allowed. Use a shadcn/ui component or Tailwind classes.",
        },
        {
          selector: "JSXElement[openingElement.name.name='style']",
          message: "<style> blocks are not allowed. Use a shadcn/ui component or Tailwind classes.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["*.css", "*.scss", "*.sass", "*.less", "!./globals.css"],
              message: "Custom CSS is not allowed. Tokens live in globals.css only.",
            },
          ],
        },
      ],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always"],
    },
  },
  { files: ["**/*.test.{ts,tsx}"], rules: { "@typescript-eslint/no-explicit-any": "off" } },
);
