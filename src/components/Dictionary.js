'use client';
import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000';

export default function Dictionary({ onSelectSign }) {
  const [words, setWords] = useState([]);
  const [search, setSearch] = useState('');
  const [filtered, setFiltered] = useState([]);

  useEffect(() => {
    axios.get(`${API}/dictionary`).then(res => {
      setWords(res.data);
      setFiltered(res.data.slice(0, 50));
    });
  }, []);

  useEffect(() => {
    if (!search) {
      setFiltered(words.slice(0, 50));
    } else {
      const results = words.filter(w =>
        w.text.includes(search)
      ).slice(0, 50);
      setFiltered(results);
    }
  }, [search, words]);

  const handleSelect = async (word) => {
    try {
      const res = await axios.post(`${API}/text-to-sign`, { text: word.text });
      if (res.data.success) {
        onSelectSign(res.data.frames, res.data.text);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-gray-800 rounded-2xl border border-gray-700 flex flex-col flex-1 overflow-hidden">
      <div className="p-3 border-b border-gray-700">
        <h2 className="text-sm font-semibold text-gray-400">
          📖 Dataset MSL ({words.length} signes)
        </h2>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث عن كلمة..."
          className="mt-2 w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500 text-right"
          dir="rtl"
        />
      </div>
      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
        {filtered.map((word) => (
          <button
            key={word.video_ID}
            onClick={() => handleSelect(word)}
            className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-700 transition-all text-left group border border-transparent hover:border-blue-500"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{word.video_ID}</span>
              <span className="text-white font-semibold" dir="rtl">{word.text}</span>
            </div>
            <span className="text-gray-500 group-hover:text-white text-xs">▶</span>
          </button>
        ))}
      </div>
    </div>
  );
}