/**
 * Toggle Web Speech API voice recognition for product search across mobile, tablet, and desktop.
 * Streams live transcripts, handles final fallback on stream end, and surfaces clear mic notices.
 */
export function toggleVoiceRecognition({
  recognitionRef,
  isListening,
  setIsListening,
  setVoiceNotice,
  onTranscript,
  onFinal,
  lang = 'en-IN',
}) {
  if (typeof window === 'undefined') return;

  if (isListening && recognitionRef?.current) {
    try {
      recognitionRef.current.stop();
    } catch (_) {}
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    setVoiceNotice('Voice search is not supported in this browser. Try Chrome, Edge, or Safari.');
    return;
  }

  if (window.isSecureContext === false) {
    setVoiceNotice('Voice search requires a secure HTTPS or localhost connection.');
    return;
  }

  try {
    if (recognitionRef?.current) {
      try {
        recognitionRef.current.abort();
      } catch (_) {}
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    if (recognitionRef) {
      recognitionRef.current = recognition;
    }

    let latestTranscript = '';
    let handledFinal = false;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceNotice('Listening... Speak a product name (e.g. "Pure Ghee", "Aata")');
    };

    recognition.onresult = (event) => {
      const results = Array.from(event.results || []);
      const combined = results
        .map((r) => r[0]?.transcript || '')
        .join(' ')
        .replace(/[.,!?;:।]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (combined) {
        latestTranscript = combined;
        if (onTranscript) onTranscript(combined);
      }

      const lastResult = results[results.length - 1];
      if (lastResult && lastResult.isFinal && combined && !handledFinal) {
        handledFinal = true;
        setIsListening(false);
        setVoiceNotice('');
        if (onFinal) onFinal(combined);
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error || '';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setVoiceNotice('Microphone permission blocked. Please allow mic access in browser settings.');
      } else if (code === 'audio-capture') {
        setVoiceNotice('No microphone detected on this device.');
      } else if (code === 'no-speech') {
        setVoiceNotice('Did not hear anything. Please tap the mic and speak clearly.');
      } else if (code === 'network') {
        setVoiceNotice('Voice search requires an active internet connection.');
      } else if (code !== 'aborted') {
        setVoiceNotice('Could not capture voice. Please try again.');
      }
      setIsListening(false);
      if (recognitionRef) recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      if (recognitionRef) recognitionRef.current = null;
      if (latestTranscript && !handledFinal) {
        handledFinal = true;
        setVoiceNotice('');
        if (onFinal) onFinal(latestTranscript);
      }
    };

    recognition.start();
  } catch (_) {
    setIsListening(false);
    setVoiceNotice('Could not start voice search. Please allow microphone permission.');
  }
}
