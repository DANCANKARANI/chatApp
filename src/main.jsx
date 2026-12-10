import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { AuthContextProvider } from './context/AuthContext.jsx'
import { ChatContextProvider} from './context/ChatContext.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(

    <AuthContextProvider>
        <ChatContextProvider>
        <React.StrictMode>
        <App />
        </React.StrictMode>
        </ChatContextProvider>

    </AuthContextProvider>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch((error) => {
      console.error('Service worker registration failed:', error);
    });
  });
}
