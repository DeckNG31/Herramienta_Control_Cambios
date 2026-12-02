import { useState, useEffect, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';
import { Printer, RefreshCcw, Search, Droplet, ChevronDown, ChevronRight } from 'lucide-react';
import styles from './GlpiView.module.css';

export function GlpiView() {
  const [printers, setPrinters] = useState([]);
  const [toners, setToners] = useState([]);
  const [loadingPrinters, setLoadingPrinters] = useState(true);
  const [loadingToners, setLoadingToners] = useState(true);
  const [search, setSearch] = useState('');
  const [ubicacion, setUbicacion] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoadingPrinters(true);
    setLoadingToners(true);
    
    // Load Printers
    api.getPrinters()
      .then(res => {
        if (res.success) setPrinters(res.data);
      })
      .catch(err => console.error('Error loading printers:', err))
      .finally(() => setLoadingPrinters(false));

    // Load Toners
    api.getToners()
      .then(res => {
        if (res.success) setToners(res.data);
      })
      .catch(err => console.error('Error loading toners:', err))
      .finally(() => setLoadingToners(false));
  };

  const filteredPrinters = useMemo(() => {
    let result = printers;
    if (ubicacion) {
      result = result.filter(p => (p.delegacion || '').toLowerCase().includes(ubicacion.toLowerCase()) || (p.area || '').toLowerCase().includes(ubicacion.toLowerCase()));
    }
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(p => 
        [p.name, p.full_model, p.delegacion, p.area, p.serial].some(v => (v || '').toLowerCase().includes(s))
      );
    }
    return result;
  }, [printers, search, ubicacion]);

  const filteredToners = useMemo(() => {
    let result = toners;
    if (ubicacion) {
      result = result.filter(t => (t.delegacion || '').toLowerCase().includes(ubicacion.toLowerCase()) || (t.area || '').toLowerCase().includes(ubicacion.toLowerCase()));
    }
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(t => 
        [t.name, t.delegacion, t.area].some(v => (v || '').toLowerCase().includes(s))
      );
    }
    return result;
  }, [toners, search, ubicacion]);

  const renderStockBadge = (stock) => {
    const val = parseInt(stock) || 0;
    if (val === 0) return <span className="badge badge-danger">{val} disponibles</span>;
    if (val <= 2) return <span className="badge badge-warn">{val} disponibles</span>;
    return <span className="badge badge-ok">{val} disponibles</span>;
  };

  const [isPrintersOpen, setIsPrintersOpen] = useState(true);
  const [isTonersOpen, setIsTonersOpen] = useState(true);

  return (
    <div className="view active" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="view-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Printer size={22} color="var(--primary)" /> Impresoras y Tóners (GLPI)
        </h2>
        <button className="btn btn-secondary" onClick={loadData} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <RefreshCcw size={16} /> Actualizar Datos
        </button>
      </div>

      <Card style={{ padding: '16px 20px', marginBottom: '18px' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              className="form-control" 
              placeholder="Buscar impresora o tóner..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '32px', width: '100%' }}
            />
          </div>
          <select 
            className="form-control" 
            style={{ width: '200px' }}
            value={ubicacion}
            onChange={(e) => setUbicacion(e.target.value)}
          >
            <option value="">Todas las ubicaciones</option>
            <option value="Rosario">Rosario</option>
            <option value="Santa Fe">Santa Fe</option>
            <option value="Buenos Aires">Buenos Aires</option>
          </select>
        </div>
      </Card>

      <div className={styles.grid}>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div 
            style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: isPrintersOpen ? '1px solid var(--border)' : 'none', background: 'var(--bg-main)' }}
            onClick={() => setIsPrintersOpen(!isPrintersOpen)}
          >
            <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--t1)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Printer size={18} /> Impresoras
            </h3>
            {isPrintersOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </div>
          {isPrintersOpen && (
            <div className="table-wrap" style={{ margin: '16px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Modelo</th>
                    <th>Serial</th>
                    <th>Ubicación</th>
                    <th>Tóners Compatibles</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingPrinters ? (
                    <tr><td colSpan="6" className="loading-cell"><div className="spinner"></div> Cargando impresoras...</td></tr>
                  ) : filteredPrinters.length === 0 ? (
                    <tr><td colSpan="6" className="empty-cell">No hay impresoras en GLPI</td></tr>
                  ) : (
                    filteredPrinters.map((p, idx) => (
                      <tr key={idx}>
                        <td>{p.id}</td>
                        <td><strong>{p.name || 'Sin nombre'}</strong></td>
                        <td>{p.full_model || '—'}</td>
                        <td><small className="text-muted">{p.serial || '—'}</small></td>
                        <td>
                          <strong>{p.delegacion || '—'}</strong><br/>
                          <small>{p.area || '—'}</small>
                        </td>
                        <td>
                          {p.compatible_toners && p.compatible_toners.length > 0 ? (
                            p.compatible_toners.map((t, i) => (
                              <span key={i} className="badge badge-info" style={{marginRight: '4px'}}>{t}</span>
                            ))
                          ) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div 
            style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: isTonersOpen ? '1px solid var(--border)' : 'none', background: 'var(--bg-main)' }}
            onClick={() => setIsTonersOpen(!isTonersOpen)}
          >
            <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--t1)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Droplet size={18} /> Cartuchos / Tóners
            </h3>
            {isTonersOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </div>
          {isTonersOpen && (
            <div className="table-wrap" style={{ margin: '16px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Ref Cartucho</th>
                    <th>Stock (Nuevos)</th>
                    <th>Ubicación</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingToners ? (
                    <tr><td colSpan="4" className="loading-cell"><div className="spinner"></div> Cargando tóners...</td></tr>
                  ) : filteredToners.length === 0 ? (
                    <tr><td colSpan="4" className="empty-cell">No hay tóners en GLPI</td></tr>
                  ) : (
                    filteredToners.map((t, idx) => (
                      <tr key={idx}>
                        <td>{t.id}</td>
                        <td><strong>{t.name || 'Sin referencia'}</strong></td>
                        <td>{renderStockBadge(t.stock_available)}</td>
                        <td>
                          <strong>{t.delegacion || '—'}</strong><br/>
                          <small>{t.area || '—'}</small>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
