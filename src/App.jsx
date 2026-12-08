import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { supabase } from './supabase.js'
import Login from './Login.jsx'
import Dashboard from './Dashboard.jsx'
import SolicitudInsumos from './SolicitudInsumos.jsx'
import Marcar from './Marcar.jsx'
import Validar from './Validar.jsx'
import Acta from './Acta.jsx'
import Servicio from './Servicio.jsx'
import PortalCliente from './PortalCliente.jsx'

function AppPrivada() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [reintento, setReintento] = useState(0)
  const [portal, setPortal] = useState(undefined) // undefined = verificando; null = usuario interno; objeto = cliente del portal

  useEffect(() => {
    supabase.auth.getSession()
      .then((res) => {
        setSession(res?.data?.session || null)
        setLoading(false)
      })
      .catch(() => {
        setLoading(false)
      })

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => {
      authListener?.subscription?.unsubscribe?.()
    }
  }, [])

  // Un usuario cliente va siempre a su portal; nunca al sistema interno
  const uid = session?.user?.id
  useEffect(() => {
    if (!uid || uid === 'admin-demo-id') { setPortal(undefined); return }
    let activo = true
    setPortal(undefined)
    supabase.rpc('mi_portal').then(({ data, error }) => { if (activo) setPortal(error ? 'error' : data?.es_portal ? data : null) })
    return () => { activo = false }
  }, [uid, reintento])

  if (loading) return (
    <div style={{
      minHeight: '100vh', background: '#16211D',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '15px', fontWeight: 500 }}>Cargando…</p>
    </div>
  )

  if (!session) return <Login onLogin={(user) => setSession({ user })} />
  if (session.user?.id === 'admin-demo-id') return <Dashboard user={session.user} />
  if (portal === undefined) return <div style={{ minHeight: '100vh', background: '#16211D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><p style={{ color: 'rgba(255,255,255,0.85)' }}>Cargando…</p></div>
  if (portal === 'error') return (
    <div style={{ minHeight: '100vh', background: '#16211D', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
      <p style={{ color: 'rgba(255,255,255,0.85)' }}>No se pudo verificar tu sesión. Revisá tu conexión.</p>
      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={() => setReintento(n => n + 1)} style={{ padding: '10px 18px', borderRadius: 10, border: 0, cursor: 'pointer', fontWeight: 600 }}>Reintentar</button>
        <button onClick={() => supabase.auth.signOut()} style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid #fff', background: 'transparent', color: '#fff', cursor: 'pointer' }}>Salir</button>
      </div>
    </div>)
  if (portal) return <PortalCliente perfil={portal} />

  return <Dashboard user={session.user} />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/solicitud-insumos" element={<SolicitudInsumos />} />
        <Route path="/marcar/:token" element={<Marcar />} />
        <Route path="/validar/:token" element={<Validar />} />
        <Route path="/acta/:token" element={<Acta />} />
        <Route path="/servicio/:token" element={<Servicio />} />
        <Route path="*" element={<AppPrivada />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App

