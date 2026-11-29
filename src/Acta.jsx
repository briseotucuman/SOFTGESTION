import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from './supabase.js'
import { MARCA } from './marca.js'

const fondo = 'linear-gradient(160deg, #eaf2ff 0%, #d5e4fb 100%)'
const caja = { background: '#fff', borderRadius: 20, boxShadow: '0 20px 40px -18px rgba(37,99,235,0.35)', padding: 22, marginBottom: 14 }
const fmt = f => f ? new Date(String(f).slice(0, 10) + 'T00:00:00').toLocaleDateString('es-AR') : ''

// Página pública: el cliente revisa el acta de inspección de calidad y la firma u observa
export default function Acta() {
  const { token } = useParams()
  const [a, setA] = useState(null)
  const [nombre, setNombre] = useState('')
  const [comentario, setComentario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const { data, error: e } = await supabase.rpc('inspeccion_publica', { p_token: token })
    if (e) return setError('El sistema todavía no está habilitado. Avisá a administración.')
    setA(data)
  }, [token])
  useEffect(() => { cargar() }, [cargar])

  const responder = async accion => {
    setError('')
    if (!nombre.trim()) return setError('Escribí tu nombre y cargo.')
    if (accion === 'observar' && !comentario.trim()) return setError('Contanos qué observás.')
    setEnviando(true)
    const { data, error: e } = await supabase.rpc('responder_inspeccion', { p_token: token, p_accion: accion, p_nombre: nombre, p_comentario: comentario })
    setEnviando(false)
    if (e || !data?.ok) return setError(data?.error || 'No se pudo registrar. Probá de nuevo.')
    cargar()
  }

  const base = { minHeight: '100vh', background: fondo, padding: '20px 12px', fontFamily: "'IBM Plex Sans', 'Segoe UI', sans-serif", display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }
  if (error && !a) return <div style={base}><div style={{ ...caja, maxWidth: 420, color: '#be123c', textAlign: 'center' }}>{error}</div></div>
  if (!a) return <div style={base}><div style={{ ...caja, maxWidth: 420, textAlign: 'center' }}>Cargando…</div></div>
  if (!a.ok) return <div style={base}><div style={{ ...caja, maxWidth: 420, textAlign: 'center' }}><b>Enlace no válido</b><p style={{ color: '#64748b' }}>Pedí a {MARCA.fantasia} que te reenvíe el acta.</p></div></div>

  const pendiente = a.estado === 'enviada'
  const nc = a.nota == null ? '#64748b' : a.nota >= 8 ? '#15803d' : a.nota >= 6 ? '#b45309' : '#be123c'
  return (
    <div style={base}>
      <div style={{ maxWidth: 720, width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <img src="/logo.jpg" alt={MARCA.fantasia} style={{ height: 50, borderRadius: 12, background: '#fff', padding: 5 }} />
          <div style={{ fontWeight: 700, color: '#1e40af', marginTop: 4 }}>{MARCA.fantasia}</div>
        </div>
        <div style={caja}>
          <div style={{ fontSize: 13, color: '#64748b' }}>Acta de inspección de calidad</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{a.cliente}</div>
          <div style={{ color: '#334155' }}>Fecha: <b>{fmt(a.fecha)}</b>{a.inspector ? <> · Inspector: <b>{a.inspector}</b></> : null}</div>
          {a.nota != null && <div style={{ marginTop: 12, fontSize: 14, color: '#64748b' }}>Nota general <span style={{ fontSize: 30, fontWeight: 800, color: nc, marginLeft: 6 }}>{a.nota}</span><span style={{ color: '#94a3b8' }}> / 10</span></div>}
          {a.estado === 'firmada' && <div style={{ marginTop: 14, background: '#dcfce7', color: '#166534', borderRadius: 12, padding: '10px 14px', fontWeight: 600 }}>✓ Firmada por {a.firmado_por} el {fmt(a.firmado_en)}{a.comentario ? ` · «${a.comentario}»` : ''}</div>}
          {a.estado === 'observada' && <div style={{ marginTop: 14, background: '#ffe4e6', color: '#9f1239', borderRadius: 12, padding: '10px 14px' }}>Enviaste una observación el {fmt(a.firmado_en)}: «{a.comentario}». {MARCA.fantasia} la va a revisar.</div>}
        </div>
        <div style={caja}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Puntos controlados</div>
          {(a.items || []).map((it, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '7px 0', borderBottom: '1px solid #f1f5f9', fontSize: 14 }}>
              <span style={{ color: it.ok ? '#15803d' : '#be123c', fontWeight: 700, width: 22 }}>{it.ok ? '✓' : '✗'}</span>
              <div><div style={{ fontWeight: 600 }}>{it.texto}</div>{it.obs && <div style={{ color: '#64748b', fontSize: 13 }}>{it.obs}</div>}</div>
            </div>
          ))}
          {a.hallazgos && <div style={{ marginTop: 12, fontSize: 14 }}><b>Hallazgos y acciones correctivas:</b><div style={{ color: '#334155', whiteSpace: 'pre-wrap' }}>{a.hallazgos}</div></div>}
        </div>
        {pendiente && (
          <div style={caja}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Tu conformidad</div>
            <input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Tu nombre y cargo" style={{ width: '100%', boxSizing: 'border-box', padding: 12, fontSize: 16, borderRadius: 12, border: '1px solid #cbd5e1', marginBottom: 8 }} />
            <textarea value={comentario} onChange={e => setComentario(e.target.value)} placeholder="Comentario (obligatorio si observás)" style={{ width: '100%', boxSizing: 'border-box', padding: 12, fontSize: 15, borderRadius: 12, border: '1px solid #cbd5e1', minHeight: 70 }} />
            {error && <div style={{ color: '#be123c', marginTop: 8 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
              <button disabled={enviando} onClick={() => responder('firmar')} style={{ flex: '1 1 160px', padding: 14, fontSize: 16, fontWeight: 700, color: '#fff', background: '#16a34a', border: 0, borderRadius: 14, cursor: 'pointer' }}>Firmar conforme</button>
              <button disabled={enviando} onClick={() => responder('observar')} style={{ flex: '1 1 160px', padding: 14, fontSize: 16, fontWeight: 700, color: '#9f1239', background: '#fff', border: '1px solid #fda4af', borderRadius: 14, cursor: 'pointer' }}>Observar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
