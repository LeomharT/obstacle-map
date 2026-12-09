import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import App from './app/App';
import './index.css';

const root = createRoot(document.querySelector('#root')!);
root.render(
  <StrictMode>
    <Toaster position='top-center' />
    <App />
  </StrictMode>,
);
