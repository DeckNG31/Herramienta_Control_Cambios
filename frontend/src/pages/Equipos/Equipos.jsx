import { useState, useEffect, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { useDrawers } from '../../context/DrawerContext';
import { Monitor, RefreshCcw, PlusSquare, Search, Pencil, ClipboardList, CheckCircle, Wrench, XCircle } from 'lucide-react';
import styles from './Equipos.module.css';

export function Equipos() {
  const navigate = useNavigate();
  const { openPcDrawer, refreshPcCount } = useDrawers();
  const [pcs, setPcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [estado, setEstado] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    loadPCs();
  }, [refreshPcCount]);

  const loadPCs = async () => {
    setLoading(true);
    try {
      const res = await api.getPCs();
      if (res.success) {
        setPcs(res.data);
      }
    } catch (error) {
      console.error('Error loading PCs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await api.syncComputers();
      if (res.success) {
        alert(res.message); // En el futuro usar un Toast
        loadPCs();
      }
    } catch (error) {
      console.error('Error syncing GLPI:', error);
      alert('Error al sincronizar con GLPI');
    } finally {
      setSyncing(false);
    }
  };

  const filteredPcs = useMemo(() => {
    let result = pcs;
    
    if (estado) {
      result = result.filter(p => p.estado === estado);
    }
    
    if (ubicacion) {
      result = result.filter(p => 
        (p.delegacion || '').toLowerCase() === ubicacion.toLowerCase() || 
        (p.area || '').toLowerCase().includes(ubicacion.toLowerCase())
      );
    }
    
    if (search.length >= 1) {
      const s = search.toLowerCase();
      result = result.filter(p => {
        return [
          p.nombreEquipo, p.pcId, p.usuarioAsignado, p.area, p.delegacion,
          p.tipo, p.marca, p.modelo, p.serial, p.ip, p.so, p.notas
        ].some(v => (v || '').toLowerCase().includes(s));
      });
    }
    
    return result;
  }, [pcs, search, estado, ubicacion]);

  const renderBadge = (estadoPC) => {
    switch (estadoPC) {
      case 'Activo': return <span className="badge badge-ok" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={12} /> Activo</span>;
      case 'Mantenimiento': return <span className="badge badge-warn" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Wrench size={12} /> Mantenimiento</span>;
      case 'Baja': return <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><XCircle size={12} /> Baja</span>;
      default: return <span className="badge badge-info">{estadoPC}</span>;
    }
  };

  const handleEdit = (pc) => {
    openPcDrawer(pc);
  };

  return (
    <div className="view active" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="view-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Monitor size={22} color="var(--primary)" /> Catálogo de Equipos
        </h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className="btn btn-secondary" 
            onClick={handleSync} 
            disabled={syncing}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCcw size={16} className={syncing ? 'spinning' : ''} />
            {syncing ? 'Sincronizando...' : 'Sincronizar desde GLPI'}
          </button>
          <button className="btn btn-primary" onClick={() => openPcDrawer()} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <PlusSquare size={16} /> Registrar PC
          </button>
        </div>
      </div>

      <Card className={styles.filterCard}>
        <div className={styles.filterRow}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              className="form-control search-ctl" 
              placeholder="Buscar por nombre, usuario, IP, serie, área..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '32px', width: '100%' }}
            />
          </div>
          <select 
            className="form-control" 
            style={{ maxWidth: '180px' }}
            value={ubicacion}
            onChange={(e) => setUbicacion(e.target.value)}
          >
            <option value="">Todas las ubicaciones</option>
            <option value="Rosario">Rosario</option>
            <option value="Santa Fe">Santa Fe</option>
            <option value="Buenos Aires">Buenos Aires</option>
          </select>
          <select 
            className="form-control" 
            style={{ maxWidth: '180px' }}
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
          >
            <option value="">Todos los estados</option>
            <option value="Activo">Activo</option>
            <option value="Mantenimiento">Mantenimiento</option>
            <option value="Baja">Baja</option>
          </select>
        </div>
        <div className="filter-actions-row">
          <span className="records-count">
            {filteredPcs.length} de {pcs.length} equipos
          </span>
        </div>
      </Card>

      <Card>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Equipo</th>
                <th>Tipo</th>
                <th>Marca / Modelo</th>
                <th>Usuario</th>
                <th>Ubicación</th>
                <th>SO</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="9" className="loading-cell"><div className="spinner"></div> Cargando...</td></tr>
              ) : filteredPcs.length === 0 ? (
                <tr><td colSpan="9" className="empty-cell">Sin equipos que coincidan con el filtro</td></tr>
              ) : (
                filteredPcs.map(p => (
                  <tr key={p.pcId}>
                    <td className="monospace">{p.pcId || '—'}</td>
                    <td><strong>{p.nombreEquipo || '—'}</strong></td>
                    <td>{p.tipo || '—'}</td>
                    <td>{p.marca || ''} {p.modelo || ''}</td>
                    <td>{p.usuarioAsignado || '—'}</td>
                    <td>
                      <strong>{p.delegacion || '—'}</strong><br/>
                      <small className="text-muted">{p.area || '—'}</small>
                    </td>
                    <td><small>{p.so || '—'}</small></td>
                    <td>{renderBadge(p.estado)}</td>
                    <td className="actions-cell">
                      <button 
                        className="btn btn-sm btn-primary" 
                        style={{ marginRight: '4px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => handleEdit(p)}
                      >
                        <Pencil size={14} /> Editar
                      </button>
                      <button 
                        className="btn btn-sm btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => navigate('/historial', { state: { pcId: p.pcId } })}
                      >
                        <ClipboardList size={14} /> Historial
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

