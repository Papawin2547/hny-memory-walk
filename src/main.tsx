import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { CharacterPreviewStage } from './scene/CharacterPreviewStage';

const isCharacterPreview =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === 'characters';

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isCharacterPreview ? <CharacterPreviewStage /> : <App />}</StrictMode>
);
