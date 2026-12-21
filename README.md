# Y2038 Readiness & Horizon

Interactive enterprise readiness, migration planning, and client-side code/schema scanning for the Year 2038 problem: signed 32-bit Unix time overflows on **19 January 2038 at 03:14:07 UTC**.

The app is aimed at engineering, security, IT/OT operations, and leadership teams planning systems migration. Scanning runs entirely in the browser.

## Features

- **Horizon & Readiness Calculator** — stack exposure, future-date horizon, replacement cycle, first break year, readiness score, 2027–2035 timeline, and an exportable checklist.
- **Code & Schema Scanner** — local static rules for SQL, C/C++, Protobuf, Python, JavaScript/TypeScript, JSON, Go, and Java.
- **Live Epoch Overflow Simulator** — side-by-side signed 32-bit `time_t`, MySQL `TIMESTAMP`, and signed 64-bit `time_t`.

## Local development

```bash
npm install
npm run dev
```

```bash
npm run build
npm run verify
```

Built with passion by Sai Yellanki.
