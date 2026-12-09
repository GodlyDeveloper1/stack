import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes, Link } from 'react-router-dom'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { config } from './lib/chain'
import { Nav, Footer } from './components/Chrome'
import Home from './pages/Home'
import { Investors, Curators, Security, Pricing, Faq, About, Terms, Privacy } from './pages/Marketing'
import Docs from './pages/Docs'
import { Dashboard, Explore, Leaderboard, History, Portfolio, Create } from './pages/App'
import { Try, Deploy } from './pages/Operate'
import './styles.css'

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } })

function NotFound() {
  return <div className="wrap stackv" style={{ padding: '120px var(--gut)', gap: 24 }}><h1>Nothing stacked here.</h1><Link className="btn yellow" to="/">Go home</Link></div>
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WagmiProvider config={config}>
      <QueryClientProvider client={qc}>
        <BrowserRouter>
          <Nav />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/investors" element={<Investors />} />
              <Route path="/curators" element={<Curators />} />
              <Route path="/security" element={<Security />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/faq" element={<Faq />} />
              <Route path="/about" element={<About />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/docs" element={<Docs />} />
              <Route path="/try" element={<Try />} />
              <Route path="/deploy" element={<Deploy />} />
              <Route path="/app" element={<Dashboard />} />
              <Route path="/app/explore" element={<Explore />} />
              <Route path="/app/leaderboard" element={<Leaderboard />} />
              <Route path="/app/history" element={<History />} />
              <Route path="/app/create" element={<Create />} />
              <Route path="/app/p/:address" element={<Portfolio />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </BrowserRouter>
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>,
)
