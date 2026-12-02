import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ClipboardList, PlusSquare, Search, Pencil, Trash2, FilterX } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';
import { useDrawers } from '../../context/DrawerContext';
import styles from './Historial.module.css';

export function Historial() {
  const location = useLocation();
  const navigate = useNavigate();
  const { openHistorialDrawer, refreshHistorialCount } = useDrawers();
  
  // Si venimos navegando desde otra vista (ej. Dashboard) con state.pcId
  const initialPcId = location.state?.pcId || '';

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pcList, setPcList] = useState([]);
  
  // Filters
  const [search, setSearch] = useState('');
  const [pcId, setPcId] = useState(initialPcId);
  const [ubicacion, setUbicacion] = useState('');
  const [tipo, setTipo] = useState('');
  const [estado, setEstado] = useState('');
  const [prioridad, setPrioridad] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  
  // Pagination
  const [page, setPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    loadHistorial();
    api.getPCsDropdown().then(res => {
      if (res.success) setPcList(res.data);
    }).catch(() => {});
  }, [refreshHistorialCount]);

  // Si cambia el filtro, volvemos a la página 1
  useEffect(() => {
    setPage(1);
  }, [search, pcId, ubicacion, tipo, estado, prioridad, fechaDesde, fechaHasta]);

  const loadHistorial = async () => {
    setLoading(true);
    try {
      const res = await api.getHistorial();
      if (res.success && res.data.records) {
        setRecords(res.data.records);
      }
    } catch (error) {
      console.error('Error loading historial:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm('¿Seguro que deseas eliminar este registro?')) return;
    try {
      const res = await api.eliminarRegistro(id);
      if (res.success) {
        loadHistorial();
      } else {
        alert('Error: ' + res.message);
      }
    } catch (err) {
      console.error(err);
      alert('Error de conexión al eliminar');
    }
  };

  const hasActiveFilters = search || pcId || ubicacion || tipo || estado || prioridad || fechaDesde || fechaHasta;

  const clearFilters = () => {
    setSearch('');
    setPcId('');
    setUbicacion('');
    setTipo('');
    setEstado('');
    setPrioridad('');
    setFechaDesde('');
    setFechaHasta('');
    setPage(1);
  };

  const filteredRecords = useMemo(() => {
    let result = records;

    if (pcId) {
      result = result.filter(r => r.pcId === pcId);
    }
    if (ubicacion) {
      result = result.filter(r => 
        (r.delegacion || '').toLowerCase() === ubicacion.toLowerCase() || 
        (r.area || '').toLowerCase().includes(ubicacion.toLowerCase())
      );
    }
    if (tipo) {
      result = result.filter(r => r.tipoCambio === tipo);
    }
    if (estado) {
      result = result.filter(r => r.estado === estado);
    }
    if (prioridad) {
      result = result.filter(r => r.prioridad === prioridad);
    }
    if (fechaDesde) {
      result = result.filter(r => (r.fechaEvento || '').substring(0, 10) >= fechaDesde);
    }
    if (fechaHasta) {
      result = result.filter(r => (r.fechaEvento || '').substring(0, 10) <= fechaHasta);
    }
    if (search.length >= 2) {
      const s = search.toLowerCase();
      result = result.filter(r => {
        return [
          r.pcId, r.pcNombre, r.usuarioPc, r.area, r.delegacion,
          r.descripcion, r.responsable, r.notas, r.tipoCambio, r.subtipo
        ].some(v => (v || '').toLowerCase().includes(s));
      });
    }

    return result;
  }, [records, search, pcId, ubicacion, tipo, estado, prioridad, fechaDesde, fechaHasta]);

  // Pagination logic
  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / itemsPerPage));
  const paginatedRecords = filteredRecords.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const d = new Date(dateString);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const renderEstadoBadge = (estadoStr) => {
    switch (estadoStr) {
      case 'Completado': return <span className="badge badge-ok">Completado</span>;
      case 'Pendiente': return <span className="badge badge-mute">Pendiente</span>;
      case 'En Progreso': return <span className="badge badge-info">En Progreso</span>;
      case 'Anulado': return <span className="badge badge-danger">Anulado</span>;
      default: return <span className="badge">{estadoStr}</span>;
    }
  };

  const renderPrioBadge = (prio) => {
    switch (prio) {
      case 'Alta': return <span className="badge badge-danger">Alta</span>;
      case 'Normal': return <span className="badge badge-info">Normal</span>;
      case 'Baja': return <span className="badge badge-ok">Baja</span>;
      default: return <span className="badge badge-mute">{prio || '—'}</span>;
    }
  };

  return (
    <div className="view active" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="view-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ClipboardList size={22} color="var(--primary)" /> Historial de Cambios
        </h2>
        <button className="btn btn-primary" onClick={() => openHistorialDrawer()} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <PlusSquare size={16} /> Nuevo Registro
        </button>
      </div>

      <Card className={styles.filterCard}>
        <div className={styles.filterGrid}>
          {/* Row 1: Search bar spanning full width */}
          <div style={{ position: 'relative', gridColumn: '1 / -1' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              className="form-control" 
              placeholder="Buscar por descripción, responsable, notas, PC..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '32px', width: '100%' }}
            />
          </div>
          
          {/* Row 2: PC + Ubicación + Tipo + Estado */}
          <select 
            className="form-control"
            value={pcId}
            onChange={(e) => setPcId(e.target.value)}
          >
            <option value="">Todos los PCs</option>
            {pcList.map(pc => (
              <option key={pc.pcId} value={pc.pcId}>{pc.label}</option>
            ))}
          </select>

          <select 
            className="form-control"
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
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
          >
            <option value="">Todos los tipos</option>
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

          <select 
            className="form-control"
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
          >
            <option value="">Todos los estados</option>
            <option value="Pendiente">Pendiente</option>
            <option value="En Progreso">En Progreso</option>
            <option value="Completado">Completado</option>
            <option value="Anulado">Anulado</option>
          </select>

          {/* Row 3: Prioridad + Fecha desde + Fecha hasta */}
          <select 
            className="form-control"
            value={prioridad}
            onChange={(e) => setPrioridad(e.target.value)}
          >
            <option value="">Todas las prioridades</option>
            <option value="Baja">Baja</option>
            <option value="Normal">Normal</option>
            <option value="Alta">Alta</option>
          </select>

          <input 
            type="date" 
            className="form-control" 
            title="Fecha Desde"
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
          />
          <input 
            type="date" 
            className="form-control" 
            title="Fecha Hasta"
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
          />

          {hasActiveFilters && (
            <button 
              className="btn btn-secondary" 
              onClick={clearFilters}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
            >
              <FilterX size={14} /> Limpiar
            </button>
          )}
        </div>

        <div className="filter-actions-row" style={{ marginTop: '10px' }}>
          <span className="records-count">
            {filteredRecords.length === records.length
              ? `${records.length} registro${records.length !== 1 ? 's' : ''}`
              : `${filteredRecords.length} de ${records.length} registros`}
          </span>
        </div>
      </Card>

      <Card>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Equipo / PC</th>
                <th>Usuario / Área</th>
                <th>Tipo</th>
                <th>Descripción</th>
                <th>Responsable</th>
                <th>Estado</th>
                <th>Prioridad</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="9" className="loading-cell"><div className="spinner"></div> Cargando...</td></tr>
              ) : paginatedRecords.length === 0 ? (
                <tr><td colSpan="9" className="empty-cell">No se encontraron registros de historial</td></tr>
              ) : (
                paginatedRecords.map(r => (
                  <tr key={r.id}>
                    <td className="nowrap">{formatDate(r.fechaEvento)}</td>
                    <td>
                      <strong>{r.pcNombre || '—'}</strong><br/>
                      <small className="monospace text-muted" style={{cursor: 'pointer'}} onClick={() => navigate('/equipos')}>
                        {r.pcId}
                      </small>
                    </td>
                    <td>
                      {r.usuarioPc || '—'}<br/>
                      <small className="text-muted">{r.delegacion}</small>
                    </td>
                    <td>
                      <strong>{r.tipoCambio}</strong><br/>
                      <small className="text-muted">{r.subtipo || ''}</small>
                    </td>
                    <td className="desc-cell" title={r.descripcion}>{r.descripcion}</td>
                    <td>{r.responsable || '—'}</td>
                    <td>{renderEstadoBadge(r.estado)}</td>
                    <td>{renderPrioBadge(r.prioridad)}</td>
                    <td className="actions-cell">
                      <button 
                        className="btn btn-sm btn-primary" 
                        onClick={() => openHistorialDrawer(r)} 
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginRight: '4px' }}
                        title="Editar"
                      >
                        <Pencil size={14} /> Editar
                      </button>
                      <button 
                        className="btn btn-sm btn-danger" 
                        onClick={() => handleEliminar(r.id)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Eliminar"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {!loading && filteredRecords.length > 0 && (
          <div className={styles.pagination}>
            <div className="text-muted" style={{ fontSize: '11px' }}>
              Mostrando {((page - 1) * itemsPerPage) + 1} a {Math.min(page * itemsPerPage, filteredRecords.length)} de {filteredRecords.length} registros
            </div>
            <div className={styles.pageButtons}>
              <button 
                className="btn btn-sm btn-secondary" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Anterior
              </button>
              <span style={{ fontSize: '12px', fontWeight: 600 }}>Página {page} de {totalPages}</span>
              <button 
                className="btn btn-sm btn-secondary" 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
