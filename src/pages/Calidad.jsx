import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase.js'
import { s, paleta } from '../estilos.js'
import { Trash2, Copy, MessageCircle, Plus, Send, CheckCircle2, ClipboardList, AlertOctagon, ListChecks, Link2, Wrench } from 'lucide-react'
import { MARCA } from '../marca.js'

const hoyISO = () => new Date().toISOString().split('T')[0]
const CRITERIOS = ['Pisos', 'Baños y sanitarios', 'Vidrios y ventanas', 'Escritorios y superficies', 'Residuos y cestos', 'Reposición de insumos', 'Presentación del personal']
const urlActa = token => `${window.location.origin}/acta/${token}`
const fmtFecha = f => f ? new Date(String(f).slice(0, 10) + 'T00:00:00').toLocaleDateString('es-AR') : '—'
const chip = (bg, color) => ({ background: bg, color, borderRadius: 8, padding: '2px 8px', fontSize: 11.5, fontWeight: 600, whiteSpace: 'nowrap' })
const ESTADO_INSP = { borrador: ['Borrador', '#E2E8F0', '#475569'], enviada: ['Enviada', '#DBEAFE', '#1E40AF'], firmada: ['Firmada', '#DCFCE7', '#166534'], observada: ['Observada', '#FFE4E6', '#9F1239'] }
const notaColor = n => n == null ? '#64748b' : n >= 8 ? '#15803d' : n >= 6 ? '#b45309' : '#be123c'
const calcNota = items => items.length ? Math.round(items.filter(i => i.ok).length / items.length * 100) / 10 : null

export default function Calidad() {
  const [vista, setVista] = useState('inspecciones')
  const [clientes, setClientes] = useState([])
  const nomC = useCallback(id => { const c = clientes.find(x => x.id === id); return c ? (c.razon_social || c.nombre_contacto) : '—' }, [clientes])

  useEffect(() => {
    supabase.from('clientes').select('id, razon_social, nombre_contacto, email, telefono').order('razon_social').then(({ data }) => setClientes(data || []))
  }, [])

  const tabs = [['inspecciones', 'Inspecciones y actas', ClipboardList], ['quejas', 'Quejas', AlertOctagon], ['checklists', 'Checklists', ListChecks], ['equipos', 'Máquinas y equipos', Wrench], ['portal', 'Portal del cliente', Link2]]
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {tabs.map(([id, label, Icon]) => (
          <button key={id} onClick={() => setVista(id)} style={{ ...(vista === id ? s.btnPrimario(paleta.main || '#2563eb') : s.btnSecundario), display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>
      {vista === 'inspecciones' && <Inspecciones clientes={clientes} nomC={nomC} />}
      {vista === 'quejas' && <Quejas clientes={clientes} nomC={nomC} />}
      {vista === 'checklists' && <Checklists clientes={clientes} nomC={nomC} />}
      {vista === 'equipos' && <Equipos clientes={clientes} nomC={nomC} />}
      {vista === 'portal' && <Portal onVerQuejas={() => setVista('quejas')} />}
    </div>
  )
}

/* ---------------------------- INSPECCIONES ---------------------------- */
function Inspecciones({ clientes, nomC }) {
  const [lista, setLista] = useState([])
  const [filtro, setFiltro] = useState('')
  const [form, setForm] = useState(null)
  const [enlace, setEnlace] = useState(null)

  const cargar = useCallback(async () => {
    const { data } = await supabase.from('inspecciones').select('*').order('fecha', { ascending: false }).order('creado_en', { ascending: false })
    setLista(data || [])
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const nueva = () => setForm({ cliente_id: '', fecha: hoyISO(), inspector: '', nota: '', hallazgos: '', items: CRITERIOS.map(t => ({ texto: t, ok: true, obs: '' })) })

  const guardar = async (enviar) => {
    if (!form.cliente_id) return alert('Elegí el servicio inspeccionado')
    const nota = form.nota === '' ? calcNota(form.items) : Number(form.nota)
    const fila = { cliente_id: form.cliente_id, fecha: form.fecha, inspector: form.inspector || null, nota, items: form.items, hallazgos: form.hallazgos || null, estado: enviar ? 'enviada' : 'borrador' }
    const { data, error } = await supabase.from('inspecciones').insert([fila]).select().single()
    if (error) return alert('Error: ' + error.message)
    setForm(null); await cargar()
    if (enviar) setEnlace(data)
  }
  const enviarBorrador = async i => {
    const { data, error } = await supabase.from('inspecciones').update({ estado: 'enviada' }).eq('id', i.id).select().single()
    if (error) return alert('Error: ' + error.message)
    await cargar(); setEnlace(data)
  }
  const eliminar = async i => { if (!confirm('¿Eliminar esta inspección?')) return; await supabase.from('inspecciones').delete().eq('id', i.id); cargar() }

  const visibles = lista.filter(i => !filtro || i.cliente_id === filtro)
  const notas = visibles.filter(i => i.nota != null)
  const promedio = notas.length ? (notas.reduce((a, i) => a + Number(i.nota), 0) / notas.length).toFixed(1) : '—'

  return (
    <div>
      <div style={{ ...s.card, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <select style={{ ...s.input, maxWidth: 280 }} value={filtro} onChange={e => setFiltro(e.target.value)}>
          <option value="">Todos los servicios</option>
          {clientes.map(c => <option key={c.id} value={c.id}>{c.razon_social || c.nombre_contacto}</option>)}
        </select>
        <div style={{ color: paleta.muted, fontSize: 13 }}>{visibles.length} inspecciones · nota promedio <b style={{ color: notaColor(promedio === '—' ? null : Number(promedio)) }}>{promedio}</b></div>
        <button style={{ ...s.btnPrimario('#2563eb'), marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={nueva}><Plus size={15} /> Nueva inspección</button>
      </div>

      {form && (
        <div style={s.card}>
          <h4 style={{ margin: '0 0 14px', fontWeight: 700 }}>Nueva inspección</h4>
          <div style={s.grid2}>
            <div><label style={s.label}>Servicio</label>
              <select style={s.input} value={form.cliente_id} onChange={e => setForm({ ...form, cliente_id: e.target.value })}>
                <option value="">Seleccionar</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.razon_social || c.nombre_contacto}</option>)}
              </select></div>
            <div><label style={s.label}>Fecha</label><input type="date" style={s.input} value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} /></div>
            <div><label style={s.label}>Inspector / supervisor</label><input style={s.input} value={form.inspector} onChange={e => setForm({ ...form, inspector: e.target.value })} /></div>
            <div><label style={s.label}>Nota (0-10, vacío = automática)</label><input type="number" min="0" max="10" step="0.1" style={s.input} value={form.nota} placeholder={calcNota(form.items) ?? ''} onChange={e => setForm({ ...form, nota: e.target.value })} /></div>
          </div>
          <div style={{ marginTop: 14 }}>
            <label style={s.label}>Puntos controlados</label>
            {form.items.map((it, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setForm({ ...form, items: form.items.map((x, j) => j === i ? { ...x, ok: !x.ok } : x) })}
                  style={{ ...chip(it.ok ? '#DCFCE7' : '#FFE4E6', it.ok ? '#166534' : '#9F1239'), border: 0, cursor: 'pointer', minWidth: 90, padding: '6px 10px' }}>{it.ok ? '✓ Conforme' : '✗ Observado'}</button>
                <input style={{ ...s.input, flex: '1 1 180px', maxWidth: 260 }} value={it.texto} onChange={e => setForm({ ...form, items: form.items.map((x, j) => j === i ? { ...x, texto: e.target.value } : x) })} />
                <input style={{ ...s.input, flex: '2 1 220px' }} placeholder="Observación (opcional)" value={it.obs} onChange={e => setForm({ ...form, items: form.items.map((x, j) => j === i ? { ...x, obs: e.target.value } : x) })} />
                <button type="button" style={s.btnPeligro} onClick={() => setForm({ ...form, items: form.items.filter((_, j) => j !== i) })}><Trash2 size={13} /></button>
              </div>
            ))}
            <button type="button" style={s.btnSecundario} onClick={() => setForm({ ...form, items: [...form.items, { texto: '', ok: true, obs: '' }] })}>+ Agregar punto</button>
          </div>
          <div style={{ marginTop: 14 }}><label style={s.label}>Hallazgos / acciones correctivas</label>
            <textarea style={{ ...s.input, minHeight: 70 }} value={form.hallazgos} onChange={e => setForm({ ...form, hallazgos: e.target.value })} /></div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <button style={s.btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
            <button style={s.btnSecundario} onClick={() => guardar(false)}>Guardar borrador</button>
            <button style={{ ...s.btnPrimario('#2563eb'), display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => guardar(true)}><Send size={14} /> Guardar y enviar acta</button>
          </div>
        </div>
      )}

      <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Fecha', 'Servicio', 'Inspector', 'Nota', 'Observados', 'Estado del acta', ''].map(h => <th key={h} style={s.tablaCabecera('#2563eb')}>{h}</th>)}</tr></thead>
          <tbody>
            {visibles.map((i, k) => {
              const [lbl, bg, col] = ESTADO_INSP[i.estado]
              const obs = (i.items || []).filter(x => !x.ok).length
              return (
                <tr key={i.id} style={s.tablaFila(k)}>
                  <td style={s.tablaCell}>{fmtFecha(i.fecha)}</td>
                  <td style={s.tablaCell}>{nomC(i.cliente_id)}</td>
                  <td style={s.tablaCell}>{i.inspector || '—'}</td>
                  <td style={{ ...s.tablaCellBold, color: notaColor(i.nota != null ? Number(i.nota) : null) }}>{i.nota ?? '—'}</td>
                  <td style={s.tablaCell}>{obs || '—'}</td>
                  <td style={s.tablaCell}>
                    <span style={chip(bg, col)}>{lbl}</span>
                    {i.firmado_por && <div style={{ fontSize: 11, color: paleta.muted }}>{i.firmado_por} · {fmtFecha(i.firmado_en)}</div>}
                    {i.comentario_cliente && <div style={{ fontSize: 11, color: '#475569', maxWidth: 260 }}>«{i.comentario_cliente}»</div>}
                  </td>
                  <td style={{ ...s.tablaCell, whiteSpace: 'nowrap' }}>
                    {i.estado === 'borrador'
                      ? <button style={{ ...s.btnPrimario('#2563eb'), padding: '5px 10px', fontSize: 12 }} onClick={() => enviarBorrador(i)}>Enviar acta</button>
                      : <button style={{ ...s.btnSecundario, padding: '5px 10px', fontSize: 12 }} onClick={() => setEnlace(i)}>Ver enlace</button>}{' '}
                    <button style={s.btnPeligro} onClick={() => eliminar(i)}><Trash2 size={13} /></button>
                  </td>
                </tr>
              )
            })}
            {visibles.length === 0 && <tr><td colSpan={7} style={{ ...s.tablaCell, textAlign: 'center', color: paleta.muted }}>Todavía no hay inspecciones.</td></tr>}
          </tbody>
        </table>
      </div>

      {enlace && <ModalEnlace insp={enlace} nombre={nomC(enlace.cliente_id)} cliente={clientes.find(c => c.id === enlace.cliente_id)} onCerrar={() => setEnlace(null)} />}
    </div>
  )
}

function ModalEnlace({ insp, nombre, cliente, onCerrar }) {
  const url = urlActa(insp.token)
  const msg = `Hola, te enviamos el acta de inspección de calidad del servicio ${nombre} (${fmtFecha(insp.fecha)}). Podés revisarla y firmarla acá: ${url}`
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => { try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 1800) } catch { prompt('Copiá el enlace:', url) } }
  const tel = String(cliente?.telefono || '').replace(/\D/g, '')
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 80, padding: 16 }} onClick={onCerrar}>
      <div style={{ ...s.card, maxWidth: 520, width: '100%', margin: 0 }} onClick={e => e.stopPropagation()}>
        <h4 style={{ margin: '0 0 6px', fontWeight: 700 }}>Acta de inspección lista para enviar</h4>
        <p style={{ color: paleta.muted, fontSize: 13, margin: '0 0 12px' }}>{nombre} · {fmtFecha(insp.fecha)}. El cliente la abre con este enlace y la firma u observa.</p>
        <input readOnly style={s.input} value={url} onFocus={e => e.target.select()} />
        <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <button style={{ ...s.btnPrimario('#2563eb'), display: 'inline-flex', gap: 6, alignItems: 'center' }} onClick={copiar}><Copy size={14} /> {copiado ? '¡Copiado!' : 'Copiar enlace'}</button>
          <a style={{ ...s.btnSecundario, textDecoration: 'none', display: 'inline-flex', gap: 6, alignItems: 'center' }} target="_blank" rel="noreferrer" href={`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`}><MessageCircle size={14} /> WhatsApp</a>
          <a style={{ ...s.btnSecundario, textDecoration: 'none' }} href={`mailto:${cliente?.email || ''}?subject=${encodeURIComponent('Acta de inspección - ' + MARCA.fantasia)}&body=${encodeURIComponent(msg)}`}>Email</a>
          <button style={{ ...s.btnSecundario, marginLeft: 'auto' }} onClick={onCerrar}>Cerrar</button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------- QUEJAS ------------------------------- */
function Quejas({ clientes, nomC }) {
  const [lista, setLista] = useState([])
  const [form, setForm] = useState(null)
  const [resolviendo, setResolviendo] = useState(null)
  const cargar = useCallback(async () => {
    const { data } = await supabase.from('quejas').select('*').order('creado_en', { ascending: false })
    setLista(data || [])
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const guardar = async e => {
    e.preventDefault()
    const { error } = await supabase.from('quejas').insert([{ cliente_id: form.cliente_id, fecha: form.fecha, canal: form.canal || null, descripcion: form.descripcion }])
    if (error) return alert('Error: ' + error.message)
    setForm(null); cargar()
  }
  const resolver = async () => {
    const { error } = await supabase.from('quejas').update({ estado: 'resuelta', respuesta: resolviendo.respuesta || null, resuelta_en: new Date().toISOString() }).eq('id', resolviendo.id)
    if (error) return alert('Error: ' + error.message)
    setResolviendo(null); cargar()
  }
  const horas = q => q.resuelta_en ? Math.max(0, (new Date(q.resuelta_en) - new Date(q.creado_en)) / 36e5) : null
  const fmtT = h => h == null ? '—' : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} días`
  const abiertas = lista.filter(q => q.estado === 'abierta').length
  const res = lista.map(horas).filter(h => h != null)
  const prom = res.length ? res.reduce((a, b) => a + b, 0) / res.length : null

  return (
    <div>
      <div style={{ ...s.card, display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <div><div style={{ fontSize: 12, color: paleta.muted }}>Abiertas</div><div style={{ fontSize: 22, fontWeight: 800, color: abiertas ? '#be123c' : '#15803d' }}>{abiertas}</div></div>
        <div><div style={{ fontSize: 12, color: paleta.muted }}>Tiempo medio de respuesta</div><div style={{ fontSize: 22, fontWeight: 800 }}>{fmtT(prom)}</div></div>
        <button style={{ ...s.btnPrimario('#2563eb'), marginLeft: 'auto', display: 'inline-flex', gap: 6, alignItems: 'center' }} onClick={() => setForm({ cliente_id: '', fecha: hoyISO(), canal: 'WhatsApp', descripcion: '' })}><Plus size={15} /> Registrar queja</button>
      </div>
      {form && (
        <form style={s.card} onSubmit={guardar}>
          <div style={s.grid2}>
            <div><label style={s.label}>Servicio</label>
              <select style={s.input} required value={form.cliente_id} onChange={e => setForm({ ...form, cliente_id: e.target.value })}>
                <option value="">Seleccionar</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.razon_social || c.nombre_contacto}</option>)}
              </select></div>
            <div><label style={s.label}>Fecha</label><input type="date" style={s.input} value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} /></div>
            <div><label style={s.label}>Canal</label>
              <select style={s.input} value={form.canal} onChange={e => setForm({ ...form, canal: e.target.value })}>{['WhatsApp', 'Teléfono', 'Email', 'En persona', 'Otro'].map(c => <option key={c}>{c}</option>)}</select></div>
            <div style={{ gridColumn: '1 / -1' }}><label style={s.label}>Qué reclamó</label><textarea required style={{ ...s.input, minHeight: 70 }} value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
            <button type="button" style={s.btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
            <button type="submit" style={s.btnPrimario('#2563eb')}>Guardar</button>
          </div>
        </form>
      )}
      {resolviendo && (
        <div style={s.card}>
          <label style={s.label}>Cómo se resolvió (opcional)</label>
          <textarea style={{ ...s.input, minHeight: 60 }} value={resolviendo.respuesta} onChange={e => setResolviendo({ ...resolviendo, respuesta: e.target.value })} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
            <button style={s.btnSecundario} onClick={() => setResolviendo(null)}>Cancelar</button>
            <button style={s.btnPrimario('#15803d')} onClick={resolver}>Marcar resuelta</button>
          </div>
        </div>
      )}
      <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Fecha', 'Servicio', 'Reclamo', 'Canal', 'Estado', 'Respuesta en', ''].map(h => <th key={h} style={s.tablaCabecera('#2563eb')}>{h}</th>)}</tr></thead>
          <tbody>
            {lista.map((q, k) => (
              <tr key={q.id} style={s.tablaFila(k)}>
                <td style={s.tablaCell}>{fmtFecha(q.fecha)}</td>
                <td style={s.tablaCell}>{nomC(q.cliente_id)}</td>
                <td style={{ ...s.tablaCell, maxWidth: 360 }}>{q.descripcion}{q.respuesta && <div style={{ fontSize: 11.5, color: '#166534' }}>↳ {q.respuesta}</div>}</td>
                <td style={s.tablaCell}>{q.canal || '—'}</td>
                <td style={s.tablaCell}><span style={q.estado === 'abierta' ? chip('#FFE4E6', '#9F1239') : chip('#DCFCE7', '#166534')}>{q.estado === 'abierta' ? 'Abierta' : 'Resuelta'}</span></td>
                <td style={s.tablaCell}>{fmtT(horas(q))}</td>
                <td style={{ ...s.tablaCell, whiteSpace: 'nowrap' }}>
                  {q.estado === 'abierta' && <button style={{ ...s.btnPrimario('#15803d'), padding: '5px 10px', fontSize: 12, display: 'inline-flex', gap: 4, alignItems: 'center' }} onClick={() => setResolviendo({ id: q.id, respuesta: '' })}><CheckCircle2 size={13} /> Resolver</button>}{' '}
                  <button style={s.btnPeligro} onClick={async () => { if (confirm('¿Eliminar esta queja?')) { await supabase.from('quejas').delete().eq('id', q.id); cargar() } }}><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={7} style={{ ...s.tablaCell, textAlign: 'center', color: paleta.muted }}>Sin quejas registradas.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ----------------------------- CHECKLISTS ----------------------------- */
function Checklists({ clientes, nomC }) {
  const [plantillas, setPlantillas] = useState([])
  const [registros, setRegistros] = useState([])
  const [empleados, setEmpleados] = useState([])
  const [form, setForm] = useState(null)

  const cargar = useCallback(async () => {
    const desde = new Date(Date.now() - 30 * 864e5).toISOString().split('T')[0]
    const [p, r, e] = await Promise.all([
      supabase.from('checklist_plantillas').select('*').order('creado_en'),
      supabase.from('checklist_registros').select('*').gte('fecha', desde).order('creado_en', { ascending: false }),
      supabase.from('empleados').select('id, nombre, apellido')
    ])
    setPlantillas(p.data || []); setRegistros(r.data || []); setEmpleados(e.data || [])
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const guardar = async e => {
    e.preventDefault()
    const items = form.texto.split('\n').map(t => t.trim()).filter(Boolean)
    if (!items.length) return alert('Cargá al menos una tarea')
    const fila = { cliente_id: form.cliente_id, nombre: form.nombre, items }
    const { error } = form.id ? await supabase.from('checklist_plantillas').update(fila).eq('id', form.id) : await supabase.from('checklist_plantillas').insert([fila])
    if (error) return alert('Error: ' + error.message)
    setForm(null); cargar()
  }
  const nomE = id => { const e = empleados.find(x => x.id === id); return e ? `${e.nombre} ${e.apellido || ''}`.trim() : '—' }
  const nomP = id => plantillas.find(p => p.id === id)?.nombre || 'Checklist'

  return (
    <div>
      <div style={{ ...s.card, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ color: paleta.muted, fontSize: 13, flex: '1 1 260px' }}>Las tareas se tildan desde el enlace personal de cada empleado (el mismo del fichaje), solo para los servicios donde tiene horario asignado.</div>
        <button style={{ ...s.btnPrimario('#2563eb'), display: 'inline-flex', gap: 6, alignItems: 'center' }} onClick={() => setForm({ cliente_id: '', nombre: '', texto: 'Barrer y trapear pisos\nLimpiar baños\nVaciar cestos de residuos\nLimpiar vidrios y superficies\nReponer papel y jabón' })}><Plus size={15} /> Nueva plantilla</button>
      </div>
      {form && (
        <form style={s.card} onSubmit={guardar}>
          <div style={s.grid2}>
            <div><label style={s.label}>Servicio</label>
              <select style={s.input} required value={form.cliente_id} onChange={e => setForm({ ...form, cliente_id: e.target.value })}>
                <option value="">Seleccionar</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.razon_social || c.nombre_contacto}</option>)}
              </select></div>
            <div><label style={s.label}>Nombre (ej. Limpieza diaria, Turno noche)</label><input required style={s.input} value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></div>
            <div style={{ gridColumn: '1 / -1' }}><label style={s.label}>Tareas (una por línea)</label><textarea required style={{ ...s.input, minHeight: 130 }} value={form.texto} onChange={e => setForm({ ...form, texto: e.target.value })} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
            <button type="button" style={s.btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
            <button type="submit" style={s.btnPrimario('#2563eb')}>Guardar plantilla</button>
          </div>
        </form>
      )}
      <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Servicio', 'Plantilla', 'Tareas', 'Activa', ''].map(h => <th key={h} style={s.tablaCabecera('#2563eb')}>{h}</th>)}</tr></thead>
          <tbody>
            {plantillas.map((p, k) => (
              <tr key={p.id} style={s.tablaFila(k)}>
                <td style={s.tablaCell}>{nomC(p.cliente_id)}</td><td style={s.tablaCellBold}>{p.nombre}</td><td style={s.tablaCell}>{(p.items || []).length}</td>
                <td style={s.tablaCell}><input type="checkbox" checked={p.activo} onChange={async e => { await supabase.from('checklist_plantillas').update({ activo: e.target.checked }).eq('id', p.id); cargar() }} /></td>
                <td style={{ ...s.tablaCell, whiteSpace: 'nowrap' }}>
                  <button style={{ ...s.btnSecundario, padding: '5px 10px', fontSize: 12 }} onClick={() => setForm({ id: p.id, cliente_id: p.cliente_id, nombre: p.nombre, texto: (p.items || []).join('\n') })}>Editar</button>{' '}
                  <button style={s.btnPeligro} onClick={async () => { if (confirm('¿Eliminar la plantilla? Se conservan los registros ya hechos.')) { await supabase.from('checklist_plantillas').delete().eq('id', p.id); cargar() } }}><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
            {plantillas.length === 0 && <tr><td colSpan={5} style={{ ...s.tablaCell, textAlign: 'center', color: paleta.muted }}>Creá una plantilla por servicio para que el personal la complete desde el celular.</td></tr>}
          </tbody>
        </table>
      </div>
      <h4 style={{ margin: '18px 0 8px', fontWeight: 700 }}>Registros de los últimos 30 días</h4>
      <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Fecha', 'Servicio', 'Checklist', 'Personal', 'Cumplimiento', 'Observaciones'].map(h => <th key={h} style={s.tablaCabecera('#2563eb')}>{h}</th>)}</tr></thead>
          <tbody>
            {registros.map((r, k) => {
              const its = r.items || [], ok = its.filter(i => i.ok).length, pct = its.length ? Math.round(ok / its.length * 100) : 0
              return (
                <tr key={r.id} style={s.tablaFila(k)}>
                  <td style={s.tablaCell}>{fmtFecha(r.fecha)}</td><td style={s.tablaCell}>{nomC(r.cliente_id)}</td><td style={s.tablaCell}>{nomP(r.plantilla_id)}</td><td style={s.tablaCell}>{nomE(r.empleado_id)}</td>
                  <td style={s.tablaCell}><span style={chip(pct === 100 ? '#DCFCE7' : pct >= 70 ? '#FEF3C7' : '#FFE4E6', pct === 100 ? '#166534' : pct >= 70 ? '#92400E' : '#9F1239')}>{ok}/{its.length} · {pct}%</span>
                    {its.filter(i => !i.ok).length > 0 && <div style={{ fontSize: 11, color: '#9f1239' }}>Sin hacer: {its.filter(i => !i.ok).map(i => i.texto).join(', ')}</div>}</td>
                  <td style={s.tablaCell}>{r.observaciones || '—'}</td>
                </tr>
              )
            })}
            {registros.length === 0 && <tr><td colSpan={6} style={{ ...s.tablaCell, textAlign: 'center', color: paleta.muted }}>Todavía no hay checklists completados.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* --------------------------- PORTAL DEL CLIENTE --------------------------- */
function Portal({ onVerQuejas }) {
  const [filas, setFilas] = useState([])
  const [copiado, setCopiado] = useState('')
  const [usuarios, setUsuarios] = useState([])
  const [nuevo, setNuevo] = useState(null)
  const [credencial, setCredencial] = useState(null)
  const cargar = useCallback(async () => {
    const [c, q, up] = await Promise.all([
      supabase.from('clientes').select('id, razon_social, nombre_contacto, telefono, email, token_servicio').eq('activo', true).order('razon_social'),
      supabase.from('quejas').select('cliente_id, estado, canal').eq('estado', 'abierta'),
      supabase.from('usuarios_portal').select('user_id, cliente_id, usuario, nombre, activo').order('creado_en')
    ])
    setUsuarios(up.data || [])
    setFilas((c.data || []).map(x => ({ ...x, abiertas: (q.data || []).filter(y => y.cliente_id === x.id && String(y.canal || '').startsWith('Portal del cliente')).length })))
  }, [])
  useEffect(() => { cargar() }, [cargar])
  const nomCliente = id => { const c = filas.find(f => f.id === id); return c ? (c.razon_social || c.nombre_contacto) : '' }
  const genClave = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'; const v = crypto.getRandomValues(new Uint32Array(10)); return Array.from(v, n => a[n % a.length]).join('') }
  const slug = s0 => String(s0 || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 24)
  const abrirNuevo = c => setNuevo({ cliente_id: c.id, usuario: slug(c.razon_social || c.nombre_contacto), nombre: '', clave: genClave() })
  const crearAcceso = async () => {
    const { data, error } = await supabase.rpc('crear_usuario_portal', { p_cliente: nuevo.cliente_id, p_usuario: nuevo.usuario, p_password: nuevo.clave, p_nombre: nuevo.nombre })
    if (error || !data?.ok) return alert(data?.error || error?.message || 'No se pudo crear el acceso')
    setCredencial({ cliente_id: nuevo.cliente_id, usuario: data.usuario, clave: nuevo.clave }); setNuevo(null); cargar()
  }
  const nuevaClave = async u => {
    const clave = genClave()
    if (!confirm(`Se genera una clave nueva para "${u.usuario}" y la anterior deja de servir. ¿Continuar?`)) return
    const { data, error } = await supabase.rpc('cambiar_password_portal', { p_user: u.user_id, p_password: clave })
    if (error || !data?.ok) return alert(data?.error || error?.message || 'No se pudo cambiar la clave')
    setCredencial({ cliente_id: u.cliente_id, usuario: u.usuario, clave })
  }
  const alternar = async u => {
    if (u.activo && !confirm(`¿Desactivar el acceso de "${u.usuario}"? Deja de poder ingresar de inmediato.`)) return
    const { data, error } = await supabase.rpc('activar_usuario_portal', { p_user: u.user_id, p_activo: !u.activo })
    if (error || !data?.ok) return alert(data?.error || error?.message || 'No se pudo actualizar')
    cargar()
  }
  const msgCred = c => `Hola, ya podés seguir el estado de tu servicio de limpieza (asistencia, checklists, inspecciones) y dejarnos observaciones.\nIngresá en ${window.location.origin}\nUsuario: ${c.usuario}\nClave: ${c.clave}`
  return (
    <div>
      <div style={{ ...s.card, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 320px', color: paleta.muted, fontSize: 13 }}>Cada cliente ingresa con su usuario y contraseña y ve solo su servicio: asistencia del mes, checklists, inspecciones, y puede dejar observaciones. Las observaciones aparecen en la solapa Quejas, con el canal "Portal del cliente".</div>
        <button style={s.btnSecundario} onClick={onVerQuejas}>Ver quejas y observaciones</button>
      </div>
      {nuevo && (
        <div style={s.card}>
          <h4 style={{ margin: '0 0 10px', fontWeight: 700 }}>Nuevo acceso para {nomCliente(nuevo.cliente_id)}</h4>
          <div style={s.grid2}>
            <div><label style={s.label}>Usuario (minúsculas, sin espacios)</label><input style={s.input} value={nuevo.usuario} onChange={e => setNuevo({ ...nuevo, usuario: e.target.value.toLowerCase().replace(/\s/g, '') })} /></div>
            <div><label style={s.label}>Persona de contacto (opcional)</label><input style={s.input} value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></div>
            <div><label style={s.label}>Contraseña (mínimo 8)</label><div style={{ display: 'flex', gap: 6 }}><input style={s.input} value={nuevo.clave} onChange={e => setNuevo({ ...nuevo, clave: e.target.value })} /><button type="button" style={s.btnSecundario} onClick={() => setNuevo({ ...nuevo, clave: genClave() })}>Generar</button></div></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
            <button style={s.btnSecundario} onClick={() => setNuevo(null)}>Cancelar</button>
            <button style={s.btnPrimario('#2563eb')} onClick={crearAcceso}>Crear acceso</button>
          </div>
        </div>)}
      {credencial && (
        <div style={{ ...s.card, borderLeft: '4px solid #16a34a' }}>
          <strong>Acceso listo para {nomCliente(credencial.cliente_id)}</strong>
          <div style={{ fontSize: 13, color: paleta.muted, margin: '4px 0 8px' }}>Anotá o enviá la clave ahora: después no se puede volver a ver (solo generar una nueva).</div>
          <div style={{ fontFamily: 'monospace', fontSize: 14, background: '#f1f5f9', borderRadius: 8, padding: 10 }}>Ingreso: {window.location.origin}<br />Usuario: {credencial.usuario}<br />Clave: {credencial.clave}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button style={s.btnPrimario('#2563eb')} onClick={async () => { try { await navigator.clipboard.writeText(msgCred(credencial)); setCopiado('cred'); setTimeout(() => setCopiado(''), 1800) } catch { prompt('Copiá el mensaje:', msgCred(credencial)) } }}>{copiado === 'cred' ? '¡Copiado!' : 'Copiar mensaje'}</button>
            <a style={{ ...s.btnSecundario, textDecoration: 'none' }} target="_blank" rel="noreferrer" href={`https://wa.me/${String(filas.find(f => f.id === credencial.cliente_id)?.telefono || '').replace(/\D/g, '')}?text=${encodeURIComponent(msgCred(credencial))}`}>WhatsApp</a>
            <button style={{ ...s.btnSecundario, marginLeft: 'auto' }} onClick={() => setCredencial(null)}>Cerrar</button>
          </div>
        </div>)}
      <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Cliente', 'Sin atender', 'Acceso con usuario y contraseña'].map(h => <th key={h} style={s.tablaCabecera('#2563eb')}>{h}</th>)}</tr></thead>
          <tbody>
            {filas.map((c, k) => (
              <tr key={c.id} style={s.tablaFila(k)}>
                <td style={s.tablaCellBold}>{c.razon_social || c.nombre_contacto}</td>
                <td style={s.tablaCell}>{c.abiertas ? <span style={chip('#FFE4E6', '#9F1239')}>{c.abiertas}</span> : '—'}</td>
                <td style={s.tablaCell}>
                  {usuarios.filter(u => u.cliente_id === c.id).map(u => (
                    <div key={u.user_id} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
                      <b style={{ fontSize: 13 }}>{u.usuario}</b>
                      <span style={u.activo ? chip('#DCFCE7', '#166534') : chip('#E2E8F0', '#475569')}>{u.activo ? 'Activo' : 'Desactivado'}</span>
                      <button style={{ ...s.btnSecundario, padding: '3px 8px', fontSize: 11.5 }} onClick={() => nuevaClave(u)}>Nueva clave</button>
                      <button style={{ ...s.btnSecundario, padding: '3px 8px', fontSize: 11.5 }} onClick={() => alternar(u)}>{u.activo ? 'Desactivar' : 'Activar'}</button>
                    </div>))}
                  <button style={{ ...s.btnPrimario('#2563eb'), padding: '4px 10px', fontSize: 12 }} onClick={() => abrirNuevo(c)}>+ Crear acceso</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ------------------------- MÁQUINAS Y EQUIPOS ------------------------- */
const ESTADO_EQ = { operativo: ['Operativo', '#DCFCE7', '#166534'], en_reparacion: ['En reparación', '#FEF3C7', '#92400E'], fuera_de_servicio: ['Fuera de servicio', '#FFE4E6', '#9F1239'], baja: ['De baja', '#E2E8F0', '#475569'] }
const sumarDias = (f, d) => { const x = new Date(String(f).slice(0, 10) + 'T00:00:00'); x.setDate(x.getDate() + d); return x }

function Equipos({ clientes, nomC }) {
  const [lista, setLista] = useState([])
  const [mant, setMant] = useState([])
  const [form, setForm] = useState(null)
  const [fm, setFm] = useState(null)
  const [hist, setHist] = useState(null)
  const cargar = useCallback(async () => {
    const [e, m] = await Promise.all([
      supabase.from('equipos').select('*').order('nombre'),
      supabase.from('equipo_mantenimientos').select('*').order('fecha', { ascending: false })
    ])
    setLista(e.data || []); setMant(m.data || [])
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const ultimo = id => mant.find(m => m.equipo_id === id)
  const proximo = e => {
    if (!e.frecuencia_dias) return null
    const u = ultimo(e.id)
    return sumarDias(u ? u.fecha : (e.fecha_compra || e.creado_en), e.frecuencia_dias)
  }
  const vencido = e => e.estado !== 'baja' && proximo(e) && proximo(e) < new Date()
  const gastoTotal = id => mant.filter(m => m.equipo_id === id).reduce((a, m) => a + (Number(m.costo) || 0), 0)

  const guardar = async ev => {
    ev.preventDefault()
    const { id, creado_en, ...r } = form
    const datos = { ...r, cliente_id: r.cliente_id || null, fecha_compra: r.fecha_compra || null, costo: r.costo === '' || r.costo == null ? null : Number(r.costo), frecuencia_dias: r.frecuencia_dias ? Number(r.frecuencia_dias) : null }
    const { error } = id ? await supabase.from('equipos').update(datos).eq('id', id) : await supabase.from('equipos').insert([datos])
    if (error) return alert('Error: ' + error.message)
    setForm(null); cargar()
  }
  const guardarMant = async ev => {
    ev.preventDefault()
    const { error } = await supabase.from('equipo_mantenimientos').insert([{ equipo_id: fm.equipo_id, fecha: fm.fecha, tipo: fm.tipo, descripcion: fm.descripcion || null, costo: fm.costo === '' ? null : Number(fm.costo) }])
    if (error) return alert('Error: ' + error.message)
    if (fm.estado) await supabase.from('equipos').update({ estado: fm.estado }).eq('id', fm.equipo_id)
    setFm(null); cargar()
  }
  const nuevo = () => setForm({ nombre: '', tipo: '', marca_modelo: '', nro_serie: '', cliente_id: '', estado: 'operativo', fecha_compra: '', costo: '', frecuencia_dias: '', notas: '' })
  const nVenc = lista.filter(vencido).length
  const nFuera = lista.filter(e => e.estado === 'en_reparacion' || e.estado === 'fuera_de_servicio').length
  const fmt$ = n => n ? '$ ' + Math.round(n).toLocaleString('es-AR') : '—'

  return (
    <div>
      <div style={{ ...s.card, display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <div><div style={{ fontSize: 12, color: paleta.muted }}>Equipos</div><div style={{ fontSize: 22, fontWeight: 800 }}>{lista.filter(e => e.estado !== 'baja').length}</div></div>
        <div><div style={{ fontSize: 12, color: paleta.muted }}>Mantenimiento vencido</div><div style={{ fontSize: 22, fontWeight: 800, color: nVenc ? '#be123c' : '#15803d' }}>{nVenc}</div></div>
        <div><div style={{ fontSize: 12, color: paleta.muted }}>En reparación / fuera de servicio</div><div style={{ fontSize: 22, fontWeight: 800, color: nFuera ? '#b45309' : '#15803d' }}>{nFuera}</div></div>
        <button style={{ ...s.btnPrimario('#2563eb'), marginLeft: 'auto', display: 'inline-flex', gap: 6, alignItems: 'center' }} onClick={nuevo}><Plus size={15} /> Nuevo equipo</button>
      </div>

      {form && (
        <form style={s.card} onSubmit={guardar}>
          <div style={s.grid2}>
            <div><label style={s.label}>Nombre</label><input required style={s.input} placeholder="Ej: Hidrolavadora Karcher" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></div>
            <div><label style={s.label}>Tipo</label><input style={s.input} placeholder="Aspiradora, lustradora…" value={form.tipo || ''} onChange={e => setForm({ ...form, tipo: e.target.value })} /></div>
            <div><label style={s.label}>Marca / modelo</label><input style={s.input} value={form.marca_modelo || ''} onChange={e => setForm({ ...form, marca_modelo: e.target.value })} /></div>
            <div><label style={s.label}>N° de serie</label><input style={s.input} value={form.nro_serie || ''} onChange={e => setForm({ ...form, nro_serie: e.target.value })} /></div>
            <div><label style={s.label}>Ubicación (servicio)</label>
              <select style={s.input} value={form.cliente_id || ''} onChange={e => setForm({ ...form, cliente_id: e.target.value })}>
                <option value="">Depósito / sin asignar</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.razon_social || c.nombre_contacto}</option>)}
              </select></div>
            <div><label style={s.label}>Estado</label>
              <select style={s.input} value={form.estado} onChange={e => setForm({ ...form, estado: e.target.value })}>{Object.entries(ESTADO_EQ).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></div>
            <div><label style={s.label}>Fecha de compra</label><input type="date" style={s.input} value={form.fecha_compra || ''} onChange={e => setForm({ ...form, fecha_compra: e.target.value })} /></div>
            <div><label style={s.label}>Costo de compra</label><input type="number" step="any" style={s.input} value={form.costo ?? ''} onChange={e => setForm({ ...form, costo: e.target.value })} /></div>
            <div><label style={s.label}>Mantenimiento cada (días)</label><input type="number" min="1" style={s.input} placeholder="Vacío = sin control" value={form.frecuencia_dias || ''} onChange={e => setForm({ ...form, frecuencia_dias: e.target.value })} /></div>
            <div style={{ gridColumn: '1 / -1' }}><label style={s.label}>Notas</label><textarea style={{ ...s.input, minHeight: 50 }} value={form.notas || ''} onChange={e => setForm({ ...form, notas: e.target.value })} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
            <button type="button" style={s.btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
            <button type="submit" style={s.btnPrimario('#2563eb')}>Guardar</button>
          </div>
        </form>
      )}

      {fm && (
        <form style={s.card} onSubmit={guardarMant}>
          <b>Registrar mantenimiento · {lista.find(e => e.id === fm.equipo_id)?.nombre}</b>
          <div style={{ ...s.grid2, marginTop: 10 }}>
            <div><label style={s.label}>Fecha</label><input type="date" required style={s.input} value={fm.fecha} onChange={e => setFm({ ...fm, fecha: e.target.value })} /></div>
            <div><label style={s.label}>Tipo</label>
              <select style={s.input} value={fm.tipo} onChange={e => setFm({ ...fm, tipo: e.target.value })}>{['preventivo', 'correctivo', 'reparación', 'limpieza / service'].map(x => <option key={x}>{x}</option>)}</select></div>
            <div><label style={s.label}>Costo</label><input type="number" step="any" style={s.input} value={fm.costo} onChange={e => setFm({ ...fm, costo: e.target.value })} /></div>
            <div><label style={s.label}>Dejar el equipo como</label>
              <select style={s.input} value={fm.estado} onChange={e => setFm({ ...fm, estado: e.target.value })}>{Object.entries(ESTADO_EQ).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></div>
            <div style={{ gridColumn: '1 / -1' }}><label style={s.label}>Detalle</label><textarea style={{ ...s.input, minHeight: 50 }} value={fm.descripcion} onChange={e => setFm({ ...fm, descripcion: e.target.value })} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
            <button type="button" style={s.btnSecundario} onClick={() => setFm(null)}>Cancelar</button>
            <button type="submit" style={s.btnPrimario('#15803d')}>Guardar</button>
          </div>
        </form>
      )}

      <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Equipo', 'Ubicación', 'Estado', 'Último mant.', 'Próximo', 'Gasto mant.', ''].map(h => <th key={h} style={s.tablaCabecera('#2563eb')}>{h}</th>)}</tr></thead>
          <tbody>
            {lista.map((e, k) => {
              const [lbl, bg, col] = ESTADO_EQ[e.estado] || ESTADO_EQ.operativo
              const u = ultimo(e.id), px = proximo(e)
              return (
                <tr key={e.id} style={s.tablaFila(k)}>
                  <td style={s.tablaCell}><b>{e.nombre}</b><div style={{ fontSize: 11.5, color: paleta.muted }}>{[e.tipo, e.marca_modelo, e.nro_serie && 'S/N ' + e.nro_serie].filter(Boolean).join(' · ')}</div></td>
                  <td style={s.tablaCell}>{e.cliente_id ? nomC(e.cliente_id) : <span style={{ color: paleta.muted }}>Depósito</span>}</td>
                  <td style={s.tablaCell}><span style={chip(bg, col)}>{lbl}</span></td>
                  <td style={s.tablaCell}>{u ? fmtFecha(u.fecha) : '—'}</td>
                  <td style={{ ...s.tablaCell, color: vencido(e) ? '#be123c' : undefined, fontWeight: vencido(e) ? 700 : 400 }}>{px ? px.toLocaleDateString('es-AR') + (vencido(e) ? ' · vencido' : '') : '—'}</td>
                  <td style={s.tablaCell}>{fmt$(gastoTotal(e.id))}</td>
                  <td style={{ ...s.tablaCell, whiteSpace: 'nowrap' }}>
                    <button style={{ ...s.btnPrimario('#15803d'), padding: '5px 10px', fontSize: 12 }} onClick={() => setFm({ equipo_id: e.id, fecha: hoyISO(), tipo: 'preventivo', costo: '', descripcion: '', estado: e.estado === 'baja' ? 'baja' : 'operativo' })}>Mantenimiento</button>{' '}
                    <button style={{ ...s.btnSecundario, padding: '5px 10px', fontSize: 12 }} onClick={() => setHist(hist === e.id ? null : e.id)}>Historial</button>{' '}
                    <button style={{ ...s.btnSecundario, padding: '5px 10px', fontSize: 12 }} onClick={() => setForm({ ...e })}>Editar</button>{' '}
                    <button style={s.btnPeligro} onClick={async () => { if (confirm('¿Eliminar este equipo y su historial?')) { await supabase.from('equipos').delete().eq('id', e.id); cargar() } }}><Trash2 size={13} /></button>
                    {hist === e.id && (
                      <div style={{ textAlign: 'left', whiteSpace: 'normal', marginTop: 8, fontSize: 12.5, minWidth: 260 }}>
                        {mant.filter(m => m.equipo_id === e.id).map(m => <div key={m.id} style={{ borderTop: '1px solid #e2e8f0', padding: '4px 0' }}>{fmtFecha(m.fecha)} · {m.tipo}{m.costo ? ' · $ ' + Math.round(m.costo).toLocaleString('es-AR') : ''}{m.descripcion && <div style={{ color: paleta.muted }}>{m.descripcion}</div>}</div>)}
                        {!mant.some(m => m.equipo_id === e.id) && <div style={{ color: paleta.muted }}>Sin mantenimientos.</div>}
                      </div>)}
                  </td>
                </tr>)
            })}
            {lista.length === 0 && <tr><td colSpan={7} style={{ ...s.tablaCell, textAlign: 'center', color: paleta.muted }}>Todavía no cargaste equipos.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
