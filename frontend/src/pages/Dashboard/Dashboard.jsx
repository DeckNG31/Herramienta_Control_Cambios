import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, X, Activity, Droplet } from 'lucide-react';
import styles from './Dashboard.module.css';

const COLORS = {
  ok: '#2d8a4e',
  warn: '#c27803',
  danger: '#c53030',
  info: '#2b6cb0',
  default: '#4a4a4a',
  mute: '#616161'
};

export function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [toners, setToners] = useState([]);
  const [drillData, setDrillData] = useState(null);
  const [drillTitle, setDrillTitle] = useState('');
  const [loading, setLoading] = useState(true);

  // Toners Consumo State
  const [tonersConsumo, setTonersConsumo] = useState(null);
  const [consumoYear, setConsumoYear] = useState(new Date().getFullYear().toString());
  const [consumoDelegacion, setConsumoDelegacion] = useState('Todas');

  useEffect(() => {
    async function loadData() {
      try {
        const [statsRes, histRes, tonersRes] = await Promise.all([
          api.getEstadisticas().catch(() => ({ success: false })),
          api.getHistorial().catch(() => ({ success: false })),
          api.getToners().catch(() => ({ success: false }))
        ]);

        if (statsRes.success) setStats(statsRes.data);
        if (histRes.success && histRes.data.records) setRecent(histRes.data.records.slice(0, 8));
        
        if (tonersRes.success) {
          const empty = (tonersRes.data || []).filter(t => (parseInt(t.stock_available) || 0) === 0);
          setToners(empty);
        }
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    async function loadConsumo() {
      try {
        setTonersConsumo(null); // set loading state
        const res = await api.getTonersConsumo(consumoYear, consumoDelegacion);
        if (res.success) {
          setTonersConsumo(res.data);
        }
      } catch (err) {
        console.error('Error loading toners consumo:', err);
      }
    }
    loadConsumo();
  }, [consumoYear, consumoDelegacion]);

  const openDrill = async (estadoFilter, priorityFilter, monthFilter, label) => {
    setDrillTitle(`Detalle por PC — ${label}`);
    setDrillData(null); // set to loading state
    
    // Scroll to drill panel area (handled by render)
    try {
      const filters = {};
      if (estadoFilter) filters.estado = estadoFilter;
      if (priorityFilter) filters.prioridad = priorityFilter;
      if (monthFilter) filters.esteMes = true;
      
      const res = await api.getResumenPorPC(filters);
      if (res.success) {
        setDrillData(res.data);
      } else {
        setDrillData([]);
      }
    } catch (error) {
      console.error(error);
      setDrillData([]);
    }
  };

  const closeDrill = () => {
    setDrillData(null);
    setDrillTitle('');
  };

  const goToHistorial = (pcId) => {
    navigate('/historial', { state: { pcId } });
  };

  if (loading || !stats) {
    return (
      <div className={styles.statsGrid}>
        {Array(6).fill(0).map((_, i) => (
          <div key={i} className={styles.skeletonStat}></div>
        ))}
      </div>
    );
  }

  const chartTipoData = Object.entries(stats.porTipo || {})
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const chartEstadoData = Object.entries(stats.porEstado || {})
    .map(([name, value]) => ({ name, value }));

  const getEstadoColor = (estado) => {
    switch (estado) {
      case 'Completado': return COLORS.ok;
      case 'Pendiente': return COLORS.mute; // changed to mute based on new color scheme
      case 'En Progreso': return COLORS.info; // changed to info
      case 'Anulado': return COLORS.danger;
      default: return COLORS.default;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const d = new Date(dateString);
    return d.toLocaleDateString();
  };

  return (
    <div className="view active" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className={styles.statsGrid}>
        <div className={styles.statCard} onClick={() => openDrill(null, null, null, 'Total')}>
          <div className={styles.statVal}>{stats.total || 0}</div>
          <div className={styles.statLbl}>Total</div>
        </div>
        <div className={styles.statCard} onClick={() => openDrill(null, null, true, 'Este Mes')}>
          <div className={styles.statVal}>{stats.esteMes || 0}</div>
          <div className={styles.statLbl}>Este Mes</div>
        </div>
        <div className={`${styles.statCard} ${styles.cMute}`} onClick={() => openDrill('Pendiente', null, null, 'Pendientes')}>
          <div className={styles.statVal}>{stats.pendientes || 0}</div>
          <div className={styles.statLbl}>Pendientes</div>
        </div>
        <div className={`${styles.statCard} ${styles.cInfo}`} onClick={() => openDrill('En Progreso', null, null, 'En Progreso')}>
          <div className={styles.statVal}>{stats.enProgreso || 0}</div>
          <div className={styles.statLbl}>En Progreso</div>
        </div>
        <div className={`${styles.statCard} ${styles.cOk}`} onClick={() => openDrill('Completado', null, null, 'Completados')}>
          <div className={styles.statVal}>{stats.completados || 0}</div>
          <div className={styles.statLbl}>Completados</div>
        </div>
        <div className={`${styles.statCard} ${styles.cDanger}`} onClick={() => openDrill(null, 'Alta', null, 'Alta Prioridad')}>
          <div className={styles.statVal}>{stats.altaPrioridad || 0}</div>
          <div className={styles.statLbl}>Alta Prior.</div>
        </div>
      </div>

      {drillTitle && (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div className="card-title" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <LayoutDashboard size={18} /> {drillTitle}
            </div>
            <button className="btn-icon" onClick={closeDrill} title="Cerrar"><X size={16} /></button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>PC / Equipo</th>
                  <th>Área</th>
                  <th>Total</th>
                  <th>Pendientes</th>
                  <th>En Progreso</th>
                  <th>Completados</th>
                  <th>Alta Prio.</th>
                </tr>
              </thead>
              <tbody>
                {!drillData ? (
                  <tr><td colspan="7" className="loading-cell"><div className="spinner"></div> Cargando...</td></tr>
                ) : drillData.length === 0 ? (
                  <tr><td colspan="7" className="empty-cell">Sin registros para este filtro</td></tr>
                ) : (
                  drillData.map(d => (
                    <tr key={d.pcId} style={{ cursor: 'pointer' }} onClick={() => goToHistorial(d.pcId)}>
                      <td><strong>{d.pcNombre}</strong><br/><small className="text-muted">{d.pcId}</small></td>
                      <td>{d.area}</td>
                      <td><strong>{d.total}</strong></td>
                      <td>{d.pendientes > 0 ? <span className="badge badge-mute">{d.pendientes}</span> : <span className="text-muted">0</span>}</td>
                      <td>{d.enProgreso > 0 ? <span className="badge badge-info">{d.enProgreso}</span> : <span className="text-muted">0</span>}</td>
                      <td>{d.completados > 0 ? <span className="badge badge-ok">{d.completados}</span> : <span className="text-muted">0</span>}</td>
                      <td>{d.altaPrioridad > 0 ? <span className="badge badge-danger">{d.altaPrioridad}</span> : <span className="text-muted">0</span>}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="two-col">
        <Card title={<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LayoutDashboard size={18} /> Por Tipo de Cambio</div>}>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={chartTipoData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12, fill: 'var(--t2)'}} />
                <Tooltip contentStyle={{backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--t1)'}} />
                <Bar dataKey="value" fill="var(--t1)" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        
        <Card title={<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Activity size={18} /> Por Estado</div>}>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={chartEstadoData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <XAxis dataKey="name" tick={{fontSize: 12, fill: 'var(--t2)'}} />
                <YAxis />
                <Tooltip contentStyle={{backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--t1)'}} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={40}>
                  {chartEstadoData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getEstadoColor(entry.name)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card title={<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Activity size={18} /> Actividad Reciente</div>}>
        <div className="table-wrap">
          <table className="data-table mini-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>PC</th>
                <th>Tipo</th>
                <th>Descripción</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr><td colSpan="5" className="empty-cell">Sin registros recientes</td></tr>
              ) : (
                recent.map(r => (
                  <tr key={r.id}>
                    <td className="nowrap">{formatDate(r.fechaEvento)}</td>
                    <td><strong>{r.pcNombre || r.pcId || '—'}</strong></td>
                    <td>{r.tipoCambio || '—'}</td>
                    <td className="desc-cell" title={r.descripcion}>{r.descripcion}</td>
                    <td>
                      <span className={`badge badge-${r.estado === 'Completado' ? 'ok' : r.estado === 'Pendiente' ? 'mute' : r.estado === 'En Progreso' ? 'info' : 'danger'}`}>
                        {r.estado}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Droplet size={18} /> Tóners a Reponer (Stock 0)</div>}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tóner / Cartucho</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {toners.length === 0 ? (
                <tr><td colSpan="2" style={{ textAlign: 'center', color: 'var(--ok)', padding: '16px' }}>Todo el stock está bien</td></tr>
              ) : (
                toners.map((t, idx) => (
                  <tr key={idx}>
                    <td><strong>{t.name || 'Sin referencia'}</strong></td>
                    <td><span className="badge badge-danger">Agotado (0)</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Droplet size={18} /> Consumo Histórico de Tóners
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <select className="input-control" style={{ padding: '4px 8px', fontSize: '12px', width: 'auto', backgroundColor: 'var(--bg2)', color: 'var(--t1)', border: '1px solid var(--border)', borderRadius: '4px' }} value={consumoYear} onChange={e => setConsumoYear(e.target.value)}>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>
            <select className="input-control" style={{ padding: '4px 8px', fontSize: '12px', width: 'auto', backgroundColor: 'var(--bg2)', color: 'var(--t1)', border: '1px solid var(--border)', borderRadius: '4px' }} value={consumoDelegacion} onChange={e => setConsumoDelegacion(e.target.value)}>
              <option value="Todas">Todas</option>
              <option value="Santa Fe">Santa Fe</option>
              <option value="Rosario">Rosario</option>
            </select>
          </div>
        </div>
      }>
        {tonersConsumo ? (
          <div>
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
              <div className={styles.statCard} style={{ flex: 1, cursor: 'default' }}>
                <div className={styles.statVal}>{tonersConsumo.total}</div>
                <div className={styles.statLbl}>Total Año {tonersConsumo.year}</div>
              </div>
              <div className={styles.statCard} style={{ flex: 1, cursor: 'default' }}>
                <div className={styles.statVal}>{tonersConsumo.average}</div>
                <div className={styles.statLbl}>Promedio Mensual</div>
              </div>
            </div>
            {tonersConsumo.models && tonersConsumo.models.length > 0 ? (
              <div style={{ width: '100%', height: 350 }}>
                <ResponsiveContainer>
                  <BarChart data={tonersConsumo.models.slice(0, 15)} layout="vertical" margin={{ top: 5, right: 30, left: 60, bottom: 5 }}>
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} tick={{fontSize: 12, fill: 'var(--t2)'}} />
                    <Tooltip contentStyle={{backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--t1)'}} />
                    <Bar dataKey="count" fill="var(--info)" radius={[0, 4, 4, 0]} barSize={15} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--mute)' }}>Sin consumos registrados en este período.</div>
            )}
          </div>
        ) : (
          <div style={{ padding: '40px', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }}></div></div>
        )}
      </Card>
    </div>
  );
}
