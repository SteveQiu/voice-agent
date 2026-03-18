// Voice Agent - Main Application JavaScript

class VoiceAgent {
    constructor() {
        // DOM Elements
        this.voiceBtn = document.getElementById('voice-btn');
        this.stopBtn = document.getElementById('stop-btn');
        this.statusEl = document.getElementById('status');
        this.connectionStatusEl = document.getElementById('connection-status');
        this.chatContainer = document.getElementById('chat-container');
        this.voiceSelect = document.getElementById('voice-select');
        this.rateSlider = document.getElementById('rate-slider');
        this.rateValue = document.getElementById('rate-value');

        // State
        this.isListening = false;
        this.isSpeaking = false;
        this.conversationHistory = [];
        this.voices = [];
        this.selectedVoice = null;
        this.speechRate = 1.0;

        // Speech Recognition (STT)
        this.recognition = null;
        this.initSpeechRecognition();

        // Speech Synthesis (TTS)
        this.synth = window.speechSynthesis;
        this.initVoices();

        // Event listeners
        this.setupEventListeners();

        // Check LM Studio connection
        this.checkConnection();

        // Load conversation from cache
        this.loadFromCache();
    }

    initSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            this.showError('Speech Recognition not supported. Please use Chrome or Edge.');
            this.voiceBtn.disabled = true;
            return;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';

        this.recognition.onstart = () => {
            this.isListening = true;
            this.updateStatus('listening', 'Listening...');
            this.voiceBtn.classList.add('listening');
            this.voiceBtn.querySelector('.btn-text').textContent = 'Listening...';
        };

        this.recognition.onresult = (event) => {
            const results = event.results;
            const transcript = results[results.length - 1][0].transcript;

            if (results[results.length - 1].isFinal) {
                this.handleUserSpeech(transcript);
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.isListening = false;
            this.resetVoiceButton();

            if (event.error === 'no-speech') {
                this.updateStatus('ready', 'No speech detected. Try again.');
            } else if (event.error === 'not-allowed') {
                this.showError('Microphone access denied. Please allow microphone access.');
            } else {
                this.updateStatus('error', `Error: ${event.error}`);
            }
        };

        this.recognition.onend = () => {
            this.isListening = false;
            this.resetVoiceButton();
        };
    }

    initVoices() {
        const loadVoices = () => {
            this.voices = this.synth.getVoices();
            this.voiceSelect.innerHTML = '';

            // Prefer English voices
            const englishVoices = this.voices.filter(v => v.lang.startsWith('en'));
            const sortedVoices = [...englishVoices, ...this.voices.filter(v => !v.lang.startsWith('en'))];

            sortedVoices.forEach((voice, index) => {
                const option = document.createElement('option');
                option.value = index;
                option.textContent = `${voice.name} (${voice.lang})`;
                this.voiceSelect.appendChild(option);
            });

            // Select first English voice by default
            if (englishVoices.length > 0) {
                this.selectedVoice = englishVoices[0];
                this.voiceSelect.value = this.voices.indexOf(englishVoices[0]);
            } else if (this.voices.length > 0) {
                this.selectedVoice = this.voices[0];
            }
        };

        loadVoices();
        if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = loadVoices;
        }
    }

    setupEventListeners() {
        this.voiceBtn.addEventListener('click', () => this.toggleListening());
        this.stopBtn.addEventListener('click', () => this.stopSpeaking());

        this.voiceSelect.addEventListener('change', (e) => {
            this.selectedVoice = this.voices[e.target.value];
        });

        this.rateSlider.addEventListener('input', (e) => {
            this.speechRate = parseFloat(e.target.value);
            this.rateValue.textContent = `${this.speechRate.toFixed(1)}x`;
        });

        // Keyboard shortcut: Space to toggle listening
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && e.target === document.body) {
                e.preventDefault();
                this.toggleListening();
            }
        });
    }

    toggleListening() {
        if (this.isSpeaking) {
            this.stopSpeaking();
        }

        if (this.isListening) {
            this.recognition.stop();
        } else {
            try {
                this.recognition.start();
            } catch (e) {
                console.error('Failed to start recognition:', e);
            }
        }
    }

    resetVoiceButton() {
        this.voiceBtn.classList.remove('listening');
        this.voiceBtn.querySelector('.btn-text').textContent = 'Press to Talk';
        if (!this.isSpeaking) {
            this.updateStatus('ready', 'Ready');
        }
    }

    async handleUserSpeech(transcript) {
        if (!transcript.trim()) return;

        // Add user message to UI
        this.addMessage('user', transcript);

        // Add to conversation history
        this.conversationHistory.push({
            role: 'user',
            content: transcript
        });

        // Save to cache
        this.saveToCache();

        // Send to AI
        this.updateStatus('processing', 'Thinking...');
        this.voiceBtn.disabled = true;

        try {
            const response = await this.sendToAI(transcript);

            // Add assistant response to history
            this.conversationHistory.push({
                role: 'assistant',
                content: response
            });

            // Save to cache
            this.saveToCache();

            // Add to UI and speak
            this.addMessage('assistant', response);
            this.speak(response);

        } catch (error) {
            console.error('AI Error:', error);
            this.addMessage('system', `Error: ${error.message}`);
            this.updateStatus('error', 'Error occurred');
            this.voiceBtn.disabled = false;
        }
    }

    async sendToAI(userMessage) {
        // Build messages with system prompt
        const messages = [
            {
                role: 'system',
                content: 'You are a helpful voice assistant. Keep your responses concise and conversational since they will be spoken aloud. Aim for clear, natural-sounding responses.'
            },
            ...this.conversationHistory.slice(-10) // Keep last 10 messages for context
        ];

        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ messages })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.details || 'Failed to get AI response');
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    speak(text) {
        // Cancel any ongoing speech
        this.synth.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        if (this.selectedVoice) {
            utterance.voice = this.selectedVoice;
        }

        utterance.rate = this.speechRate;
        utterance.pitch = 1;
        utterance.volume = 1;

        utterance.onstart = () => {
            this.isSpeaking = true;
            this.updateStatus('speaking', 'Speaking...');
            this.stopBtn.disabled = false;
        };

        utterance.onend = () => {
            this.isSpeaking = false;
            this.updateStatus('ready', 'Ready');
            this.stopBtn.disabled = true;
            this.voiceBtn.disabled = false;
        };

        utterance.onerror = (event) => {
            console.error('Speech synthesis error:', event);
            this.isSpeaking = false;
            this.updateStatus('error', 'Speech error');
            this.stopBtn.disabled = true;
            this.voiceBtn.disabled = false;
        };

        this.synth.speak(utterance);
    }

    stopSpeaking() {
        this.synth.cancel();
        this.isSpeaking = false;
        this.updateStatus('ready', 'Ready');
        this.stopBtn.disabled = true;
        this.voiceBtn.disabled = false;
    }

    addMessage(role, content) {
        // Remove welcome message if present
        const welcome = this.chatContainer.querySelector('.welcome-message');
        if (welcome) {
            welcome.remove();
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;

        const labelDiv = document.createElement('div');
        labelDiv.className = 'message-label';
        labelDiv.textContent = role === 'user' ? 'You' : role === 'assistant' ? 'AI' : 'System';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.textContent = content;

        messageDiv.appendChild(labelDiv);
        messageDiv.appendChild(contentDiv);

        this.chatContainer.appendChild(messageDiv);
        this.chatContainer.scrollTop = this.chatContainer.scrollHeight;
    }

    updateStatus(state, text) {
        this.statusEl.textContent = text;
        this.statusEl.className = `status ${state}`;
    }

    showError(message) {
        this.updateStatus('error', message);
        this.addMessage('system', message);
    }

    async checkConnection() {
        try {
            const response = await fetch('/api/health');
            const data = await response.json();

            if (data.status === 'ok') {
                this.connectionStatusEl.textContent = 'LM Studio Connected';
                this.connectionStatusEl.className = 'connection connected';
            }
        } catch (error) {
            this.connectionStatusEl.textContent = 'LM Studio Disconnected';
            this.connectionStatusEl.className = 'connection disconnected';
        }
    }

    // Cache management
    saveToCache() {
        try {
            const cacheData = {
                conversationHistory: this.conversationHistory,
                timestamp: Date.now()
            };
            localStorage.setItem('voiceAgentCache', JSON.stringify(cacheData));
        } catch (e) {
            console.warn('Failed to save to cache:', e);
        }
    }

    loadFromCache() {
        try {
            const cached = localStorage.getItem('voiceAgentCache');
            if (cached) {
                const data = JSON.parse(cached);
                // Only load if cache is less than 1 hour old
                if (Date.now() - data.timestamp < 3600000) {
                    this.conversationHistory = data.conversationHistory || [];

                    // Restore messages to UI
                    this.conversationHistory.forEach(msg => {
                        this.addMessage(msg.role, msg.content);
                    });

                    if (this.conversationHistory.length > 0) {
                        this.addMessage('system', 'Previous conversation restored from cache.');
                    }
                }
            }
        } catch (e) {
            console.warn('Failed to load from cache:', e);
        }
    }

    clearCache() {
        localStorage.removeItem('voiceAgentCache');
        this.conversationHistory = [];
        this.chatContainer.innerHTML = `
            <div class="welcome-message">
                <p>👋 Welcome! Click the microphone button and start speaking.</p>
                <p>The AI will listen, think, and respond with voice.</p>
            </div>
        `;
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.voiceAgent = new VoiceAgent();
});