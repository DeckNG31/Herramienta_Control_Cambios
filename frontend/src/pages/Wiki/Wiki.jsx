import { useState, useEffect, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';
import { useDrawers } from '../../context/DrawerContext';
import { BookOpen, PlusSquare, Search, BookText, Pencil, Trash2, CalendarClock } from 'lucide-react';

export function Wiki() {
  const { openWikiDrawer, refreshWikiCount } = useDrawers();
  const [wiki, setWiki] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoria, setCategoria] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    loadWiki();
  }, [refreshWikiCount]);

  const loadWiki = async () => {
    setLoading(true);
    try {
      const res = await api.getWikiAll();
      if (res.success) {
        setWiki(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm('¿Seguro que deseas eliminar este artículo?')) return;
    try {
      const res = await api.eliminarWiki(id);
      if (res.success) {
        loadWiki();
      } else {
        alert(res.message);
      }
    } catch (err) {
      console.error(err);
      alert('Error de conexión al eliminar');
    }
  };

  const filteredWiki = useMemo(() => {
    let result = wiki;
    if (categoria) {
      result = result.filter(w => w.categoria === categoria);
    }
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(w => 
        (w.titulo || '').toLowerCase().includes(s) ||
        (w.contenido || '').toLowerCase().includes(s) ||
        (w.enlaces || '').toLowerCase().includes(s)
      );
    }
    return result;
  }, [wiki, search, categoria]);

  const getCatColor = (c) => {
    const colors = {
      'Fallas': 'badge-danger',
      'Incidencias': 'badge-warn',
      'Documentación': 'badge-info',
      'Links': 'badge-ok',
      'Otro': 'badge-mute'
    };
    return colors[c] || 'badge-mute';
  };

  return (
    <div className="view active" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="view-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BookOpen size={22} color="var(--primary)" /> Wiki / Base de Conocimiento
        </h2>
        <button className="btn btn-primary" onClick={() => openWikiDrawer()} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <PlusSquare size={16} /> Nuevo Artículo
        </button>
      </div>

      <Card style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              className="form-control" 
              placeholder="Buscar por título, contenido o palabras clave..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: '32px', width: '100%' }}
            />
          </div>
          <select 
            className="form-control" 
            style={{ width: '200px' }}
            value={categoria}
            onChange={e => setCategoria(e.target.value)}
          >
            <option value="">Todas las Categorías</option>
            <option value="Fallas">Fallas</option>
            <option value="Incidencias">Incidencias</option>
            <option value="Documentación">Documentación</option>
            <option value="Links">Links</option>
            <option value="Otro">Otro</option>
          </select>
        </div>
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        {loading ? (
          <div className="loading-cell"><div className="spinner"></div> Cargando base de conocimiento...</div>
        ) : filteredWiki.length === 0 ? (
          <div className="empty-cell" style={{ padding: '30px', textAlign: 'center' }}>No se encontraron artículos.</div>
        ) : (
          filteredWiki.map(w => (
            <Card key={w.id} style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <h3 
                  style={{ margin: 0, color: 'var(--primary)', cursor: 'pointer', fontSize: '18px' }}
                  onClick={() => setExpandedId(expandedId === w.id ? null : w.id)}
                >
                  {w.titulo}
                </h3>
                <span className={`badge ${getCatColor(w.categoria)}`}>{w.categoria}</span>
              </div>
              
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85em', marginBottom: '10px', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CalendarClock size={14} /> Actualizado: {new Date(w.fechaCreacion || w.fecha_actualizacion || Date.now()).toLocaleDateString()}
              </div>
              
              <div style={{ marginBottom: '5px', display: 'flex', gap: '6px' }}>
                <button className="btn btn-sm btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '4px' }} onClick={() => setExpandedId(expandedId === w.id ? null : w.id)}>
                  <BookText size={14} /> Leer Artículo
                </button>
                <button className="btn btn-sm btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '4px' }} onClick={() => openWikiDrawer(w)}>
                  <Pencil size={14} /> Editar
                </button>
                <button className="btn btn-sm btn-danger" style={{ display: 'flex', alignItems: 'center', gap: '4px' }} onClick={() => handleEliminar(w.id)}>
                  <Trash2 size={14} /> Eliminar
                </button>
              </div>

              {expandedId === w.id && (
                <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid var(--border)' }}>
                  <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, color: 'var(--t1)', fontSize: '14px' }}>
                    {w.contenido}
                  </div>
                  {w.enlaces && (
                    <div style={{ marginTop: '10px', fontSize: '0.9em', background: 'var(--bg-main)', padding: '8px', borderRadius: '4px' }}>
                      <strong>Enlaces:</strong> <a href={w.enlaces} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', wordBreak: 'break-all' }}>{w.enlaces}</a>
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
