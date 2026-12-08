import { useCallback } from 'react'
import { supabase } from './supabase.js'
import { VistaServicio } from './Servicio.jsx'

// Portal del cliente con usuario y contraseña: solo muestra los datos de su propio servicio
export default function PortalCliente({ perfil }) {
  const cargarRpc = useCallback(periodo => supabase.rpc('mi_servicio', { p_periodo: periodo }), [])
  const enviarRpc = useCallback((nombre, texto) => supabase.rpc('agregar_observacion_mi_servicio', { p_nombre: nombre, p_texto: texto }), [])
  return <VistaServicio cargarRpc={cargarRpc} enviarRpc={enviarRpc} nombreInicial={perfil?.nombre || ''} onSalir={() => supabase.auth.signOut()} />
}
