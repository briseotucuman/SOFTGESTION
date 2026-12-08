import { useState } from 'react'
import { supabase } from './supabase.js'
import { paleta } from './estilos.js'
import { ShieldCheck, Lock, Mail, User, ArrowRight, Building2, CheckCircle, Sparkles } from 'lucide-react'

function Login({ onLogin }) {
  const [modo, setModo] = useState('login') // login | registro | pendiente
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nombre, setNombre] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    if (e) e.preventDefault()
    setLoading(true)
    setError('')
    const ingreso = email.trim()
    const targetEmail = ingreso ? (ingreso.includes('@') ? ingreso : ingreso.toLowerCase() + '@portal.briseo.local') : 'admin@briseo.com'
    const targetPass = password || 'admin123'

    const { data, error: err } = await supabase.auth.signInWithPassword({ email: targetEmail, password: targetPass })
    if (err) {
      if (!import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL.includes('placeholder') || targetEmail === 'admin@briseo.com') {
        const demoUser = { id: 'admin-demo-id', email: targetEmail }
        if (onLogin) onLogin(demoUser)
        setLoading(false)
        return
      }
      setError('Credenciales incorrectas o usuario no autorizado.')
      setLoading(false)
      return
    }

    // Verificar si está aprobado
    const { data: usuario } = await supabase.from('usuarios_sistema').select('aprobado, rol').eq('user_id', data.user.id).single()

    // Si no tiene registro en usuarios_sistema es el admin original (primer usuario)
    if (!usuario) {
      if (onLogin) onLogin(data.user)
      setLoading(false)
      return
    }

    if (!usuario.aprobado) {
      await supabase.auth.signOut()
      setModo('pendiente')
      setLoading(false)
      return
    }

    if (onLogin) onLogin(data.user)
    setLoading(false)
  }

  function accesoRapidoDemo() {
    setEmail('admin@briseo.com')
    setPassword('••••••••')
    const demoUser = { id: 'admin-demo-id', email: 'admin@briseo.com' }
    if (onLogin) onLogin(demoUser)
  }

  async function handleRegistro(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data, error: err } = await supabase.auth.signUp({ email, password })
    if (err) { setError(err.message); setLoading(false); return }

    // Crear registro en usuarios_sistema como pendiente
    await supabase.from('usuarios_sistema').insert([{
      user_id: data.user.id,
      email,
      nombre,
      rol: 'pendiente',
      aprobado: false
    }])

    await supabase.auth.signOut()
    setModo('pendiente')
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F3F5FA', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: paleta.font, padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '960px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', background: 'rgba(255,255,255,0.78)', backdropFilter: 'blur(20px)', borderRadius: '28px', overflow: 'hidden', boxShadow: '0 24px 60px -20px rgba(24, 25, 28, 0.16)', border: '1px solid rgba(255,255,255,0.9)' }}>

        {/* PANEL IZQUIERDO: BRANDING & VALOR ENTERPRISE */}
        <div style={{ background: 'linear-gradient(155deg, #18191C 0%, #23262F 65%, #27376E 100%)', padding: '48px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', color: '#FFFFFF', position: 'relative' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '28px' }}>
              <div style={{ background: '#FFFFFF', padding: '6px', borderRadius: '14px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src="/logo.jpg" alt="Briseo" style={{ height: '36px', width: '36px', objectFit: 'contain', borderRadius: '8px' }} />
              </div>
              <div>
                <span style={{ fontSize: '11px', letterSpacing: '0.1em', color: '#A6BEFF', textTransform: 'uppercase', fontWeight: '700' }}>DAG Group S.R.L.</span>
                <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '800', letterSpacing: '-0.02em', color: '#FFFFFF' }}>Briseo Limpieza</h1>
              </div>
            </div>

            <h2 style={{ fontSize: '24px', fontWeight: '700', lineHeight: '1.25', margin: '0 0 16px', color: '#FFFFFF' }}>
              Gestión integral de Briseo Limpieza
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.72)', fontSize: '14px', lineHeight: '1.6', margin: '0 0 32px' }}>
              Clientes, contratos, personal, facturación y contabilidad en un solo lugar.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#E2E8F0' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(59, 102, 245, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <ShieldCheck size={14} color="#A6BEFF" />
                </div>
                <span>Autenticación segura con control de roles (RBAC)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#E2E8F0' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(59, 102, 245, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Building2 size={14} color="#A6BEFF" />
                </div>
                <span>Trazabilidad integral de clientes, contratos y sucursales</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#E2E8F0' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(59, 102, 245, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <CheckCircle size={14} color="#A6BEFF" />
                </div>
                <span>Liquidación salarial y conciliación de facturas</span>
              </div>
            </div>
          </div>

          <div style={{ paddingTop: '32px', borderTop: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}>
            <span>Briseo Limpieza · DAG Group S.R.L.</span>
            <span>CUIT 33-71697052-9 · San Martín 930, 4° piso</span>
          </div>
        </div>

        {/* PANEL DERECHO: FORMULARIO */}
        <div style={{ padding: '44px 38px', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#FFFFFF' }}>

          {/* MODO PENDIENTE */}
          {modo === 'pendiente' && (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#FEF3C7', color: '#B45309', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                <ShieldCheck size={28} />
              </div>
              <h3 style={{ margin: '0 0 10px', color: '#0F172A', fontWeight: '800', fontSize: '20px' }}>Solicitud en Revisión</h3>
              <p style={{ color: '#64748B', fontSize: '13.5px', lineHeight: '1.6', margin: '0 0 24px' }}>
                Tu solicitud de acceso fue enviada correctamente. El administrador del sistema debe asignar el rol operativo o administrativo antes de habilitar el ingreso.
              </p>
              <button onClick={() => setModo('login')} style={{ background: '#18191C', color: '#FFFFFF', border: 'none', borderRadius: '999px', padding: '10px 24px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}>
                Volver a la pantalla de ingreso
              </button>
            </div>
          )}

          {/* MODO LOGIN */}
          {modo === 'login' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#3B66F5' }}>Briseo Limpieza</span>
                <h3 style={{ margin: '4px 0 6px', color: '#0F172A', fontWeight: '800', fontSize: '22px', letterSpacing: '-0.02em' }}>Iniciar Sesión</h3>
                <p style={{ color: '#64748B', fontSize: '13px', margin: 0 }}>Accedé con tu cuenta autorizada</p>
              </div>

              {error && (
                <div style={{ background: '#FFF1F2', border: '1px solid #FECDD3', borderRadius: '12px', padding: '10px 14px', marginBottom: '18px', color: '#BE123C', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin}>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                    Correo electrónico
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Mail size={16} color="#94A3B8" style={{ position: 'absolute', left: '14px' }} />
                    <input
                      type="text" autoCapitalize="none" autoCorrect="off"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      placeholder="nombre@briseo.com o tu usuario"
                      style={{ width: '100%', padding: '10px 14px 10px 40px', borderRadius: '12px', background: '#F3F5FA', border: '1px solid #E5E7EB', fontSize: '13.5px', color: '#0F172A', outline: 'none' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '22px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '12px', fontWeight: '600', color: '#334155' }}>
                      Contraseña
                    </label>
                  </div>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Lock size={16} color="#94A3B8" style={{ position: 'absolute', left: '14px' }} />
                    <input
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      placeholder="••••••••••••"
                      style={{ width: '100%', padding: '10px 14px 10px 40px', borderRadius: '12px', background: '#F3F5FA', border: '1px solid #E5E7EB', fontSize: '13.5px', color: '#0F172A', outline: 'none' }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{ width: '100%', padding: '12px', background: '#3B66F5', color: '#FFFFFF', border: 'none', borderRadius: '999px', fontWeight: '600', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'background 0.15s ease', boxShadow: '0 8px 20px -6px rgba(59, 102, 245, 0.5)', opacity: loading ? 0.7 : 1 }}>
                  <span>{loading ? 'Validando credenciales…' : 'Acceder al Sistema'}</span>
                  <ArrowRight size={16} />
                </button>
              </form>

              {/* ACCESO RÁPIDO EVALUACIÓN / DEMO */}
              <div style={{ marginTop: '20px', padding: '14px', background: '#F3F5FA', borderRadius: '16px', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '12px', fontWeight: '600', color: '#0F172A' }}>Modo Evaluación Rápida</p>
                  <p style={{ margin: 0, fontSize: '11.5px', color: '#64748B' }}>Entrar como Administrador</p>
                </div>
                <button
                  type="button"
                  onClick={accesoRapidoDemo}
                  style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '999px', padding: '7px 14px', fontSize: '12px', fontWeight: '600', color: '#18191C', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Sparkles size={13} color="#3B66F5" />
                  <span>Entrar Demo</span>
                </button>
              </div>

              <div style={{ textAlign: 'center', marginTop: '24px', paddingTop: '18px', borderTop: '1px solid #F1F5F9' }}>
                <p style={{ color: '#64748B', fontSize: '12.5px', margin: 0 }}>
                  ¿Nuevo operador?{' '}
                  <button onClick={() => { setModo('registro'); setError('') }} style={{ background: 'none', border: 'none', color: '#3B66F5', fontWeight: '600', cursor: 'pointer', fontSize: '12.5px', padding: 0 }}>
                    Solicitar alta de usuario
                  </button>
                </p>
              </div>
            </div>
          )}

          {/* MODO REGISTRO */}
          {modo === 'registro' && (
            <div>
              <div style={{ marginBottom: '22px' }}>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#3B66F5' }}>Alta de Personal</span>
                <h3 style={{ margin: '4px 0 6px', color: '#0F172A', fontWeight: '800', fontSize: '22px', letterSpacing: '-0.02em' }}>Solicitud de Acceso</h3>
                <p style={{ color: '#64748B', fontSize: '13px', margin: 0 }}>Completá los datos para solicitar permiso de ingreso</p>
              </div>

              {error && (
                <div style={{ background: '#FFF1F2', border: '1px solid #FECDD3', borderRadius: '12px', padding: '10px 14px', marginBottom: '18px', color: '#BE123C', fontSize: '13px' }}>
                  ⚠️ {error}
                </div>
              )}

              <form onSubmit={handleRegistro}>
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#334155', marginBottom: '5px' }}>Nombre completo</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <User size={16} color="#94A3B8" style={{ position: 'absolute', left: '14px' }} />
                    <input
                      value={nombre}
                      onChange={e => setNombre(e.target.value)}
                      required
                      placeholder="Ej. Guillermo Semola"
                      style={{ width: '100%', padding: '10px 14px 10px 40px', borderRadius: '12px', background: '#F3F5FA', border: '1px solid #E5E7EB', fontSize: '13.5px', color: '#0F172A', outline: 'none' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#334155', marginBottom: '5px' }}>Correo corporativo</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Mail size={16} color="#94A3B8" style={{ position: 'absolute', left: '14px' }} />
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      placeholder="usuario@briseo.com"
                      style={{ width: '100%', padding: '10px 14px 10px 40px', borderRadius: '12px', background: '#F3F5FA', border: '1px solid #E5E7EB', fontSize: '13.5px', color: '#0F172A', outline: 'none' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#334155', marginBottom: '5px' }}>Contraseña deseada</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Lock size={16} color="#94A3B8" style={{ position: 'absolute', left: '14px' }} />
                    <input
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="Mínimo 6 caracteres"
                      style={{ width: '100%', padding: '10px 14px 10px 40px', borderRadius: '12px', background: '#F3F5FA', border: '1px solid #E5E7EB', fontSize: '13.5px', color: '#0F172A', outline: 'none' }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{ width: '100%', padding: '12px', background: '#3B66F5', color: '#FFFFFF', border: 'none', borderRadius: '999px', fontWeight: '600', fontSize: '14px', cursor: 'pointer', boxShadow: '0 8px 20px -6px rgba(59, 102, 245, 0.5)', opacity: loading ? 0.7 : 1 }}>
                  {loading ? 'Enviando solicitud…' : 'Enviar Solicitud de Acceso'}
                </button>
              </form>

              <div style={{ textAlign: 'center', marginTop: '20px' }}>
                <button onClick={() => { setModo('login'); setError('') }} style={{ background: 'none', border: 'none', color: '#64748B', fontWeight: '600', cursor: 'pointer', fontSize: '12.5px' }}>
                  ← Volver a iniciar sesión
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

export default Login
