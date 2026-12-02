import { useState, useEffect } from 'react';
import { Drawer } from './Drawer';
import { useDrawers } from '../../context/DrawerContext';
import { api } from '../../services/api';
import { Monitor, Pencil, Save, X } from 'lucide-react';

export function PcDrawer({ onSaved }) {
  const { pcDrawerState, closePcDrawer, triggerPcRefresh } = useDrawers();
  const { isOpen, data } = pcDrawerState;
  
  const isEditing = !!data?.pcId;

  const [formData, setFormData] = useState({
    pcId: '', nombreEquipo: '', tipo: 'Escritorio',
    marca: '', modelo: '', serial: '', ip: '', so: 'Windows 10',
    usuarioAsignado: '', area: '', estado: 'Activo', notas: ''
  });
  
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && data) {
      setFormData({
        pcId: data.pcId || '',
        nombreEquipo: data.nombreEquipo || '',
        tipo: data.tipo || 'Escritorio',
        marca: data.marca || '',
        modelo: data.modelo || '',
        serial: data.serial || '',
        ip: data.ip || '',
        so: data.so || 'Windows 10',
        usuarioAsignado: data.usuarioAsignado || '',
        area: data.area || '',
        estado: data.estado || 'Activo',
        notas: data.notas || ''
      });
    } else if (isOpen && !data) {
      setFormData({
        pcId: '', nombreEquipo: '', tipo: 'Escritorio',
        marca: '', modelo: '', serial: '', ip: '', so: 'Windows 10',
        usuarioAsignado: '', area: '', estado: 'Activo', notas: ''
      });
    }
  }, [isOpen, data]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      let res;
      if (isEditing) {
        res = await api.editarPC(formData.pcId, formData);
      } else {
        res = await api.registrarPC(formData);
      }
      
      if (res.success) {
        if (onSaved) onSaved();
        triggerPcRefresh();
        closePcDrawer();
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

  return (
    <Drawer 
      isOpen={isOpen} 
      onClose={closePcDrawer} 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isEditing ? <Pencil size={20} /> : <Monitor size={20} />}
          {isEditing ? 'Editar PC' : 'Registrar Nueva PC'}
        </div>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>ID del Equipo</label>
            <input 
              className="form-control" 
              style={{ width: '100%', backgroundColor: isEditing ? 'var(--bg2)' : 'var(--bg)' }}
              name="pcId" 
              value={formData.pcId} 
              onChange={handleChange} 
              readOnly={isEditing}
              placeholder={isEditing ? '' : 'Auto-generado si se omite'}
            />
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Nombre en Red *</label>
            <input 
              className="form-control" 
              style={{ width: '100%' }}
              name="nombreEquipo" 
              value={formData.nombreEquipo} 
              onChange={handleChange} 
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Tipo</label>
            <select className="form-control" style={{ width: '100%' }} name="tipo" value={formData.tipo} onChange={handleChange}>
              <option value="Escritorio">Escritorio</option>
              <option value="Laptop">Laptop</option>
              <option value="All-in-One">All-in-One</option>
              <option value="Servidor">Servidor</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Sistema Operativo</label>
            <input className="form-control" style={{ width: '100%' }} name="so" value={formData.so} onChange={handleChange} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Marca</label>
            <input className="form-control" style={{ width: '100%' }} name="marca" value={formData.marca} onChange={handleChange} />
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Modelo</label>
            <input className="form-control" style={{ width: '100%' }} name="modelo" value={formData.modelo} onChange={handleChange} />
          </div>
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Número de Serie / Etiqueta de Servicio</label>
          <input className="form-control" style={{ width: '100%' }} name="serial" value={formData.serial} onChange={handleChange} />
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Dirección IP</label>
          <input className="form-control" style={{ width: '100%' }} name="ip" value={formData.ip} onChange={handleChange} placeholder="Ej: 192.168.1.50" />
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4px 0' }} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Usuario Asignado</label>
            <input className="form-control" style={{ width: '100%' }} name="usuarioAsignado" value={formData.usuarioAsignado} onChange={handleChange} />
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Ubicación / Área</label>
            <input className="form-control" style={{ width: '100%' }} name="area" value={formData.area} onChange={handleChange} placeholder="Ej: Rosario > RRHH" />
          </div>
        </div>

        {isEditing && (
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Estado</label>
            <select className="form-control" style={{ width: '100%' }} name="estado" value={formData.estado} onChange={handleChange}>
              <option value="Activo">Activo</option>
              <option value="Mantenimiento">Mantenimiento</option>
              <option value="Baja">Baja</option>
            </select>
          </div>
        )}

        <div style={{ flex: 1 }}>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Notas</label>
          <textarea 
            className="form-control" 
            style={{ width: '100%', height: '80px', resize: 'vertical' }} 
            name="notas" 
            value={formData.notas} 
            onChange={handleChange}
          ></textarea>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
          <button type="button" className="btn btn-secondary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} onClick={closePcDrawer}>
            <X size={16} /> Cancelar
          </button>
          <button type="submit" className="btn btn-primary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} disabled={loading}>
            {loading ? 'Guardando...' : (
              <>
                <Save size={16} /> {isEditing ? 'Guardar Cambios' : 'Registrar Equipo'}
              </>
            )}
          </button>
        </div>

      </form>
    </Drawer>
  );
}
