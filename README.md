# Voice Agent - AI Chat with Voice

A web-based voice assistant that uses browser's built-in Web Speech API for speech recognition and synthesis, connected to LM Studio running locally.

## Features

- 🎤 **Speech-to-Text**: Click the microphone button and speak to convert your voice to text
- 🔊 **Text-to-Speech**: AI responses are spoken aloud using browser's speech synthesis
- 💬 **Conversation History**: Chat history is displayed and cached in localStorage
- ⚡ **Real-time**: Immediate voice interaction with AI
- 🎛️ **Customizable**: Choose voice and adjust speech rate

## Prerequisites

1. **LM Studio** running locally at `http://127.0.0.1:1234`
   - Load the `google/gemma-3-4b` model (or any compatible model)
   - Start the local server in LM Studio

2. **Node.js** (v18 or higher recommended)

3. **Chromium-based browser** (Chrome, Edge, Brave, etc.)
   - Required for Web Speech API support

## Installation

```bash
# Install dependencies
npm install

# Start the server
npm start
```

## Usage

1. Open `http://localhost:3000` in Chrome or Edge
2. Allow microphone access when prompted
3. Click the **Press to Talk** button (or press Space)
4. Speak your message
5. Wait for AI to process and respond with voice
6. Click **Stop** to interrupt AI speech if needed

## Project Structure

```
voice-agent/
├── package.json       # Node.js dependencies
├── server.js          # Express server (proxies requests to LM Studio)
├── public/
│   ├── index.html    # Main HTML page
│   ├── styles.css    # Styling
│   └── app.js        # Frontend JavaScript (Web Speech API)
└── README.md         # This file
```

## API Endpoints

- `GET /api/health` - Check server and LM Studio connection status
- `POST /api/chat` - Send messages to LM Studio AI

## Troubleshooting

### Microphone not working
- Ensure you've granted microphone permissions in browser
- Check that no other app is using the microphone
- Try refreshing the page

### LM Studio not connecting
- Verify LM Studio is running with local server enabled
- Check that it's running on `http://127.0.0.1:1234`
- Ensure a model is loaded

### Speech not working
- Use Chrome or Edge (Firefox has limited support)
- Check browser sound settings
- Try selecting a different voice in settings

## Technologies Used

- **Frontend**: Vanilla JavaScript, Web Speech API
- **Backend**: Node.js, Express
- **AI**: LM Studio with Gemma 3 4B model
- **Speech Recognition**: `webkitSpeechRecognition` API
- **Speech Synthesis**: `speechSynthesis` API