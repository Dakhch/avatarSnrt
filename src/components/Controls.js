'use client';
import { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000';

export default function Controls({ onSignDetected, isListening, setIsListening }) {
  const [inputText, setInputText] = useState('');
  const [error, setError] = useState('');

  const fetchSign = async (text) => {
    try {
      setError('');
      const res = await axios.post(`${API}/text-to-sign`, { text });
      if (res.data.success) {
        onSignDetected(res.data.frames, res.data.text);
      } else {
        setError(`Signe "${text}" non trouvé dans le dataset`);
      }
    } catch (e) {
      setError('Erreur de connexion au backend');
    }
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError('Navigateur non supporté'); return; }

    const recognition = new SR();
    recognition.lang = 'ar-MA';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = async (event) => {
      const text = event.results[0][0].transcript;
      await fetchSign(text);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => {
      setIsListening(false);
      setError('Erreur micro');
    };
    recognition.start();
  };

  const handleSubmit = async () => {
    if (!inputText.trim()) return;
    await fetchSign(inputText.trim());
    setInputText('');
  };

  return (
    <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4 flex flex-col gap-4">
      <h2 className="text-sm font-semibold text-gray-400">🎮 Contrôles</h2>

      <div className="flex flex-col items-center gap-2">
        <button
          onClick={startVoice}
          disabled={isListening}
          className={`w-20 h-20 rounded-full text-3xl transition-all shadow-lg
            ${isListening
              ? 'bg-red-500 animate-pulse cursor-not-allowed'
              : 'bg-blue-500 hover:bg-blue-400 hover:scale-105'
            }`}
        >
          {isListening ? '⏹' : '🎤'}
        </button>
        <span className="text-xs text-gray-400">
          {isListening ? 'Écoute en cours...' : 'Parle en Darija / Arabe'}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-gray-600"></div>
        <span className="text-xs text-gray-500">ou</span>
        <div className="flex-1 h-px bg-gray-600"></div>
      </div>

      <div className="flex flex-col gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="اكتب كلمة بالعربية..."
          className="bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-right"
          dir="rtl"
        />
        <button
          onClick={handleSubmit}
          className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-2 font-semibold transition-all"
        >
          Traduire →
        </button>
      </div>

      {error && (
        <div className="bg-red-900 border border-red-700 rounded-xl p-3 text-red-300 text-sm text-center">
          {error}
        </div>
      )}
    </div>
  );
}