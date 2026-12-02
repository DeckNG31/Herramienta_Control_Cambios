import { useState, useEffect } from 'react';
import { Newspaper, RefreshCcw } from 'lucide-react';
import { Card } from '../../components/ui/Card';

const FEEDS = [
  'https://hipertextual.com/feed',
  'https://www.adslzone.net/feed/',
  'https://www.muycomputer.com/feed/',
  'https://www.microsiervos.com/index.xml'
];

const KEYWORDS = [
  'ia', 'inteligencia artificial', 'chatgpt', 'openai', 'gemini',
  'red', 'redes', 'wifi', 'router', 'fibra', '5g', 'telecomunicaciones',
  'software', 'windows', 'linux', 'app', 'aplicación',
  'ciberseguridad', 'hacker', 'malware', 'actualización'
];

export function Noticias() {
  const [noticias, setNoticias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadNoticias = async () => {
    setLoading(true);
    setError(null);
    try {
      const cb = new Date().getTime();
      
      const fetchPromises = FEEDS.map(feedUrl =>
        fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}&_=${cb}`)
          .then(res => res.json())
          .catch(() => ({ status: 'error', items: [] }))
      );

      const results = await Promise.all(fetchPromises);
      
      let allItems = [];
      results.forEach(data => {
        if (data.status === 'ok' && data.items) {
          allItems = allItems.concat(data.items);
        }
      });

      if (allItems.length > 0) {
        // Deduplicar por link
        const uniqueItems = Array.from(
          new Map(allItems.map(item => [item.link, item])).values()
        );

        // Filtrar por keywords de IA, Redes y Software
        let filteredItems = uniqueItems.filter(item => {
          const textToSearch = (
            item.title + ' ' + (item.categories ? item.categories.join(' ') : '')
          ).toLowerCase();
          return KEYWORDS.some(kw => textToSearch.includes(kw.toLowerCase()));
        });

        // Si hay muy pocos, rellenar con el resto
        if (filteredItems.length < 12) {
          const others = uniqueItems.filter(x => !filteredItems.includes(x));
          filteredItems = filteredItems.concat(others);
        }

        // Shuffle aleatorio
        for (let i = filteredItems.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [filteredItems[i], filteredItems[j]] = [filteredItems[j], filteredItems[i]];
        }

        setNoticias(filteredItems.slice(0, 12));
      } else {
        setError('Error al cargar noticias o no hay noticias recientes.');
      }
    } catch (err) {
      console.error(err);
      setError('Error al cargar noticias o no hay noticias recientes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNoticias();
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  return (
    <div className="view active" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="view-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Newspaper size={22} color="var(--primary)" /> Portal de Noticias IT
        </h2>
        <button 
          className="btn btn-secondary" 
          onClick={loadNoticias} 
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCcw size={16} className={loading ? 'spinning' : ''} />
          {loading ? 'Cargando...' : 'Actualizar'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '15px', marginTop: '10px' }}>
        {loading && <div className="loading-cell" style={{ gridColumn: '1/-1' }}><div className="spinner"></div> Cargando últimas noticias de IA, Redes y Software...</div>}
        
        {!loading && error && <div className="empty-cell" style={{ gridColumn: '1/-1' }}>{error}</div>}
        
        {!loading && !error && noticias.map((item, idx) => {
          let thumb = item.thumbnail || '';
          if (!thumb && item.enclosure && item.enclosure.link) {
            thumb = item.enclosure.link;
          }

          return (
            <Card key={idx} style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {thumb && (
                <img 
                  src={thumb} 
                  alt="" 
                  style={{ width: '100%', height: '150px', objectFit: 'cover', borderBottom: '1px solid var(--border)' }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              )}
              <div style={{ padding: '15px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <h3 style={{ fontSize: '14px', margin: '0 0 8px 0', lineHeight: 1.4, color: 'var(--t1)' }}>
                  <a href={item.link} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                    {item.title}
                  </a>
                </h3>
                <div style={{ fontSize: '11px', color: 'var(--t3)', marginBottom: '10px' }}>
                  {formatDate(item.pubDate)} • {item.author || 'Redacción'}
                </div>
                <div style={{ flex: 1 }}></div>
                <a 
                  href={item.link} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="btn btn-sm btn-secondary" 
                  style={{ textAlign: 'center', display: 'block', marginTop: '10px' }}
                >
                  Leer noticia completa
                </a>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
