const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;
const LM_STUDIO_URL = 'http://127.0.0.1:1234';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Proxy endpoint for LM Studio chat completions
app.post('/api/chat', async (req, res) => {
    try {
        const { messages } = req.body;

        // Format messages to ensure proper alternating pattern for LM Studio
        // Remove system message and prepend it to first user message if needed
        let formattedMessages = [];
        let systemPrompt = '';

        for (const msg of messages) {
            if (msg.role === 'system') {
                systemPrompt = msg.content;
            } else {
                formattedMessages.push(msg);
            }
        }

        // Ensure messages alternate between user and assistant
        // If first message is not from user, we need to handle it
        const finalMessages = [];
        for (let i = 0; i < formattedMessages.length; i++) {
            const msg = formattedMessages[i];
            // Add system prompt to first user message
            if (msg.role === 'user' && finalMessages.length === 0 && systemPrompt) {
                finalMessages.push({
                    role: 'user',
                    content: `${systemPrompt}\n\nUser: ${msg.content}`
                });
            } else {
                finalMessages.push(msg);
            }
        }

        // If no messages, create a default
        if (finalMessages.length === 0) {
            finalMessages.push({ role: 'user', content: 'Hello' });
        }

        const response = await fetch(`${LM_STUDIO_URL}/v1/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'google/gemma-3-4b',
                messages: finalMessages,
                temperature: 0.7,
                max_tokens: 500,
                stream: false
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('LM Studio error:', errorText);
            return res.status(response.status).json({ error: 'LM Studio API error', details: errorText });
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ error: 'Failed to connect to LM Studio', details: error.message });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', lmStudioUrl: LM_STUDIO_URL });
});

app.listen(PORT, () => {
    console.log(`Voice Agent server running at http://localhost:${PORT}`);
    console.log(`Proxying AI requests to LM Studio at ${LM_STUDIO_URL}`);
});