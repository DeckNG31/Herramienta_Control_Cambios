import { useState, useEffect } from 'react';
import { Pencil, PlusSquare, Save, X } from 'lucide-react';
import { Drawer } from './Drawer';
import { useDrawers } from '../../context/DrawerContext';
import { api } from '../../services/api';

const SUBS = {
  Hardware: ['RAM', 'Disco', 'CPU', 'GPU', 'Fuente', 'Teclado', 'Monitor', 'Red', 'Otro'],
  Software: ['Windows', 'Antivirus', 'Office', 'Drivers', 'Aplicación', 'Otro'],
  Mantenimiento: ['Limpieza', 'Diagnóstico', 'Backup', 'Configuración', 'Otro'],
  Incidencia: ['Error', 'Falla', 'Lentitud', 'Pérdida de datos', 'Otro'],
  'Red / Conectividad': ['Switch', 'Cableado', 'WiFi', 'VPN', 'DNS', 'Firewall', 'Otro'],
  'Baja de Equipo': ['Obsolescencia', 'Daño irreparable', 'Robo', 'Otro'],
  'Asignación': ['Nuevo ingreso', 'Cambio de área', 'Reemplazo', 'Otro'],
  'Soporte Técnico': ['Remoto', 'Presencial', 'Otro'],
  Otro: ['General'],
};

export function HistorialDrawer({ onSaved }) {
  const { historialDrawerState, closeHistorialDrawer, triggerHistorialRefresh } = useDrawers();
  const { isOpen, data } = historialDrawerState;
  
  const isEditing = !!data?.id;

  const [formData, setFormData] = useState({
    id: '', pcId: '', tipoCambio: 'Mantenimiento',
    subtipo: '', descripcion: '', responsable: 'Soporte IT',
    estado: 'Completado', prioridad: 'Normal', notas: '', fechaEvento: ''
  });
  
  const [pcList, setPcList] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Cargar lista de PCs para el dropdown
      api.getPCsDropdown().then(res => {
        if (res.success) setPcList(res.data);
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && data) {
      setFormData({
        id: data.id || '',
        pcId: data.pcId || '',
        tipoCambio: data.tipoCambio || 'Mantenimiento',
        subtipo: data.subtipo || '',
        descripcion: data.descripcion || '',
        responsable: data.responsable || 'Soporte IT',
        estado: data.estado || 'Completado',
        prioridad: data.prioridad || 'Normal',
        notas: data.notas || '',
        // If editing, extract YYYY-MM-DD from date string
        fechaEvento: data.fechaEvento ? data.fechaEvento.substring(0, 10) : ''
      });
    } else if (isOpen && !data) {
      // Default new form
      const today = new Date().toISOString().substring(0, 10);
      setFormData({
        id: '', pcId: '', tipoCambio: 'Mantenimiento',
        subtipo: '', descripcion: '', responsable: 'Soporte IT',
        estado: 'Completado', prioridad: 'Normal', notas: '', fechaEvento: today
      });
    }
  }, [isOpen, data]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      // Reset subtipo when tipoCambio changes
      if (name === 'tipoCambio') {
        updated.subtipo = '';
      }
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      let res;
      if (isEditing) {
        res = await api.editarRegistro(formData.id, formData);
      } else {
        res = await api.registrarCambio(formData);
      }
      
      if (res.success) {
        if (onSaved) onSaved();
        triggerHistorialRefresh();
        closeHistorialDrawer();
      } else {
        alert('Error: ' + res.message);
      }
    } catch (error) {
      console.error(error);
      alert('Error de conexión con el servidor');
    } finally {
      setLoading(false);
    }
  };

  const subtipoOptions = SUBS[formData.tipoCambio] || [];

  return (
    <Drawer 
      isOpen={isOpen} 
      onClose={closeHistorialDrawer} 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isEditing ? <Pencil size={20} /> : <PlusSquare size={20} />}
          {isEditing ? 'Editar Registro' : 'Nuevo Movimiento / Cambio'}
        </div>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
        
        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>PC / Equipo Asociado *</label>
          <select 
            className="form-control" 
            style={{ width: '100%' }}
            name="pcId" 
            value={formData.pcId} 
            onChange={handleChange} 
            required
          >
            <option value="">-- Seleccionar PC --</option>
            {pcList.map(pc => (
              <option key={pc.pcId} value={pc.pcId}>{pc.label}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Tipo de Cambio *</label>
            <select className="form-control" style={{ width: '100%' }} name="tipoCambio" value={formData.tipoCambio} onChange={handleChange} required>
              <option value="">— Seleccionar —</option>
              <option value="Hardware">Hardware</option>
              <option value="Software">Software</option>
              <option value="Mantenimiento">Mantenimiento</option>
              <option value="Incidencia">Incidencia</option>
              <option value="Red / Conectividad">Red / Conectividad</option>
              <option value="Baja de Equipo">Baja de Equipo</option>
              <option value="Asignación">Asignación</option>
              <option value="Soporte Técnico">Soporte Técnico</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Subtipo</label>
            <select className="form-control" style={{ width: '100%' }} name="subtipo" value={formData.subtipo} onChange={handleChange}>
              <option value="">—</option>
              {subtipoOptions.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Fecha del Evento *</label>
          <input 
            type="date"
            className="form-control" 
            style={{ width: '100%' }}
            name="fechaEvento" 
            value={formData.fechaEvento} 
            onChange={handleChange} 
            required
          />
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Descripción del Cambio *</label>
          <textarea 
            className="form-control" 
            style={{ width: '100%', height: '70px', resize: 'vertical' }} 
            name="descripcion" 
            value={formData.descripcion} 
            onChange={handleChange}
            required
            placeholder="Detalla lo que se realizó..."
          ></textarea>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Estado *</label>
            <select className="form-control" style={{ width: '100%' }} name="estado" value={formData.estado} onChange={handleChange} required>
              <option value="Pendiente">Pendiente</option>
              <option value="En Progreso">En Progreso</option>
              <option value="Completado">Completado</option>
              <option value="Anulado">Anulado</option>
            </select>
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Prioridad</label>
            <select className="form-control" style={{ width: '100%' }} name="prioridad" value={formData.prioridad} onChange={handleChange}>
              <option value="Baja">Baja</option>
              <option value="Normal">Normal</option>
              <option value="Alta">Alta</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Responsable</label>
          <input className="form-control" style={{ width: '100%' }} name="responsable" value={formData.responsable} onChange={handleChange} />
        </div>

        <div style={{ flex: 1 }}>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Notas Privadas / Observaciones</label>
          <textarea 
            className="form-control" 
            style={{ width: '100%', height: '80px', resize: 'vertical' }} 
            name="notas" 
            value={formData.notas} 
            onChange={handleChange}
            placeholder="Comentarios adicionales que no serán visibles para el usuario final..."
          ></textarea>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
          <button type="button" className="btn btn-secondary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} onClick={closeHistorialDrawer}>
            <X size={16} /> Cancelar
          </button>
          <button type="submit" className="btn btn-primary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} disabled={loading}>
            {loading ? 'Guardando...' : (
              <>
                <Save size={16} /> {isEditing ? 'Guardar Cambios' : 'Registrar'}
              </>
            )}
          </button>
        </div>

      </form>
    </Drawer>
  );
}
