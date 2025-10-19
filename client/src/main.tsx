import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './main.css'
import App from './component/App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
