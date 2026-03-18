# Copilot Instructions for Voice Agent

## Project Overview

Voice Agent is a web-based voice assistant combining browser Web Speech APIs (speech recognition and synthesis) with a local AI backend via LM Studio. The architecture consists of:

- **Frontend** (`public/`): Vanilla JavaScript using `webkitSpeechRecognition` and `speechSynthesis` Web APIs
- **Backend** (`server.js`): Express server that proxies chat requests to LM Studio's `/v1/chat/completions` endpoint
- **AI Engine**: LM Studio running locally at `http://127.0.0.1:1234` (not included in repo)

The chat flow: User speaks → Web Speech API captures audio → Frontend sends text to backend → Backend proxies to LM Studio → Response streamed back → Browser speaks response via Text-to-Speech.

## Build, Test, and Lint

No test suite or linter is configured. Development is done with:

```bash
npm start       # Start Express server on http://localhost:3000
npm run dev     # Same as npm start
```

To manually test the chat API without the browser:

```bash
# Health check
curl http://localhost:3000/api/health

# Test chat endpoint (requires LM Studio running)
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "Hello"}]}'
```

## Key Architecture Details

### Message Formatting

The backend (`server.js`) normalizes messages for LM Studio compatibility:

1. System messages are extracted and prepended to the first user message
2. Messages must alternate between `user` and `assistant` roles
3. LM Studio only accepts the `/v1/chat/completions` endpoint format

### Frontend Interaction Model

- Microphone button triggers `webkitSpeechRecognition` (Chromium-based browsers only)
- User speech is converted to text and sent via `POST /api/chat` with conversation history
- Each message includes `role: "user"` or `role: "assistant"` for context
- AI responses are automatically spoken using `speechSynthesis` API
- Chat history is persisted in `localStorage` (no backend persistence)

### External Dependencies

- **LM Studio**: Must be running locally on `http://127.0.0.1:1234` with a loaded model (default: `google/gemma-3-4b`)
- **CORS**: Enabled on backend for browser requests
- **Node.js**: v18+ recommended

## Key Conventions

1. **API Error Handling**: Backend returns both HTTP status codes and `error`/`details` JSON fields
2. **Configuration Centralization**: Critical URLs (LM_STUDIO_URL, PORT) are set as constants at the top of `server.js`
3. **Model Field**: Always use `model: 'google/gemma-3-4b'` when communicating with LM Studio (hardcoded in server.js)
4. **Temperature**: Set to 0.7 for balanced creativity; `max_tokens: 500` limits response length

## Common Tasks

**Adding a new backend endpoint**: Follow the pattern in `server.js` — proxy LM Studio's API with request validation and error handling.

**Modifying frontend behavior**: Update `public/app.js` for speech recognition/synthesis logic; keep `public/index.html` for UI structure and `public/styles.css` for styling.

**Testing LM Studio connectivity**: Before debugging frontend issues, verify LM Studio is accessible via the `/api/health` endpoint.
