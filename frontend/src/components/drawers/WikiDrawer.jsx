import { useState, useEffect } from 'react';
import { Drawer } from './Drawer';
import { useDrawers } from '../../context/DrawerContext';
import { api } from '../../services/api';
import { BookOpen, Pencil, Save, X } from 'lucide-react';

export function WikiDrawer({ onSaved }) {
  const { wikiDrawerState, closeWikiDrawer, triggerWikiRefresh } = useDrawers();
  const { isOpen, data } = wikiDrawerState;
  
  const isEditing = !!data?.id;

  const [formData, setFormData] = useState({
    id: '', titulo: '', categoria: 'Fallas', contenido: '', enlaces: ''
  });
  
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && data) {
      setFormData({
        id: data.id || '',
        titulo: data.titulo || '',
        categoria: data.categoria || 'Fallas',
        contenido: data.contenido || '',
        enlaces: data.enlaces || ''
      });
    } else if (isOpen && !data) {
      setFormData({ id: '', titulo: '', categoria: 'Fallas', contenido: '', enlaces: '' });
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
        res = await api.editarWiki(formData.id, formData);
      } else {
        res = await api.crearWiki(formData);
      }
      
      if (res.success) {
        triggerWikiRefresh();
        if (onSaved) onSaved();
        closeWikiDrawer();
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
      onClose={closeWikiDrawer} 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isEditing ? <Pencil size={20} /> : <BookOpen size={20} />}
          {isEditing ? 'Editar Artículo Wiki' : 'Nuevo Artículo Wiki'}
        </div>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
        
        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Título <span className="req">*</span></label>
          <input 
            className="form-control" 
            style={{ width: '100%' }}
            name="titulo" 
            value={formData.titulo} 
            onChange={handleChange} 
            placeholder="Ej: Solución a error de red 404"
            required
          />
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Categoría <span className="req">*</span></label>
          <select className="form-control" style={{ width: '100%' }} name="categoria" value={formData.categoria} onChange={handleChange} required>
            <option value="Fallas">Fallas</option>
            <option value="Incidencias">Incidencias</option>
            <option value="Documentación">Documentación</option>
            <option value="Links">Links</option>
            <option value="Otro">Otro</option>
          </select>
        </div>

        <div style={{ flex: 1 }}>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Contenido <span className="req">*</span></label>
          <textarea 
            className="form-control" 
            style={{ width: '100%', height: '200px', resize: 'vertical' }} 
            name="contenido" 
            value={formData.contenido} 
            onChange={handleChange}
            placeholder="Escribe el contenido detallado aquí..."
            required
          ></textarea>
        </div>

        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>Enlaces útiles (opcional)</label>
          <textarea 
            className="form-control" 
            style={{ width: '100%', height: '60px', resize: 'vertical' }} 
            name="enlaces" 
            value={formData.enlaces} 
            onChange={handleChange}
            placeholder="http://..., https://..."
          ></textarea>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
          <button type="button" className="btn btn-secondary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} onClick={closeWikiDrawer}>
            <X size={16} /> Cancelar
          </button>
          <button type="submit" className="btn btn-primary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} disabled={loading}>
            {loading ? 'Guardando...' : (
              <>
                <Save size={16} /> {isEditing ? 'Guardar Artículo' : 'Crear Artículo'}
              </>
            )}
          </button>
        </div>

      </form>
    </Drawer>
  );
}
