# CodeVerse

CodeVerse is a focused C++17 online compiler interface built with Next.js. It combines a Monaco code editor, standard input, real stdout/stderr, execution limits, and a subtle React Three Fiber workspace in one full-screen IDE.

## Demo

[Live demo](https://your-codeverse-demo.vercel.app)

## Screenshot

> Add the CodeVerse workspace screenshot here before the public release.

## Features

- Monaco Editor with C++ syntax highlighting
- Real local C++17 compilation through `g++`
- Standard input support for programs using `cin`
- Separate stdout and stderr presentation
- Compile-error and runtime-error reporting
- Two-second execution timeout for infinite loops
- Output-size limits and temporary-file cleanup
- Responsive single-page compiler workspace
- Subtle React Three Fiber coding-room background

## Tech Stack

- Next.js App Router
- React and TypeScript
- Tailwind CSS
- Monaco Editor
- React Three Fiber and Drei
- Framer Motion
- Lucide React
- Node.js `child_process` compiler runner

## Requirements

- Node.js 20.9 or newer
- npm
- `g++` with C++17 support available on `PATH`

Confirm the compiler is installed:

```bash
g++ --version
```

## Run Locally

```bash
git clone https://github.com/YOUR_USERNAME/codeverse.git
cd codeverse
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables are required for local development. The local runner compiles each request in a temporary directory, forwards the supplied stdin, captures stdout/stderr, and removes the temporary files afterward.

## Quality Checks

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

The automated runner tests cover:

- C++ code without stdin
- C++ code with `cin` input
- Compile errors
- Runtime errors
- Infinite-loop timeout handling

## Deployment

### Vercel Frontend

1. Push the repository to GitHub.
2. Import the repository in the Vercel dashboard.
3. Keep the framework preset as **Next.js** and the root directory as the repository root.
4. Use `npm run build` as the build command.
5. Deploy without adding local `.env` files or secrets to the repository.

The Next.js frontend and API route build successfully on Vercel. However, the current compiler implementation launches the host machine's `g++` binary. Standard Vercel Functions do not include that binary, so production execution is intentionally disabled unless an isolated runner is configured.

For a public compiler, connect `/api/execute` to one of these isolated execution environments:

- Vercel Sandbox
- A dedicated Docker-based compiler service
- Another sandboxed code-execution provider

Do not set `CODEVERSE_RUNNER_MODE=local` on a public Vercel deployment. That flag is intended only for a trusted host where `g++` is installed and process isolation has been handled separately.

### Vercel CLI

```bash
npm install --global vercel
vercel login
vercel
```

Use `vercel --prod` only after the preview deployment has been checked.

## Security

The current local runner executes submitted native code as a child process. Time, input, and output limits reduce accidental damage, but they are not a complete security boundary. Do not expose the local runner directly to untrusted public traffic. Production code execution must run inside a hardened sandbox or isolated service.

Never commit `.env` files, API keys, access tokens, credentials, private keys, or the local `.vercel` directory.

## License

No license has been selected for this MVP yet.
