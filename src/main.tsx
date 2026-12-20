import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { App } from './App.tsx'
import { routes } from './routes.tsx'
import { createServices } from './services/services.ts'
import './styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <App router={createBrowserRouter(routes)} services={createServices(window)} />
  </StrictMode>,
)
