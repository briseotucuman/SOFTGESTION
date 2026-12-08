import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from './supabase.js'
import { MARCA } from './marca.js'
import { nombrePeriodo } from './informeAsistenciaUtils.js'

const fondo = 'linear-gradient(160deg, #eaf2ff 0%, #d5e4fb 100%)'
const caja = { background: '#fff', borderRadius: 20, boxShadow: '0 20px 40px -18px rgba(37,99,235,0.35)', padding: 20, marginBottom: 14 }
const th = { textAlign: 'left', padding: '6px 8px', fontSize: 11.5, color: '#1e40af', background: '#eff6ff', borderBottom: '1px solid #bfdbfe', whiteSpace: 'nowrap' }
const td = { padding: '5px 8px', fontSize: 13, borderBottom: '1px solid #f1f5f9' }
const fmt = f => f ? String(f).slice(0, 10).split('-').reverse().slice(0, 2).join('/') : ''
const chip = (bg, color) => ({ background: bg, color, borderRadius: 8, padding: '2px 8px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' })
const TIPOS = { trabajado: 'Trabajó', falta: 'Falta', licencia: 'Licencia', vacaciones: 'Vacaciones', enfermedad: 'Enfermedad' }
const periodos = () => { const o = [], d = new Date(); for (let i = 0; i < 4; i++) { o.push(d.toLocaleDateString('en-CA').slice(0, 7)); d.setDate(1); d.setMonth(d.getMonth() - 1) } return o }

// Página pública: el cliente ve el estado de su servicio y puede dejar observaciones (enlace privado por cliente)
export default function Servicio() {
  const { token } = useParams()
  return <VistaServicio
    cargarRpc={periodo => supabase.rpc('estado_servicio_publico', { p_token: token, p_periodo: periodo })}
    enviarRpc={(nombre, texto) => supabase.rpc('agregar_observacion_servicio', { p_token: token, p_nombre: nombre, p_texto: texto })} />
}

// Vista compartida por el enlace privado y por el portal con usuario y contraseña
export function VistaServicio({ cargarRpc, enviarRpc, nombreInicial = '', onSalir = null }) {
  const [periodo, setPeriodo] = useState(null)
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [nombre, setNombre] = useState(() => { try { return nombreInicial || localStorage.getItem('servicio_nombre') || '' } catch { return nombreInicial } })
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [msg, setMsg] = useState('')
  const [abierto, setAbierto] = useState(null)

  const cargar = useCallback(async () => {
    const { data, error: e } = await cargarRpc(periodo)
    if (e) return setError('El servicio de consulta todavía no está habilitado. Avisá a administración.')
    setD(data)
  }, [cargarRpc, periodo])
  useEffect(() => { cargar(); const t = setInterval(cargar, 60000); return () => clearInterval(t) }, [cargar])

  const enviar = async () => {
    setMsg('')
    if (!nombre.trim()) return setMsg('Escribí tu nombre.')
    if (!texto.trim()) return setMsg('Escribí tu observación.')
    setEnviando(true)
    const { data, error: e } = await enviarRpc(nombre, texto)
    setEnviando(false)
    if (e || !data?.ok) return setMsg(data?.error || 'No se pudo enviar. Probá de nuevo.')
    try { localStorage.setItem('servicio_nombre', nombre) } catch { /* sin almacenamiento */ }
    setTexto(''); setMsg('✓ Recibimos tu observación. Te responderemos a la brevedad.'); cargar()
  }

  const base = { minHeight: '100vh', background: fondo, padding: '20px 12px', fontFamily: "'IBM Plex Sans', 'Segoe UI', sans-serif", display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }
  if (error && !d) return <div style={base}><div style={{ ...caja, maxWidth: 420, color: '#be123c', textAlign: 'center' }}>{error}</div></div>
  if (!d) return <div style={base}><div style={{ ...caja, maxWidth: 420, textAlign: 'center' }}>Cargando…</div></div>
  if (!d.ok) return <div style={base}><div style={{ ...caja, maxWidth: 420, textAlign: 'center' }}><b>Enlace no válido</b><p style={{ color: '#64748b' }}>Pedí a {MARCA.fantasia} que te reenvíe tu enlace.</p></div></div>

  const r = d.resumen
  const cumplimiento = r.programadas > 0 ? Math.min(100, Math.round(r.horas / r.programadas * 100)) : null
  const tareas = d.checklists.reduce((a, c) => a + c.items.length, 0)
  const hechas = d.checklists.reduce((a, c) => a + c.items.filter(i => i.ok).length, 0)
  const pctCk = tareas ? Math.round(hechas / tareas * 100) : null
  const estadoHoy = p => {
    // marca de la misma persona cuya entrada cae dentro (o hasta 1 h antes) del tramo programado
    const m = d.en_servicio_hoy.find(x => x.persona === p.persona && x.entrada >= p.desde && x.entrada < p.hasta)
    if (!m) return <span style={chip('#F1F5F9', '#64748B')}>Sin marcar aún</span>
    return m.salida ? <span style={chip('#DBEAFE', '#1E40AF')}>Finalizó {m.salida}</span> : <span style={chip('#DCFCE7', '#166534')}>En servicio desde {m.entrada}</span>
  }
  const kpi = (k, v, sub) => <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 10 }}><div style={{ fontSize: 11.5, color: '#64748b' }}>{k}</div><div style={{ fontSize: 21, fontWeight: 700 }}>{v}</div>{sub && <div style={{ fontSize: 11.5, color: '#64748b' }}>{sub}</div>}</div>

  return (
    <div style={base}>
      <div style={{ maxWidth: 820, width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <img src="/logo.jpg" alt={MARCA.fantasia} style={{ height: 50, borderRadius: 12, background: '#fff', padding: 5 }} />
          <div style={{ fontWeight: 700, color: '#1e40af', marginTop: 4 }}>{MARCA.fantasia}</div>
        </div>

        <div style={caja}>
          <div style={{ display: 'flex', alignItems: 'center' }}><div style={{ fontSize: 13, color: '#64748b' }}>Estado del servicio</div>{onSalir && <button onClick={onSalir} style={{ marginLeft: 'auto', border: '1px solid #cbd5e1', background: '#fff', borderRadius: 10, padding: '5px 12px', cursor: 'pointer', fontSize: 13 }}>Cerrar sesión</button>}</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{d.cliente}</div>
          <select value={d.periodo} onChange={e => setPeriodo(e.target.value)} style={{ marginTop: 8, padding: '8px 10px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }}>
            {periodos().map(p => <option key={p} value={p}>{nombrePeriodo(p)}</option>)}
          </select>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 14 }}>
            {kpi('Horas realizadas', r.horas, r.programadas ? `de ${r.programadas} programadas a hoy` : null)}
            {kpi('Cumplimiento de horas', cumplimiento == null ? '—' : cumplimiento + '%')}
            {kpi('Días con servicio', r.dias)}
            {kpi('Checklists cumplidos', pctCk == null ? '—' : pctCk + '%', tareas ? `${hechas} de ${tareas} tareas` : null)}
          </div>
        </div>

        {d.periodo === d.hoy.slice(0, 7) && (
          <div style={caja}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Hoy, {fmt(d.hoy)}</div>
            {d.programados_hoy.length === 0 ? <div style={{ color: '#64748b', fontSize: 14 }}>Hoy no hay servicio programado.</div> :
              d.programados_hoy.map((p, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '7px 0', borderBottom: '1px solid #f1f5f9', fontSize: 14 }}>
                  <b style={{ flex: '1 1 130px' }}>{p.persona}</b>
                  <span style={{ color: '#64748b' }}>{p.desde} a {p.hasta}{p.lugar ? ` · ${p.lugar}` : ''}</span>
                  {estadoHoy(p)}
                </div>))}
          </div>)}

        <div style={caja}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Checklists de tareas</div>
          {d.checklists.length === 0 ? <div style={{ color: '#64748b', fontSize: 14 }}>Todavía no hay checklists completados en este período.</div> :
            d.checklists.map((c, i) => {
              const ok = c.items.filter(x => x.ok).length, p = c.items.length ? Math.round(ok / c.items.length * 100) : 0
              return (
                <div key={i} style={{ borderBottom: '1px solid #f1f5f9', padding: '7px 0' }}>
                  <div onClick={() => setAbierto(abierto === i ? null : i)} style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer', flexWrap: 'wrap', fontSize: 14 }}>
                    <span style={{ color: '#64748b', flex: '0 0 48px' }}>{fmt(c.fecha)}</span>
                    <b style={{ flex: '1 1 140px' }}>{c.nombre}</b>
                    <span style={{ color: '#64748b' }}>{c.persona}</span>
                    <span style={chip(p === 100 ? '#DCFCE7' : p >= 70 ? '#FEF3C7' : '#FFE4E6', p === 100 ? '#166534' : p >= 70 ? '#92400E' : '#9F1239')}>{ok}/{c.items.length} · {p}%</span>
                  </div>
                  {abierto === i && (
                    <div style={{ marginTop: 6, paddingLeft: 8 }}>
                      {c.items.map((it, k) => <div key={k} style={{ fontSize: 13.5, color: it.ok ? '#334155' : '#9f1239' }}>{it.ok ? '✓' : '✗'} {it.texto}</div>)}
                      {c.observaciones && <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Nota del personal: {c.observaciones}</div>}
                    </div>)}
                </div>)
            })}
        </div>

        {d.inspecciones.length > 0 && (
          <div style={caja}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Inspecciones de calidad</div>
            {d.inspecciones.map((i, k) => (
              <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '6px 0', borderBottom: '1px solid #f1f5f9', fontSize: 14 }}>
                <span style={{ color: '#64748b', flex: '0 0 48px' }}>{fmt(i.fecha)}</span>
                <span>Nota <b>{i.nota ?? '—'}</b>{i.observados.length ? ` · observado: ${i.observados.join(', ')}` : ' · todo conforme'}</span>
                <a href={`/acta/${i.token}`} style={{ marginLeft: 'auto', color: '#2563eb', fontSize: 13 }}>{i.estado === 'firmada' ? 'Ver acta firmada' : 'Ver y firmar acta'}</a>
              </div>))}
          </div>)}

        <div style={{ ...caja, overflowX: 'auto' }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Asistencia del personal</div>
          {d.marcaciones.length === 0 ? <div style={{ color: '#64748b', fontSize: 14 }}>Sin registros en este período.</div> : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Fecha', 'Persona', 'Situación', 'Entrada', 'Salida', 'Horas'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>{d.marcaciones.map((m, i) => <tr key={i}><td style={td}>{fmt(m.fecha)}</td><td style={td}>{m.persona}</td><td style={td}>{TIPOS[m.tipo] || m.tipo}</td><td style={td}>{m.entrada || ''}</td><td style={td}>{m.salida || (m.tipo === 'trabajado' ? '—' : '')}</td><td style={td}>{m.horas ?? ''}</td></tr>)}</tbody>
            </table>)}
        </div>

        <div style={caja}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Observaciones y reclamos</div>
          <div style={{ fontSize: 13, color: '#64748b', marginBottom: 10 }}>Contanos si algo no estuvo bien o querés pedir algo puntual. Llega directo a {MARCA.fantasia}.</div>
          <input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Tu nombre" style={{ width: '100%', boxSizing: 'border-box', padding: 12, fontSize: 16, borderRadius: 12, border: '1px solid #cbd5e1', marginBottom: 8 }} />
          <textarea value={texto} onChange={e => setTexto(e.target.value)} rows={3} placeholder="Escribí tu observación" style={{ width: '100%', boxSizing: 'border-box', padding: 12, fontSize: 15, borderRadius: 12, border: '1px solid #cbd5e1', fontFamily: 'inherit' }} />
          {msg && <div style={{ marginTop: 8, fontSize: 14, color: msg.startsWith('✓') ? '#15803d' : '#be123c' }}>{msg}</div>}
          <button disabled={enviando} onClick={enviar} style={{ marginTop: 10, width: '100%', padding: '14px 0', fontSize: 16, fontWeight: 700, color: '#fff', background: '#2563eb', border: 0, borderRadius: 14, cursor: 'pointer', opacity: enviando ? 0.6 : 1 }}>Enviar observación</button>
          {d.observaciones.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Tus observaciones anteriores</div>
              {d.observaciones.map((o, i) => (
                <div key={i} style={{ padding: '8px 0', borderTop: '1px solid #f1f5f9', fontSize: 14 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ color: '#64748b' }}>{fmt(o.fecha)}</span><span style={o.estado === 'resuelta' ? chip('#DCFCE7', '#166534') : chip('#FEF3C7', '#92400E')}>{o.estado === 'resuelta' ? 'Atendida' : 'En revisión'}</span></div>
                  <div>{o.texto}</div>
                  {o.respuesta && <div style={{ color: '#166534', marginTop: 2 }}>↳ {MARCA.fantasia}: {o.respuesta}</div>}
                </div>))}
            </div>)}
        </div>
        <div style={{ textAlign: 'center', fontSize: 11, color: '#64748b' }}>{MARCA.pie} · Datos actualizados automáticamente</div>
      </div>
    </div>
  )
}
