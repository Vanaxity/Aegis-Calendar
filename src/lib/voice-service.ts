
export const VoiceService = {
    isSupported: () => {
        return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    },

    startListening: (onResult: (text: string) => void, onError: (error: any) => void, onEnd: () => void) => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

        if (!SpeechRecognition) {
            onError("Neural Bridge Offline: No voice engines found.");
            return null;
        }

        const recognition = new SpeechRecognition();

        // Solid Free Configuration
        recognition.continuous = false; // Stop after one phrase
        recognition.interimResults = false; // Only final results
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
            const text = event.results[0][0].transcript;
            if (text) {
                onResult(text);
            }
        };

        recognition.onerror = (event: any) => {
            // Check for specific common errors
            if (event.error === 'not-allowed') {
                onError("Microphone access denied.");
            } else if (event.error === 'no-speech') {
                // Ignore no-speech to avoid annoying alerts
                onEnd();
            } else {
                onError(event.error);
            }
        };

        recognition.onend = () => {
            onEnd();
        };

        try {
            recognition.start();
        } catch (e) {
            console.error("Voice Start Error:", e);
        }

        return recognition;
    }
}
// Force rebuild suffix: Neural Bridge Active
