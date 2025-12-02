import React, { useState } from 'react';

interface ApiKeyModalProps {
  onSave: (key: string) => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onSave }) => {
  const [key, setKey] = useState('');

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-700 p-6 rounded-xl shadow-2xl max-w-md w-full">
        <h2 className="text-xl font-bold text-white mb-2">Enter Gemini API Key</h2>
        <p className="text-slate-400 text-sm mb-4">
          To use the <span className="text-purple-400 font-semibold">Gemini 3.0 Thinking Mode</span> for advanced market predictions, an API key is required. 
          The key is stored only in memory.
        </p>
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="AIzaSy..."
          className="w-full bg-slate-800 border border-slate-600 rounded p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none mb-4"
        />
        <div className="flex justify-end gap-3">
           <a 
            href="https://aistudio.google.com/app/apikey" 
            target="_blank" 
            rel="noreferrer"
            className="text-blue-400 text-sm hover:underline self-center mr-auto"
           >
             Get Key
           </a>
           <button
             onClick={() => { if(key) onSave(key); }}
             disabled={!key}
             className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white px-4 py-2 rounded font-medium transition-colors"
           >
             Start App
           </button>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;
