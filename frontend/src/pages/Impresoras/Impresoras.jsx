import { useState, useEffect, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';
import { useDrawers } from '../../context/DrawerContext';
import { Printer, PlusSquare, Search, Pencil, CheckCircle, Wrench, XCircle, Eye, ClipboardCheck, Settings } from 'lucide-react';
import styles from './Impresoras.module.css';

export function Impresoras() {
  const { openPrinterDrawer, refreshPrinterCount } = useDrawers();
  const [impresoras, setImpresoras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [estado, setEstado] = useState('');

  useEffect(() => {
    loadImpresoras();
  }, [refreshPrinterCount]);

  const loadImpresoras = async () => {
    setLoading(true);
    try {
      const res = await api.getImpresoras();
      if (res.success) {
        setImpresoras(res.data);
      }
    } catch (error) {
      console.error('Error loading impresoras:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredImpresoras = useMemo(() => {
    let result = impresoras;
    
    if (estado) {
      result = result.filter(p => p.estado === estado);
    }
    
    if (ubicacion) {
      result = result.filter(p => 
        (p.delegacion || '').toLowerCase() === ubicacion.toLowerCase() || 
        (p.ubicacion || '').toLowerCase().includes(ubicacion.toLowerCase())
      );
    }
    
    if (search.length >= 1) {
      const s = search.toLowerCase();
      result = result.filter(p => {
        return [
          p.nombre, p.printerId, p.usuarioAsignado, p.ubicacion, p.delegacion,
          p.tipo, p.marca, p.modelo, p.serial, p.ip, p.notas
        ].some(v => (v || '').toLowerCase().includes(s));
      });
    }
    
    return result;
  }, [impresoras, search, estado, ubicacion]);

  const renderBadge = (estadoImpresora) => {
    switch (estadoImpresora) {
      case 'Activa': return <span className="badge badge-ok" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={12} /> Activa</span>;
      case 'Revisión': return <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Eye size={12} /> Revisión</span>;
      case 'Reparación': return <span className="badge badge-warn" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Wrench size={12} /> Reparación</span>;
      case 'Control': return <span className="badge badge-mute" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><ClipboardCheck size={12} /> Control</span>;
      case 'Mantenimiento': return <span className="badge badge-warn" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Settings size={12} /> Mantenimiento</span>;
      case 'Baja': return <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><XCircle size={12} /> Baja</span>;
      default: return <span className="badge badge-info">{estadoImpresora}</span>;
    }
  };

  const handleEdit = (impresora) => {
    openPrinterDrawer(impresora);
  };

  // Stats cards
  const statsData = useMemo(() => {
    const total = impresoras.length;
    const activas = impresoras.filter(i => i.estado === 'Activa').length;
    const enRevision = impresoras.filter(i => i.estado === 'Revisión').length;
    const enReparacion = impresoras.filter(i => i.estado === 'Reparación').length;
    const enControl = impresoras.filter(i => i.estado === 'Control').length;
    const enMantenimiento = impresoras.filter(i => i.estado === 'Mantenimiento').length;
    return { total, activas, enRevision, enReparacion, enControl, enMantenimiento };
  }, [impresoras]);

  return (
    <div className="view active" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="view-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Printer size={22} color="var(--primary)" /> Control de Impresoras
        </h2>
        <button className="btn btn-primary" onClick={() => openPrinterDrawer()} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <PlusSquare size={16} /> Registrar Impresora
        </button>
      </div>

      {/* Stats Summary */}
      <div className={styles.statsRow}>
        <div className={`${styles.miniStat}`} onClick={() => setEstado('')}>
          <div className={styles.miniStatVal}>{statsData.total}</div>
          <div className={styles.miniStatLbl}>Total</div>
        </div>
        <div className={`${styles.miniStat} ${styles.statOk}`} onClick={() => setEstado('Activa')}>
          <div className={styles.miniStatVal}>{statsData.activas}</div>
          <div className={styles.miniStatLbl}>Activas</div>
        </div>
        <div className={`${styles.miniStat} ${styles.statInfo}`} onClick={() => setEstado('Revisión')}>
          <div className={styles.miniStatVal}>{statsData.enRevision}</div>
          <div className={styles.miniStatLbl}>Revisión</div>
        </div>
        <div className={`${styles.miniStat} ${styles.statWarn}`} onClick={() => setEstado('Reparación')}>
          <div className={styles.miniStatVal}>{statsData.enReparacion}</div>
          <div className={styles.miniStatLbl}>Reparación</div>
        </div>
        <div className={`${styles.miniStat} ${styles.statMute}`} onClick={() => setEstado('Control')}>
          <div className={styles.miniStatVal}>{statsData.enControl}</div>
          <div className={styles.miniStatLbl}>Control</div>
        </div>
        <div className={`${styles.miniStat} ${styles.statWarn}`} onClick={() => setEstado('Mantenimiento')}>
          <div className={styles.miniStatVal}>{statsData.enMantenimiento}</div>
          <div className={styles.miniStatLbl}>Manten.</div>
        </div>
      </div>

      <Card className={styles.filterCard}>
        <div className={styles.filterRow}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              className="form-control search-ctl" 
              placeholder="Buscar por nombre, modelo, IP, serie, ubicación..." 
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
            <option value="Activa">Activa</option>
            <option value="Revisión">En Revisión</option>
            <option value="Reparación">En Reparación</option>
            <option value="Control">En Control</option>
            <option value="Mantenimiento">Mantenimiento</option>
          </select>
        </div>
        <div className="filter-actions-row">
          <span className="records-count">
            {filteredImpresoras.length} de {impresoras.length} impresoras
          </span>
        </div>
      </Card>

      <Card>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Marca / Modelo</th>
                <th>IP</th>
                <th>Ubicación</th>
                <th>Responsable</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="9" className="loading-cell"><div className="spinner"></div> Cargando...</td></tr>
              ) : filteredImpresoras.length === 0 ? (
                <tr><td colSpan="9" className="empty-cell">Sin impresoras que coincidan con el filtro</td></tr>
              ) : (
                filteredImpresoras.map(p => (
                  <tr key={p.printerId}>
                    <td className="monospace">{p.printerId || '—'}</td>
                    <td><strong>{p.nombre || '—'}</strong></td>
                    <td>{p.tipo || '—'}</td>
                    <td>{p.marca || ''} {p.modelo || ''}</td>
                    <td><small className="monospace">{p.ip || '—'}</small></td>
                    <td>
                      <strong>{p.delegacion || '—'}</strong><br/>
                      <small className="text-muted">{p.ubicacion || '—'}</small>
                    </td>
                    <td>{p.usuarioAsignado || '—'}</td>
                    <td>{renderBadge(p.estado)}</td>
                    <td className="actions-cell">
                      <button 
                        className="btn btn-sm btn-primary" 
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => handleEdit(p)}
                      >
                        <Pencil size={14} /> Editar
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
