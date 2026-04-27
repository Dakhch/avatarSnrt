'use client';
import { useState, useCallback } from 'react';
import Avatar from '@/components/Avatar';
import Controls from '@/components/Controls';
import Dictionary from '@/components/Dictionary';

export default function Home() {
  const [frames, setFrames]           = useState(null);
  const [isPlaying, setIsPlaying]     = useState(false);
  const [currentText, setCurrentText] = useState('');
  const [isListening, setIsListening] = useState(false);

  const handleSignDetected = useCallback((framesData, text) => {
    if (!framesData || framesData.length === 0) return;

    // Stopper puis relancer l'animation
    setIsPlaying(false);
    setTimeout(() => {
      setFrames(framesData);
      setCurrentText(text);
      setIsPlaying(true);
      const duration = framesData.length * 33 + 800;
      setTimeout(() => setIsPlaying(false), duration);
    }, 80);
  }, []);

  return (
    <main className="min-h-screen bg-gray-900 text-white flex flex-col">
      <header className="bg-gray-800 border-b border-blue-500 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🤟</span>
          <div>
            <h1 className="text-xl font-bold text-blue-400">HandTalk Darija</h1>
            <p className="text-xs text-gray-400">Darija → Langue des Signes Marocaine</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`}></div>
          <span className="text-sm text-gray-400">{isListening ? 'Écoute...' : 'Prêt'}</span>
        </div>
      </header>

      <div className="flex flex-1 gap-4 p-4 overflow-hidden">
        <div className="flex-[2] bg-gray-800 rounded-2xl border border-gray-700 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-gray-700 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-400">👤 Avatar MSL</h2>
            {isPlaying && (
              <span className="text-xs text-green-400 animate-pulse">▶ Animation en cours...</span>
            )}
          </div>
          <div className="flex-1">
            <Avatar frames={frames} isPlaying={isPlaying} />
          </div>
          {currentText && (
            <div className="p-3 bg-blue-900 border-t border-blue-700 text-center">
              <span className="text-blue-300 font-bold text-lg" dir="rtl">
                🤟 {currentText}
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col gap-4 min-w-[280px]">
          <Controls
            onSignDetected={handleSignDetected}
            isListening={isListening}
            setIsListening={setIsListening}
          />
          <Dictionary onSelectSign={handleSignDetected} />
        </div>
      </div>
    </main>
  );
}