# CLAUDE.md — SnapClean AI

This file provides guidance for AI assistants working in this codebase.

## Project Overview

**SnapClean AI** is a React/TypeScript single-page application that lets users upload product photos and edit them using Google's Gemini 2.5 Flash Image model. The app is entirely client-side — no backend, no database.

Users can:
- Upload PNG, JPG, or WEBP images
- Apply preset quick actions (remove background, studio lighting, etc.)
- Type free-form editing instructions
- Compare original vs. AI-edited images side by side
- Download the result

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 19 |
| Language | TypeScript 5.8 |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS (loaded via CDN in `index.html`) |
| AI | Google Generative AI SDK (`@google/genai`) — Gemini 2.5 Flash Image |
| Module System | ESM (`"type": "module"`) |

## Repository Structure

```
/
├── index.html              # HTML entry point; loads Tailwind CDN and importmap
├── index.tsx               # React DOM entry — mounts <App /> to #root
├── App.tsx                 # Root component — all app state and layout
├── types.ts                # Shared TypeScript types and enums
├── vite.config.ts          # Vite config: port 3000, path alias @/, env injection
├── tsconfig.json           # TypeScript config
├── package.json            # Dependencies and npm scripts
├── metadata.json           # App metadata (name, description, permissions)
├── components/
│   └── Button.tsx          # Reusable button with variants and loading state
└── services/
    └── geminiService.ts    # Google Gemini API integration (editImage function)
```

## Development Workflow

### Setup

```bash
npm install
```

Create `.env.local` with:
```
GEMINI_API_KEY=your_key_here
```

### Scripts

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build → dist/
npm run preview  # Preview production build locally
```

### Environment Variables

The Vite config (`vite.config.ts`) reads `GEMINI_API_KEY` from the environment and injects it as both `process.env.API_KEY` and `process.env.GEMINI_API_KEY` at build time. The service layer reads `process.env.API_KEY`.

There is **no `.env` file committed**. Always use `.env.local` locally and never commit secrets.

## Key Code Conventions

### State Management
All application state lives in `App.tsx` using `useState`. There is no global state library. State shape:
- `originalImage: ImageData | null` — the uploaded image
- `editedImage: ImageData | null` — the AI result
- `instruction: string` — the text input value
- `isProcessing: boolean` — AI call in flight
- `error: string | null` — error message to display

### Types (`types.ts`)
- **`ImageData`** — represents any image in the app: `{ base64: string; mimeType: string; url: string }`. The `url` field is always a data URL (`data:<mime>;base64,...`).
- **`EditAction`** — string enum of preset editing prompts sent directly to Gemini.

### AI Integration (`services/geminiService.ts`)
- `editImage(originalImage, instruction)` — sends the image + text instruction to Gemini 2.5 Flash Image and returns a new `ImageData`.
- The model is `gemini-2.5-flash-image`.
- Input images are passed as `inlineData` (base64). The base64 value stored in `ImageData.base64` may include a data URL prefix; the service strips it with `.split(',')[1]`.
- The service iterates response parts and returns the first `inlineData` part. If no image part is found, it throws an error — this is expected behavior when the model returns only text.

### Components (`components/Button.tsx`)
- `Button` extends `React.ButtonHTMLAttributes<HTMLButtonElement>`.
- Props: `variant` (`primary` | `secondary` | `outline` | `danger`, default `primary`), `isLoading` (bool).
- When `isLoading` is true, the button is disabled and shows a spinner with "Processing..." text.
- Style is composed via string concatenation of base + variant + className prop. Tailwind classes only — no CSS modules or CSS-in-JS.

### Styling
- Tailwind CSS utility classes only. No custom CSS files.
- Tailwind is loaded from CDN in `index.html` — no PostCSS or Tailwind config file.
- The design uses indigo as the primary color (`indigo-600`).
- Layout is responsive: single-column on mobile, two-column (`lg:flex-row`) on desktop.
- A fixed footer with action buttons appears on mobile (`md:hidden`).

### Path Alias
`@` resolves to the project root. Use `@/components/...`, `@/services/...`, etc. for imports.

## Testing

There are **no tests** in this project. No test runner (Jest, Vitest) is configured. When adding tests, Vitest is the natural fit given Vite is already in use.

## No CI/CD

There is no CI/CD pipeline configured. All workflows are manual.

## What Not to Do

- Do not add a backend or server-side code — the app is intentionally client-only.
- Do not switch styling approaches (e.g., CSS modules, styled-components) — stay with Tailwind utility classes.
- Do not install a state management library (Redux, Zustand) — useState in App.tsx is sufficient for this scale.
- Do not commit `.env.local` or any file containing the `GEMINI_API_KEY`.
- Do not change the model name in `geminiService.ts` without verifying the new model supports image generation/editing via `inlineData` output.

## Git Branching

- Default branch: `main`
- Feature work goes on separate branches (e.g., `claude/feature-name-*`).
- Push to the feature branch and open a PR against `main`.
