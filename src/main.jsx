import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import 'katex/dist/katex.min.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { CourseProvider } from './context/CourseContext.jsx'
import { ProgressProvider } from './context/ProgressContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <CourseProvider>
        <ProgressProvider>
          <App />
        </ProgressProvider>
      </CourseProvider>
    </AuthProvider>
  </StrictMode>,
)
