import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { DemoAuthProvider } from './context/DemoAuthContext';
import './styles/app.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DemoAuthProvider>
      <App />
    </DemoAuthProvider>
  </React.StrictMode>
);
