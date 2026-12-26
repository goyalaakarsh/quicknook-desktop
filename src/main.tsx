import React from 'react';
import ReactDOM from 'react-dom/client';
import NotepadApp from '@/components/NotepadApp';
import '@/app/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <NotepadApp />
  </React.StrictMode>
);
