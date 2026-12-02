import { useState, useEffect } from 'react';
import { Drawer } from './Drawer';
import { useDrawers } from '../../context/DrawerContext';
import { api } from '../../services/api';
import { Printer, Pencil, Save, X } from 'lucide-react';

export function PrinterDrawer({ onSaved }) {
  const { printerDrawerState, closePrinterDrawer, triggerPrinterRefresh } = useDrawers();
  const { isOpen, data } = printerDrawerState;
  
  const isEditing = !!data?.printerId;

  const [formData, setFormData] = useState({
    printerId: '', nombre: '', tipo: 'Láser',
    marca: '', modelo: '', serial: '', ip: '',
    ubicacion: '', usuarioAsignado: '', estado: 'Activa', notas: ''
  });
  
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && data) {
      setFormData({
        printerId: data.printerId || '',
        nombre: data.nombre || '',
        tipo: data.tipo || 'Láser',
        marca: data.marca || '',
        modelo: data.modelo || '',
        serial: data.serial || '',
        ip: data.ip || '',
        ubicacion: data.ubicacion || '',
        usuarioAsignado: data.usuarioAsignado || '',
        estado: data.estado || 'Activa',
        notas: data.notas || ''
      });
    } else if (isOpen && !data) {
      setFormData({
        printerId: '', nombre: '', tipo: 'Láser',
        marca: '', modelo: '', serial: '', ip: '',
        ubicacion: '', usuarioAsignado: '', estado: 'Activa', notas: ''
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
        res = await api.editarImpresora(formData.printerId, formData);
      } else {
        res = await api.registrarImpresora(formData);
      }
      
      if (res.success) {
        if (onSaved) onSaved();
        triggerPrinterRefresh();
        closePrinterDrawer();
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
      onClose={closePrinterDrawer} 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isEditing ? <Pencil size={20} /> : <Printer size={20} />}
          {isEditing ? 'Editar Impresora' : 'Registrar Nueva Impresora'}
        </div>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>ID de Impresora</label>
            <input 
              className="form-control" 
              style={{ width: '100%', backgroundColor: isEditing ? 'var(--bg2)' : 'var(--bg)' }}
              name="printerId" 
              value={formData.printerId} 
              onChange={handleChange} 
              readOnly={isEditing}
              placeholder={isEditing ? '' : 'Auto-generado si se omite'}
            />
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Nombre / Alias *</label>
            <input 
              className="form-control" 
              style={{ width: '100%' }}
              name="nombre" 
              value={formData.nombre} 
              onChange={handleChange} 
              required
              placeholder="Ej: IMP-RRHH-Piso2"
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Tipo</label>
            <select className="form-control" style={{ width: '100%' }} name="tipo" value={formData.tipo} onChange={handleChange}>
              <option value="Láser">Láser</option>
              <option value="Inyección">Inyección de Tinta</option>
              <option value="Matricial">Matricial</option>
              <option value="Multifunción">Multifunción</option>
              <option value="Térmica">Térmica</option>
              <option value="Plotter">Plotter</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Dirección IP</label>
            <input className="form-control" style={{ width: '100%' }} name="ip" value={formData.ip} onChange={handleChange} placeholder="Ej: 192.168.1.200" />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Marca</label>
            <input className="form-control" style={{ width: '100%' }} name="marca" value={formData.marca} onChange={handleChange} placeholder="Ej: HP, Brother, Epson" />
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Modelo</label>
            <input className="form-control" style={{ width: '100%' }} name="modelo" value={formData.modelo} onChange={handleChange} />
          </div>
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Número de Serie</label>
          <input className="form-control" style={{ width: '100%' }} name="serial" value={formData.serial} onChange={handleChange} />
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4px 0' }} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Ubicación</label>
            <input className="form-control" style={{ width: '100%' }} name="ubicacion" value={formData.ubicacion} onChange={handleChange} placeholder="Ej: Rosario > RRHH" />
          </div>
          <div>
            <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Usuario Responsable</label>
            <input className="form-control" style={{ width: '100%' }} name="usuarioAsignado" value={formData.usuarioAsignado} onChange={handleChange} />
          </div>
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Estado</label>
          <select className="form-control" style={{ width: '100%' }} name="estado" value={formData.estado} onChange={handleChange}>
            <option value="Activa">🟢 Activa</option>
            <option value="Revisión">🔍 En Revisión</option>
            <option value="Reparación">🔧 En Reparación</option>
            <option value="Control">📋 En Control</option>
            <option value="Mantenimiento">🛠️ Mantenimiento</option>
            <option value="Baja">❌ Baja</option>
          </select>
        </div>

        <div style={{ flex: 1 }}>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Notas</label>
          <textarea 
            className="form-control" 
            style={{ width: '100%', height: '80px', resize: 'vertical' }} 
            name="notas" 
            value={formData.notas} 
            onChange={handleChange}
            placeholder="Observaciones, problemas conocidos, etc."
          ></textarea>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
          <button type="button" className="btn btn-secondary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} onClick={closePrinterDrawer}>
            <X size={16} /> Cancelar
          </button>
          <button type="submit" className="btn btn-primary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} disabled={loading}>
            {loading ? 'Guardando...' : (
              <>
                <Save size={16} /> {isEditing ? 'Guardar Cambios' : 'Registrar Impresora'}
              </>
            )}
          </button>
        </div>

      </form>
    </Drawer>
  );
}
