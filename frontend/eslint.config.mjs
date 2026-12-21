import { readdirSync } from "node:fs";

import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import checkFile from "eslint-plugin-check-file";
import jsxA11y from "eslint-plugin-jsx-a11y";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

const features = readdirSync("./src/features", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

// Mỗi tính năng tự có ranh giới, không cần khai báo thêm khi tạo tính năng mới.
const crossFeatureZones = features.map((feature) => ({
  target: `./src/features/${feature}`,
  from: "./src/features",
  except: [`./${feature}`],
  message: "Tính năng không import lẫn nhau. Hãy ghép chúng ở src/app.",
}));

const unidirectionalZones = [
  {
    target: "./src/features",
    from: "./src/app",
    message: "features không import từ app.",
  },
  {
    target: ["components", "config", "hooks", "lib", "types", "utils"].map((dir) => `./src/${dir}`),
    from: ["./src/features", "./src/app"],
    message: "Phần dùng chung không import từ features hay app.",
  },
];

// Next.js chỉ nhận các file này qua default export.
const nextDefaultExportFiles = [
  "page",
  "layout",
  "template",
  "default",
  "loading",
  "error",
  "global-error",
  "not-found",
  "forbidden",
  "unauthorized",
  "sitemap",
  "robots",
  "manifest",
  "icon",
  "apple-icon",
  "opengraph-image",
  "twitter-image",
].map((name) => `src/app/**/${name}.{ts,tsx}`);

export default defineConfig([
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "**/*.gen.ts",
  ]),
  ...nextVitals,
  ...nextTypescript,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommendedTypeCheckedOnly],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
    },
  },
  {
    // Rules of Hooks (https://react.dev/reference/rules/rules-of-hooks): plugin đã có từ eslint-config-next.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "check-file": checkFile },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      "import/no-restricted-paths": [
        "error",
        { zones: [...crossFeatureZones, ...unidirectionalZones] },
      ],
      "import/no-cycle": "error",
      "import/order": [
        "error",
        {
          "newlines-between": "always",
          groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
          alphabetize: { order: "asc" },
          pathGroups: [{ pattern: "@/**", group: "internal" }],
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["../*"], message: "Dùng đường dẫn tuyệt đối @/." },
            {
              regex: "^(dayjs|date-fns)(/.*)?$",
              message: "Ngày tháng dùng dayjs, import từ @/lib/dayjs để plugin luôn được nạp.",
            },
          ],
        },
      ],
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.{ts,tsx}": "KEBAB_CASE" },
        { ignoreMiddleExtensions: true },
      ],
      "check-file/folder-naming-convention": ["error", { "src/!(app)/**/": "KEBAB_CASE" }],
      "check-file/filename-blocklist": [
        "error",
        { "src/**/index.{ts,tsx}": "*.ts" },
        { errorMessage: "Không dùng barrel file, hãy import thẳng file cần dùng." },
      ],
    },
  },
  {
    // Nơi duy nhất được import dayjs trực tiếp.
    files: ["src/lib/dayjs.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["../*"], message: "Dùng đường dẫn tuyệt đối @/." }] },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/config/env.ts"],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "process", property: "env", message: "Đọc biến môi trường qua @/config/env." },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: nextDefaultExportFiles,
    rules: { "import/no-default-export": "error" },
  },
  {
    // Mở rộng kiểu của thư viện bắt buộc dùng interface.
    files: ["**/*.d.ts"],
    rules: { "@typescript-eslint/consistent-type-definitions": "off" },
  },
  prettier,
]);
