/* webapp_scripts.js */
    // ══════════════════════════════════════════════════════════════
    // MOCK GOOGLE.SCRIPT.RUN (ADAPTADOR FETCH)
    // ══════════════════════════════════════════════════════════════
    const google = {
      script: {
        get run() {
          let _success = null;
          let _failure = null;
          
          const endpoints = {
            ctrl_getUserInfo: { url: '/api/user', method: 'GET' },
            ctrl_getPCsDropdown: { url: '/api/pcs/dropdown', method: 'GET' },
            ctrl_getEstadisticas: { url: '/api/estadisticas', method: 'GET' },
            ctrl_listarHistorial: { url: '/api/historial', method: 'GET' },
            ctrl_getResumenPorPC: { url: '/api/historial/resumen', method: 'POST' },
            ctrl_listarPCsCompleto: { url: '/api/pcs', method: 'GET' },
            ctrl_registrarPC: { url: '/api/pcs', method: 'POST' },
            ctrl_registrarCambio: { url: '/api/historial', method: 'POST' },
            ctrl_getRegistro: { url: (id) => '/api/historial/' + id, method: 'GET' },
            ctrl_editarRegistro: { url: (id) => '/api/historial/' + id, method: 'PUT' },
            ctrl_eliminarRegistro: { url: (id) => '/api/historial/' + id, method: 'DELETE' },
            ctrl_exportarReporte: { url: '/api/reporte', method: 'POST' },
            ctrl_editarPC: { url: (id) => '/api/pcs/' + id, method: 'PUT' },
            ctrl_getPrinters: { url: '/api/glpi/printers', method: 'GET' },
            ctrl_getToners: { url: '/api/glpi/toners', method: 'GET' },
            ctrl_syncComputers: { url: '/api/glpi/sync-computers', method: 'POST' },
            ctrl_getWikiAll: { url: '/api/wiki', method: 'GET' },
            ctrl_getWiki: { url: (id) => '/api/wiki/' + id, method: 'GET' },
            ctrl_crearWiki: { url: '/api/wiki', method: 'POST' },
            ctrl_editarWiki: { url: (id) => '/api/wiki/' + id, method: 'PUT' },
            ctrl_eliminarWiki: { url: (id) => '/api/wiki/' + id, method: 'DELETE' }
          };

          const runner = new Proxy({}, {
            get: function(target, prop) {
              if (prop === 'withSuccessHandler') return function(cb) { _success = cb; return runner; };
              if (prop === 'withFailureHandler') return function(cb) { _failure = cb; return runner; };
              
              return function(...args) {
                const ep = endpoints[prop];
                if (!ep) {
                  console.error('API no implementada:', prop);
                  if (_failure) _failure(new Error('Endpoint no encontrado'));
                  return;
                }
                
                let url = typeof ep.url === 'function' ? ep.url(...args) : ep.url;
                let options = { method: ep.method, headers: { 'Content-Type': 'application/json' } };
                
                if (ep.method !== 'GET' && ep.method !== 'DELETE') {
                  let bodyData = args[0];
                  if (prop === 'ctrl_editarRegistro' || prop === 'ctrl_editarPC' || prop === 'ctrl_editarWiki') bodyData = args[1];
                  options.body = JSON.stringify(bodyData || {});
                } else if (prop === 'ctrl_listarHistorial') {
                  // url params? (filters, page, pageSize)
                  // For now ignore params or encode them if needed
                }

                fetch(url, options)
                  .then(res => res.json())
                  .then(data => { if (_success) _success(data); })
                  .catch(err => { if (_failure) _failure(err); });
              };
            }
          });
          
          return runner;
        }
      }
    };

    // ══════════════════════════════════════════════════════════════
    // STATE
    // ══════════════════════════════════════════════════════════════
    const S = {
      view: 'dashboard', hPage: 1, hTotP: 1, hTot: 0,
      editId: null, pcList: [], debT: null, eqDebT: null,
      dashCache: null,   // caché local del dashboard para evitar recarga
      hCache: null,      // caché local del historial para búsqueda instantánea
      eqCache: null,     // caché local de equipos para filtrado instantáneo
      drillFilter: null,  // filtro activo del drill-down ('Total', 'Pendiente', etc.)
    };
    const SUBS = {
      Hardware: ['RAM', 'Disco', 'CPU', 'GPU', 'Fuente', 'Teclado', 'Monitor', 'Red', 'Otro'],
      Software: ['Windows', 'Antivirus', 'Office', 'Drivers', 'Aplicación', 'Otro'],
      Mantenimiento: ['Limpieza', 'Diagnóstico', 'Backup', 'Configuración', 'Otro'],
      Incidencia: ['Error', 'Falla', 'Lentitud', 'Pérdida de datos', 'Otro'],
      Otro: ['General'],
    };
    const TITLES = {
      dashboard: '📊 Dashboard', historial: '📋 Historial de Cambios',
      equipos: '🖥️ Equipos', glpi: '🖨️ GLPI Impresoras', nuevo: '➕ Nuevo Registro',
      wiki: '📚 Wiki / Base de Conocimiento', noticias: '📰 Noticias Tecnológicas'
    };

    // ══════════════════════════════════════════════════════════════
    // INIT
    // ══════════════════════════════════════════════════════════════
    window.addEventListener('load', () => {
      document.getElementById('n-fecha').value = todayISO();
      document.getElementById('pc-f').value = todayISO();

      // User info
      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) return;
          document.getElementById('uName').textContent = r.data.name;
          document.getElementById('uEmail').textContent = r.data.email;
          document.getElementById('userAv').textContent = r.data.avatar;
        })
        .ctrl_getUserInfo();

      loadPCOpts();
      navigate('dashboard');

      // Registrar atajos de teclado
      setupKeyboardShortcuts();
    });

    // ══════════════════════════════════════════════════════════════
    // KEYBOARD SHORTCUTS
    // ══════════════════════════════════════════════════════════════
    function setupKeyboardShortcuts() {
      document.addEventListener('keydown', e => {
        const tag = document.activeElement.tagName;
        const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

        // Ctrl+N → Nuevo registro
        if (e.ctrlKey && e.key === 'n') {
          e.preventDefault();
          navigate('nuevo');
        }
        // / → Enfocar búsqueda (en historial o equipos, si no está en un input)
        if (e.key === '/' && !isInput) {
          if (S.view === 'historial') { e.preventDefault(); document.getElementById('h-text').focus(); }
          if (S.view === 'equipos')   { e.preventDefault(); document.getElementById('eq-search').focus(); }
        }
        // Escape → Cerrar drawers, drill-down o limpiar filtros
        if (e.key === 'Escape') {
          if (S.editId) { cerrarEdit(); return; }
          if (document.getElementById('pcDr').classList.contains('open')) { cerrarPC(); return; }
          if (S.drillFilter) { closeDrill(); return; }
          if (isInput) { document.activeElement.blur(); if (S.view === 'historial') clearH(); }
        }
      });
    }

    // ══════════════════════════════════════════════════════════════
    // NAVIGATION
    // ══════════════════════════════════════════════════════════════
    function navigate(view) {
      S.view = view;
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      const activeView = document.getElementById(`view-${view}`);
      if (activeView) activeView.classList.add('active');
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      const ni = document.querySelector(`.nav-item[data-view="${view}"]`);
      if (ni) ni.classList.add('active');
      document.getElementById('pageTitle').textContent = TITLES[view] || view;
      if (window.innerWidth < 768) document.getElementById('sidebar').classList.remove('open');
      switch (view) {
        case 'dashboard': loadDash(); break;
        case 'historial': loadH(); break;
        case 'equipos': loadEq(); break;
        case 'glpi': loadGlpi(); break;
        case 'nuevo': resetN(); break;
        case 'wiki': loadWiki(); break;
        case 'noticias': loadNoticias(); break;
      }
    }
    function toggleSb() { document.getElementById('sidebar').classList.toggle('open'); }

    // ══════════════════════════════════════════════════════════════
    // PC OPTIONS (shared)
    // ══════════════════════════════════════════════════════════════
    function loadPCOpts() {
      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) return;
          const pcs = Array.isArray(r.data) ? r.data : [];
          S.pcList = pcs;
          _fillPCSels(pcs);
        })
        .ctrl_getPCsDropdown();
    }

    function _fillPCSels(pcs) {
      // 1. h-pc (Filtro Historial) - Select normal
      const hSel = document.getElementById('h-pc');
      const hVal = hSel ? hSel.value : '';
      if (hSel) {
        while (hSel.options.length > 1) hSel.remove(1);
        pcs.forEach(pc => {
          const o = document.createElement('option');
          o.value = pc.pcId; o.textContent = pc.label;
          hSel.appendChild(o);
        });
        hSel.value = hVal;
      }

      // 2. n-pc (Nuevo Registro) - Datalist
      const dl = document.getElementById('pc-options');
      if (dl) {
        dl.innerHTML = '';
        pcs.forEach(pc => {
          const o = document.createElement('option');
          o.value = pc.label;
          o.dataset.id = pc.pcId;
          o.dataset.usuario = pc.usuario || '';
          o.dataset.area = pc.area || '';
          dl.appendChild(o);
        });
      }
    }

    // ══════════════════════════════════════════════════════════════
    // DASHBOARD (con caché local)
    // ══════════════════════════════════════════════════════════════
    function loadDash() {
      // Mostrar caché inmediatamente mientras recargamos del servidor
      if (S.dashCache) {
        _renderDashStats(S.dashCache.stats);
        if (S.dashCache.recent) {
          document.getElementById('dashRecent').innerHTML = miniTable(S.dashCache.recent);
        }
      } else {
        // Mostrar skeletons en la primera carga
        document.getElementById('dashStats').innerHTML =
          Array(6).fill('<div class="skeleton skeleton-stat"></div>').join('');
      }

      // Cargar estadísticas del servidor
      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) return;
          const s = r.data;
          S.dashCache = S.dashCache || {};
          S.dashCache.stats = s;
          _renderDashStats(s);
          renderBars('chartTipo', s.porTipo || {});
          renderBars('chartEstado', s.porEstado || {});
        })
        .ctrl_getEstadisticas();

      // Cargar actividad reciente
      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) return;
          S.dashCache = S.dashCache || {};
          S.dashCache.recent = r.data.records || [];
          document.getElementById('dashRecent').innerHTML = miniTable(r.data.records || []);
        })
        .withFailureHandler(err => { document.getElementById('dashRecent').innerHTML = '<p class="empty-msg">❌ Error al cargar actividad reciente</p>'; console.error('[dashRecent]', err); })
        .ctrl_listarHistorial({}, 1, 10);

      // Cargar Tóners a reponer (stock 0)
      const dashTb = document.getElementById('dashTonersBody');
      if (dashTb) {
        google.script.run
          .withSuccessHandler(r => {
            if (!r.success) return;
            const toners = r.data || [];
            const emptyToners = toners.filter(t => (parseInt(t.stock_available) || 0) === 0);
            if (emptyToners.length === 0) {
              dashTb.innerHTML = '<tr><td colspan="2" class="text-muted text-center">✅ Todo el stock está bien</td></tr>';
            } else {
              dashTb.innerHTML = emptyToners.map(t => `<tr>
                <td><strong>${esc(t.name || 'Sin referencia')}</strong></td>
                <td><span class="badge badge-danger">Agotado (0)</span></td>
              </tr>`).join('');
            }
          })
          .withFailureHandler(err => {
            console.error('[dashToners]', err);
            dashTb.innerHTML = '<tr><td colspan="2" class="text-muted text-center">Error conectando con GLPI</td></tr>';
          })
          .ctrl_getToners();
      }
    }

    function _renderDashStats(s) {
      document.getElementById('dashStats').innerHTML = `
        <div class="stat-card" onclick="openDrill(null, 'Total')" style="cursor:pointer" title="Ver detalle por PC">
          <div class="stat-val">${s.total || 0}</div><div class="stat-lbl">Total</div></div>
        <div class="stat-card" onclick="openDrill(null, 'Este Mes')" style="cursor:pointer" title="Ver detalle">
          <div class="stat-val">${s.esteMes || 0}</div><div class="stat-lbl">Este Mes</div></div>
        <div class="stat-card c-warn" onclick="openDrill('Pendiente', 'Pendientes')" style="cursor:pointer" title="Ver PCs con pendientes">
          <div class="stat-val">${s.pendientes || 0}</div><div class="stat-lbl">Pendientes</div></div>
        <div class="stat-card c-info" onclick="openDrill('En Progreso', 'En Progreso')" style="cursor:pointer" title="Ver PCs en progreso">
          <div class="stat-val">${s.enProgreso || 0}</div><div class="stat-lbl">En Progreso</div></div>
        <div class="stat-card c-ok" onclick="openDrill('Completado', 'Completados')" style="cursor:pointer" title="Ver PCs completados">
          <div class="stat-val">${s.completados || 0}</div><div class="stat-lbl">Completados</div></div>
        <div class="stat-card c-danger" onclick="openDrill('Alta', 'Alta Prioridad')" style="cursor:pointer" title="Ver PCs con alta prioridad">
          <div class="stat-val">${s.altaPrioridad || 0}</div><div class="stat-lbl">Alta Prior.</div></div>
      `;
    }

    // ══════════════════════════════════════════════════════════════
    // DASHBOARD DRILL-DOWN
    // ══════════════════════════════════════════════════════════════
    function openDrill(filtroValor, label) {
      S.drillFilter = label;
      const panel = document.getElementById('drillPanel');
      const title = document.getElementById('drillTitle');
      const body  = document.getElementById('drillBody');

      // Construir el objeto de filtro en base a la etiqueta seleccionada
      let filtro = {};
      if (label === 'Este Mes') filtro.esteMes = true;
      else if (label === 'Pendientes') filtro.estado = 'Pendiente';
      else if (label === 'En Progreso') filtro.estado = 'En Progreso';
      else if (label === 'Completados') filtro.estado = 'Completado';
      else if (label === 'Alta Prioridad') filtro.prioridad = 'Alta';

      title.textContent = `📊 Detalle por PC — ${label}`;
      body.innerHTML = '<tr><td colspan="7" class="loading-cell"><div class="spinner"></div> Cargando...</td></tr>';
      panel.style.display = 'block';
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) { showToast(r.message, 'error'); return; }
          renderDrill(r.data);
        })
        .withFailureHandler(err => {
          body.innerHTML = '<tr><td colspan="7" class="empty-cell">❌ Error al cargar detalle</td></tr>';
          console.error('[drill]', err);
        })
        .ctrl_getResumenPorPC(filtro);
    }

    function closeDrill() {
      S.drillFilter = null;
      document.getElementById('drillPanel').style.display = 'none';
    }

    function renderDrill(data) {
      const body = document.getElementById('drillBody');
      if (!data || !data.length) {
        body.innerHTML = '<tr><td colspan="7" class="empty-cell">📭 Sin registros para este filtro</td></tr>';
        return;
      }
      body.innerHTML = data.map(d => `
        <tr style="cursor:pointer" onclick="drillToPC('${d.pcId}')" title="Ver historial de ${esc(d.pcNombre)}">
          <td><strong>${esc(d.pcNombre)}</strong><br><small class="text-muted">${esc(d.pcId)}</small></td>
          <td>${esc(d.area)}</td>
          <td><strong>${d.total}</strong></td>
          <td>${d.pendientes ? '<span class="badge badge-warn">' + d.pendientes + '</span>' : '<span class="text-muted">0</span>'}</td>
          <td>${d.enProgreso ? '<span class="badge badge-info">' + d.enProgreso + '</span>' : '<span class="text-muted">0</span>'}</td>
          <td>${d.completados ? '<span class="badge badge-ok">' + d.completados + '</span>' : '<span class="text-muted">0</span>'}</td>
          <td>${d.altaPrioridad ? '<span class="badge badge-danger">' + d.altaPrioridad + '</span>' : '<span class="text-muted">0</span>'}</td>
        </tr>
      `).join('');
    }

    /** Click en una fila del drill-down → ir al historial filtrado por ese PC */
    function drillToPC(pcId) {
      document.getElementById('h-pc').value = pcId;
      S.hPage = 1;
      navigate('historial');
    }

    function renderBars(id, data) {
      const el = document.getElementById(id);
      const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
      const max = entries.length ? entries[0][1] : 1;
      el.innerHTML = entries.length ? entries.map(([k, v]) => `
    <div class="bar-item">
      <span class="bar-label" title="${esc(k)}">${esc(k)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round(v / max * 100)}%"></div></div>
      <span class="bar-val">${v}</span>
    </div>`).join('') : '<p class="empty-msg">Sin datos aún</p>';
    }

    function miniTable(records) {
      if (!records || !records.length) return '<p class="empty-msg">Sin registros recientes</p>';
      return `<table class="data-table mini-table">
    <thead><tr><th>Fecha</th><th>PC</th><th>Tipo</th><th>Descripción</th><th>Estado</th></tr></thead>
    <tbody>${records.map(r => `<tr>
      <td class="nowrap">${fDate(r.fechaEvento)}</td>
      <td><strong>${esc(r.pcNombre || r.pcId || '—')}</strong></td>
      <td>${esc(r.tipoCambio || '—')}</td>
      <td class="desc-cell">${esc(trunc(r.descripcion || '', 70))}</td>
      <td>${bEst(r.estado)}</td>
    </tr>`).join('')}</tbody></table>`;
    }

    // ══════════════════════════════════════════════════════════════
    // HISTORIAL (con búsqueda local)
    // ══════════════════════════════════════════════════════════════
    function loadH() {
      document.getElementById('hBody').innerHTML = `<tr><td colspan="8" class="loading-cell"><div class="spinner"></div> Cargando...</td></tr>`;
      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) { showToast(r.message, 'error'); return; }
          S.hCache = r.data.records || []; // guardar TODOS los registros
          S.hTot = S.hCache.length;
          applyHFilter(); // aplicar filtros localmente
        })
        .withFailureHandler(err => {
          document.getElementById('hBody').innerHTML = `<tr><td colspan="8" class="empty-cell">❌ Error al cargar historial.</td></tr>`;
          showToast('Error al cargar historial', 'error');
          console.error('[loadH]', err);
        })
        .ctrl_listarHistorial();
    }

    function getHFilters() {
      return {
        texto: (document.getElementById('h-text').value || '').trim().toLowerCase(),
        pcId: document.getElementById('h-pc').value || '',
        ubicacion: document.getElementById('h-ubicacion').value || '',
        tipoCambio: document.getElementById('h-tipo').value || '',
        estado: document.getElementById('h-estado').value || '',
        prioridad: document.getElementById('h-prioridad').value || '',
        fechaDesde: document.getElementById('h-desde').value || '',
        fechaHasta: document.getElementById('h-hasta').value || '',
      };
    }

    /** Verifica si hay filtros activos además del texto */
    function hasActiveHFilters() {
      return document.getElementById('h-pc').value
          || document.getElementById('h-ubicacion').value
          || document.getElementById('h-tipo').value
          || document.getElementById('h-estado').value
          || document.getElementById('h-prioridad').value
          || document.getElementById('h-desde').value
          || document.getElementById('h-hasta').value;
    }

    /** Aplica todos los filtros localmente sobre S.hCache */
    function applyHFilter() {
      if (!S.hCache) return;
      const f = getHFilters();
      let list = S.hCache;

      if (f.pcId)       list = list.filter(r => r.pcId === f.pcId);
      if (f.ubicacion)  list = list.filter(r => (r.delegacion || '').toLowerCase() === f.ubicacion.toLowerCase() || (r.area || '').toLowerCase().includes(f.ubicacion.toLowerCase()));
      if (f.tipoCambio)  list = list.filter(r => r.tipoCambio === f.tipoCambio);
      if (f.estado)      list = list.filter(r => r.estado === f.estado);
      if (f.prioridad)   list = list.filter(r => r.prioridad === f.prioridad);
      if (f.fechaDesde)  list = list.filter(r => toID(r.fechaEvento) >= f.fechaDesde);
      if (f.fechaHasta)  list = list.filter(r => toID(r.fechaEvento) <= f.fechaHasta);
      if (f.texto.length >= 2) {
        list = list.filter(r => {
          return [r.descripcion, r.notas, r.pcNombre, r.pcId, r.responsable, r.tipoCambio, r.subtipo, r.usuarioPc, r.area, r.delegacion]
            .some(v => (v || '').toLowerCase().includes(f.texto));
        });
      }

      document.getElementById('hCount').textContent = list.length === S.hTot
        ? `${S.hTot} registro${S.hTot !== 1 ? 's' : ''}`
        : `${list.length} de ${S.hTot} registros`;

      // Paginación local
      const pageSize = 20;
      S.hTotP = Math.max(1, Math.ceil(list.length / pageSize));
      S.hPage = Math.min(S.hPage, S.hTotP);
      const start = (S.hPage - 1) * pageSize;
      renderHTable(list.slice(start, start + pageSize));
      renderHPag(S.hPage, S.hTotP);
    }

    function renderHTable(records) {
      const tb = document.getElementById('hBody');
      if (!records || !records.length) {
        tb.innerHTML = `<tr><td colspan="8" class="empty-cell">📭 Sin registros que coincidan</td></tr>`;
        return;
      }
      tb.innerHTML = records.map(r => `
    <tr class="row-prio-${(r.prioridad || 'baja').toLowerCase()}">
      <td class="nowrap">${fDate(r.fechaEvento)}</td>
      <td><strong>${esc(r.pcNombre || r.pcId || '—')}</strong><br><small class="text-muted">${esc(r.usuarioPC || '')}</small></td>
      <td>${esc(r.tipoCambio || '—')}<br><small class="text-muted">${esc(r.subtipo || '')}</small></td>
      <td class="desc-cell" title="${esc(r.descripcion || '')}">${esc(trunc(r.descripcion || '', 75))}</td>
      <td>${esc(r.responsable || '—')}</td>
      <td>${bEst(r.estado)}</td>
      <td>${bPrio(r.prioridad)}</td>
      <td class="actions-cell">
        <button class="btn-icon" onclick="abrirEdit('${r.id}')" title="Editar">✏️</button>
        <button class="btn-icon danger" onclick="confirmarDel('${r.id}')" title="Eliminar">🗑️</button>
      </td>
    </tr>`).join('');
    }

    function renderHPag(page, total) {
      const pag = document.getElementById('hPag');
      pag.style.display = total > 1 ? 'flex' : 'none';
      document.getElementById('hPagInfo').textContent = `Pág ${page} / ${total}`;
      document.getElementById('hPrev').disabled = page <= 1;
      document.getElementById('hNext').disabled = page >= total;
    }

    function applyH() { S.hPage = 1; applyHFilter(); }
    function clearH() {
      ['h-text', 'h-pc', 'h-ubicacion', 'h-tipo', 'h-estado', 'h-prioridad', 'h-desde', 'h-hasta'].forEach(id => document.getElementById(id).value = '');
      S.hPage = 1; applyHFilter();
    }
    function changeHP(d) { S.hPage = Math.max(1, Math.min(S.hTotP, S.hPage + d)); applyHFilter(); }

    function debH() {
      clearTimeout(S.debT);
      S.debT = setTimeout(() => { S.hPage = 1; applyHFilter(); }, 150);
    }

    function exportarH() {
      showLoader();
      google.script.run
        .withSuccessHandler(r => { hideLoader(); showToast(r.message, r.success ? 'success' : 'error'); })
        .withFailureHandler(() => { hideLoader(); showToast('Error al exportar', 'error'); })
        .ctrl_exportarReporte(getHFilters());
    }

    // ══════════════════════════════════════════════════════════════
    // EQUIPOS (con búsqueda/filtro client-side)
    // ══════════════════════════════════════════════════════════════
    function loadEq() {
      document.getElementById('eqBody').innerHTML = `<tr><td colspan="9" class="loading-cell"><div class="spinner"></div> Cargando...</td></tr>`;
      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) {
            document.getElementById('eqBody').innerHTML = `<tr><td colspan="9" class="empty-cell">❌ ${esc(r.message)}</td></tr>`;
            showToast(r.message, 'error');
            return;
          }
          S.eqCache = r.data; // guardar para filtrado client-side
          applyEqFilter();
        })
        .withFailureHandler(err => {
          document.getElementById('eqBody').innerHTML = `<tr><td colspan="9" class="empty-cell">❌ Error al cargar equipos. Verifica que el sistema esté inicializado.</td></tr>`;
          showToast('Error al cargar equipos', 'error');
          console.error('[loadEq]', err);
        })
        .ctrl_listarPCsCompleto();
    }

    /** Aplica filtros de texto y estado sobre el caché local de equipos */
    function applyEqFilter() {
      if (!S.eqCache) return;
      const text   = (document.getElementById('eq-search').value || '').trim().toLowerCase();
      const estado = document.getElementById('eq-estado').value;
      const ubicacion = document.getElementById('eq-ubicacion').value;

      let filtered = S.eqCache;

      // Filtro por estado (dropdown)
      if (estado) {
        filtered = filtered.filter(p => p.estado === estado);
      }

      // Filtro por ubicación (dropdown)
      if (ubicacion) {
        filtered = filtered.filter(p => (p.delegacion || '').toLowerCase() === ubicacion.toLowerCase() || (p.area || '').toLowerCase().includes(ubicacion.toLowerCase()));
      }

      // Filtro por texto (busca en todos los campos relevantes)
      if (text.length >= 1) {
        filtered = filtered.filter(p => {
          const hay = [
            p.nombreEquipo, p.pcId, p.usuarioAsignado, p.area, p.delegacion,
            p.tipo, p.marca, p.modelo, p.serial, p.ip, p.so, p.notas
          ].some(v => (v || '').toLowerCase().includes(text));
          return hay;
        });
      }

      document.getElementById('eqCount').textContent =
        `${filtered.length} de ${S.eqCache.length} equipos`;
      renderEqTable(filtered);
    }

    /** Debounce para la búsqueda de equipos */
    function debEqSearch() {
      clearTimeout(S.eqDebT);
      S.eqDebT = setTimeout(applyEqFilter, 200);
    }

    function renderEqTable(pcs) {
      const tb = document.getElementById('eqBody');
      if (!pcs || !pcs.length) {
        tb.innerHTML = `<tr><td colspan="9" class="empty-cell">📭 Sin equipos que coincidan con el filtro</td></tr>`;
        return;
      }
      tb.innerHTML = pcs.map(p => `<tr>
    <td class="monospace">${esc(p.pcId || '—')}</td>
    <td><strong>${esc(p.nombreEquipo || '—')}</strong></td>
    <td>${esc(p.tipo || '—')}</td>
    <td>${esc(p.marca || '')} ${esc(p.modelo || '')}</td>
    <td>${esc(p.usuarioAsignado || '—')}</td>
    <td><strong>${esc(p.delegacion || '—')}</strong><br><small>${esc(p.area || '—')}</small></td>
    <td><small>${esc(p.so || '—')}</small></td>
    <td>${bEstPC(p.estado)}</td>
    <td class="actions-cell">
      <button class="btn btn-sm btn-primary" onclick="abrirPanelPC('${p.pcId}')" style="margin-right:4px">✏️ Editar</button>
      <button class="btn btn-sm btn-secondary" onclick="filtrarPorPC('${p.pcId}')">📋 Historial</button>
    </td>
  </tr>`).join('');
    }

    function filtrarPorPC(pcId) {
      document.getElementById('h-pc').value = pcId;
      S.hPage = 1; navigate('historial');
    }
    function abrirPanelPC(pcId = null) {
      S.editPcId = pcId;
      const title = document.querySelector('#pcDr .drawer-title');
      const btn = document.getElementById('pcSave');
      if (pcId) {
        title.textContent = '✏️ Editar PC';
        btn.innerHTML = '💾 Actualizar PC';
        const p = S.eqCache.find(x => x.pcId === pcId);
        if (p) {
          document.getElementById('pc-n').value = p.nombreEquipo || '';
          document.getElementById('pc-t').value = p.tipo || 'Desktop';
          document.getElementById('pc-s').value = p.serial || '';
          document.getElementById('pc-m').value = p.marca || '';
          document.getElementById('pc-mo').value = p.modelo || '';
          document.getElementById('pc-ip').value = p.ip || '';
          document.getElementById('pc-so').value = p.so || '';
          document.getElementById('pc-u').value = p.usuarioAsignado || '';
          document.getElementById('pc-a').value = p.area || '';
          document.getElementById('pc-e').value = p.estado || 'Activo';
          if (p.fechaAlta) document.getElementById('pc-f').value = toID(p.fechaAlta);
          document.getElementById('pc-no').value = p.notas || '';
        }
      } else {
        title.textContent = '🖥️ Registrar Nuevo PC';
        btn.innerHTML = '💾 Registrar PC';
        ['pc-n', 'pc-s', 'pc-m', 'pc-mo', 'pc-ip', 'pc-so', 'pc-u', 'pc-a', 'pc-no'].forEach(id => document.getElementById(id).value = '');
        document.getElementById('pc-t').value = 'Desktop';
        document.getElementById('pc-e').value = 'Activo';
        document.getElementById('pc-f').value = todayISO();
      }
      document.getElementById('pcOv').classList.add('active');
      document.getElementById('pcDr').classList.add('open');
    }
    function cerrarPC() {
      document.getElementById('pcOv').classList.remove('active');
      document.getElementById('pcDr').classList.remove('open');
      S.editPcId = null;
    }
    function guardarPC() {
      const nombre = document.getElementById('pc-n').value.trim();
      if (!nombre) { showToast('El nombre del equipo es obligatorio', 'error'); return; }
      const btn = document.getElementById('pcSave');
      btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Guardando...';
      const data = {
        nombreEquipo: nombre, tipo: document.getElementById('pc-t').value,
        serial: document.getElementById('pc-s').value.trim(),
        marca: document.getElementById('pc-m').value.trim(),
        modelo: document.getElementById('pc-mo').value.trim(),
        ip: document.getElementById('pc-ip').value.trim(),
        so: document.getElementById('pc-so').value.trim(),
        usuarioAsignado: document.getElementById('pc-u').value.trim(),
        area: document.getElementById('pc-a').value.trim(),
        estado: document.getElementById('pc-e').value,
        fechaAlta: document.getElementById('pc-f').value,
        notas: document.getElementById('pc-no').value.trim(),
      };
      
      if (S.editPcId) {
        google.script.run
          .withSuccessHandler(r => {
            btn.disabled = false; btn.innerHTML = '💾 Actualizar PC';
            if (r.success) {
              showToast(`PC "${nombre}" actualizado`, 'success');
              cerrarPC(); loadPCOpts(); S.eqCache = null; loadEq();
            } else { showToast(r.message, 'error'); }
          })
          .withFailureHandler(() => { btn.disabled = false; btn.innerHTML = '💾 Actualizar PC'; showToast('Error al actualizar', 'error'); })
          .ctrl_editarPC(S.editPcId, data);
      } else {
        google.script.run
          .withSuccessHandler(r => {
            btn.disabled = false; btn.innerHTML = '💾 Registrar PC';
            if (r.success) {
              showToast(`PC "${nombre}" registrado`, 'success');
              cerrarPC(); loadPCOpts(); S.eqCache = null; loadEq();
            } else { showToast(r.message, 'error'); }
          })
          .withFailureHandler(() => { btn.disabled = false; btn.innerHTML = '💾 Registrar PC'; showToast('Error al registrar', 'error'); })
          .ctrl_registrarPC(data);
      }
    }

    // ══════════════════════════════════════════════════════════════
    // NUEVO REGISTRO
    // ══════════════════════════════════════════════════════════════
    function onNPC() {
      const input = document.getElementById('n-pc-input');
      const hidden = document.getElementById('n-pc');
      const info = document.getElementById('n-pcInfo');
      const dl = document.getElementById('pc-options');
      
      const val = input.value;
      const opt = Array.from(dl.options).find(o => o.value === val);
      
      if (opt) {
        hidden.value = opt.dataset.id;
        info.innerHTML = `<span>👤 ${esc(opt.dataset.usuario || 'Sin usuario')}</span><span>🏢 ${esc(opt.dataset.area || 'Sin área')}</span>`;
        info.style.display = 'flex';
      } else {
        hidden.value = '';
        info.style.display = 'none';
      }
    }
    function onNTipo() {
      const tipo = document.getElementById('n-tipo').value;
      const sel = document.getElementById('n-subtipo');
      sel.innerHTML = '<option value="">—</option>' + (SUBS[tipo] || []).map(s => `<option value="${s}">${s}</option>`).join('');
    }
    function setNP(v) {
      ['Alta', 'Media', 'Baja'].forEach(p => {
        document.getElementById(`n-p${p[0]}`).className = `prio-btn${v === p ? ` sel-${p.toLowerCase()}` : ''}`;
      });
      document.getElementById('n-prio').value = v;
    }
    function guardarN() {
      const pc = document.getElementById('n-pc').value,
        fe = document.getElementById('n-fecha').value,
        ti = document.getElementById('n-tipo').value,
        de = document.getElementById('n-desc').value.trim(),
        re = document.getElementById('n-resp').value.trim();
      if (!pc || !fe || !ti || !de || !re) { showToast('Completa todos los campos obligatorios (*)', 'error'); return; }
      const btn = document.getElementById('nSave');
      btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Guardando...';
      const data = {
        pcId: pc, fechaEvento: fe, tipoCambio: ti,
        subtipo: document.getElementById('n-subtipo').value,
        estado: document.getElementById('n-estado').value,
        descripcion: de, responsable: re,
        prioridad: document.getElementById('n-prio').value,
        notas: document.getElementById('n-notas').value.trim(),
      };
      google.script.run
        .withSuccessHandler(r => {
          btn.disabled = false; btn.innerHTML = '💾 Guardar Registro';
          if (r.success) {
            showToast(r.message, 'success');
            S.dashCache = null; // invalidar caché del dashboard
            resetN();
            setTimeout(() => navigate('historial'), 800);
          } else { showToast(r.message, 'error'); }
        })
        .withFailureHandler(() => { btn.disabled = false; btn.innerHTML = '💾 Guardar Registro'; showToast('Error inesperado', 'error'); })
        .ctrl_registrarCambio(data);
    }
    function resetN() {
      ['n-pc', 'n-pc-input', 'n-tipo', 'n-subtipo', 'n-estado'].forEach(id => document.getElementById(id).value = '');
      ['n-desc', 'n-resp', 'n-notas'].forEach(id => document.getElementById(id).value = '');
      document.getElementById('n-fecha').value = todayISO();
      document.getElementById('n-pcInfo').style.display = 'none';
      document.getElementById('n-subtipo').innerHTML = '<option value="">—</option>';
      setNP('Media');
      const btn = document.getElementById('nSave');
      btn.disabled = false; btn.innerHTML = '💾 Guardar Registro';
    }

    // ══════════════════════════════════════════════════════════════
    // EDIT DRAWER
    // ══════════════════════════════════════════════════════════════
    function abrirEdit(id) {
      S.editId = id;
      document.getElementById('editBody').innerHTML = '<div class="drawer-loading"><div class="spinner"></div> Cargando...</div>';
      document.getElementById('editOv').classList.add('active');
      document.getElementById('editDr').classList.add('open');
      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) { showToast(r.message, 'error'); cerrarEdit(); return; }
          renderEditForm(r.data);
        })
        .withFailureHandler(() => { showToast('Error al cargar registro', 'error'); cerrarEdit(); })
        .ctrl_getRegistro(id);
    }

    function renderEditForm(r) {
      const pcOpts = S.pcList.map(p =>
        `<option value="${p.pcId}"${p.pcId === r.pcId ? ' selected' : ''} data-u="${p.usuario || ''}" data-a="${p.area || ''}">${esc(p.label)}</option>`
      ).join('');
      const subOpts = tipo => (SUBS[tipo] || []).map(s => `<option value="${s}"${s === r.subtipo ? ' selected' : ''}>${s}</option>`).join('');
      const sel = (v, opts) => opts.map(([val, lbl]) => `<option value="${val}"${val === v ? ' selected' : ''}>${lbl}</option>`).join('');

      document.getElementById('editBody').innerHTML = `
    <div class="form-group"><label class="form-label">PC / Equipo</label>
      <select id="e-pc" class="form-control"><option value="">—</option>${pcOpts}</select></div>
    <div class="form-group"><label class="form-label">Fecha del Evento</label>
      <input type="date" id="e-fecha" class="form-control" value="${toID(r.fechaEvento)}"></div>
    <div class="form-row form-row-2">
      <div class="form-group"><label class="form-label">Tipo</label>
        <select id="e-tipo" class="form-control" onchange="onETipo()">
          ${sel(r.tipoCambio, [['', '—'], ['Hardware', 'Hardware'], ['Software', 'Software'], ['Mantenimiento', 'Mantenimiento'], ['Incidencia', 'Incidencia'], ['Otro', 'Otro']])}
        </select></div>
      <div class="form-group"><label class="form-label">Subtipo</label>
        <select id="e-subtipo" class="form-control"><option value="">—</option>${subOpts(r.tipoCambio)}</select></div>
    </div>
    <div class="form-row form-row-2">
      <div class="form-group"><label class="form-label">Estado</label>
        <select id="e-estado" class="form-control">
          ${sel(r.estado, [['Pendiente', '🟡 Pendiente'], ['En Progreso', '🔵 En Progreso'], ['Completado', '🟢 Completado'], ['Anulado', '⚫ Anulado']])}
        </select></div>
      <div class="form-group"><label class="form-label">Prioridad</label>
        <div class="prio-group">
          <button type="button" class="prio-btn${r.prioridad === 'Alta' ? ' sel-alta' : ''}" id="e-pA" onclick="setEP('Alta')">🔴 Alta</button>
          <button type="button" class="prio-btn${r.prioridad === 'Media' ? ' sel-media' : ''}" id="e-pM" onclick="setEP('Media')">🟡 Media</button>
          <button type="button" class="prio-btn${r.prioridad === 'Baja' ? ' sel-baja' : ''}" id="e-pB" onclick="setEP('Baja')">🟢 Baja</button>
        </div>
        <input type="hidden" id="e-prio" value="${r.prioridad || 'Media'}"></div>
    </div>
    <div class="form-group"><label class="form-label">Descripción <span class="req">*</span></label>
      <textarea id="e-desc" class="form-control" rows="4">${esc(r.descripcion || '')}</textarea></div>
    <div class="form-group"><label class="form-label">Responsable <span class="req">*</span></label>
      <input type="text" id="e-resp" class="form-control" value="${esc(r.responsable || '')}"></div>
    <div class="form-group"><label class="form-label">Notas</label>
      <textarea id="e-notas" class="form-control" rows="3">${esc(r.notas || '')}</textarea></div>`;
    }
    function onETipo() {
      const tipo = document.getElementById('e-tipo').value;
      const sel = document.getElementById('e-subtipo');
      sel.innerHTML = '<option value="">—</option>' + (SUBS[tipo] || []).map(s => `<option value="${s}">${s}</option>`).join('');
    }
    function setEP(v) {
      ['Alta', 'Media', 'Baja'].forEach(p => {
        const btn = document.getElementById(`e-p${p[0]}`);
        if (btn) btn.className = `prio-btn${v === p ? ` sel-${p.toLowerCase()}` : ''}`;
      });
      const pi = document.getElementById('e-prio');
      if (pi) pi.value = v;
    }
    function guardarEdit() {
      if (!S.editId) return;
      const pc = document.getElementById('e-pc').value,
        ti = document.getElementById('e-tipo').value,
        de = document.getElementById('e-desc').value.trim(),
        re = document.getElementById('e-resp').value.trim();
      if (!pc || !ti || !de || !re) { showToast('Completa los campos obligatorios', 'error'); return; }
      const btn = document.getElementById('editSave');
      btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Actualizando...';
      const data = {
        pcId: pc, fechaEvento: document.getElementById('e-fecha').value,
        tipoCambio: ti, subtipo: document.getElementById('e-subtipo').value,
        estado: document.getElementById('e-estado').value,
        descripcion: de, responsable: re,
        prioridad: document.getElementById('e-prio').value,
        notas: document.getElementById('e-notas').value.trim(),
      };
      google.script.run
        .withSuccessHandler(r => {
          btn.disabled = false; btn.innerHTML = '💾 Actualizar';
          if (r.success) {
            showToast('Registro actualizado', 'success');
            S.dashCache = null; // invalidar caché
            cerrarEdit();
            if (S.view === 'historial') loadH();
            if (S.view === 'dashboard') loadDash();
          } else { showToast(r.message, 'error'); }
        })
        .withFailureHandler(() => { btn.disabled = false; btn.innerHTML = '💾 Actualizar'; showToast('Error al actualizar', 'error'); })
        .ctrl_editarRegistro(S.editId, data);
    }
    function cerrarEdit() {
      document.getElementById('editOv').classList.remove('active');
      document.getElementById('editDr').classList.remove('open');
      S.editId = null;
    }

    // ══════════════════════════════════════════════════════════════
    // DELETE (con feedback visual optimista)
    // ══════════════════════════════════════════════════════════════
    function confirmarDel(id) {
      Swal.fire({
        title: '¿Eliminar este registro?',
        text: 'Se realizará un borrado lógico (auditable) y dejará de estar visible.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar',
        background: 'var(--bg-main)',
        color: 'var(--text-dark)'
      }).then((result) => {
        if (result.isConfirmed) {
          const rows = document.querySelectorAll('#hBody tr');
          let targetRow = null;
          rows.forEach(tr => {
            const editBtn = tr.querySelector(`[onclick="abrirEdit('${id}')"]`);
            if (editBtn) { targetRow = tr; }
          });
          if (targetRow) {
            targetRow.style.transition = 'all 0.3s ease';
            targetRow.style.opacity = '0.3';
          }

          showLoader();
          google.script.run
            .withSuccessHandler(r => {
              hideLoader();
              if (r.success) {
                Swal.fire('¡Eliminado!', 'El registro ha sido borrado.', 'success');
                S.dashCache = null; 
                loadH(); loadDash();
              } else {
                if (targetRow) targetRow.style.opacity = '1';
                Swal.fire('Error', r.message, 'error');
              }
            })
            .withFailureHandler(() => {
              hideLoader();
              if (targetRow) targetRow.style.opacity = '1';
              Swal.fire('Error', 'Error al procesar la eliminación', 'error');
            })
            .ctrl_eliminarRegistro(id);
        }
      });
    }



    // ══════════════════════════════════════════════════════════════
    // UTILITIES
    // ══════════════════════════════════════════════════════════════
    function bEst(e) {
      const m = { Pendiente: 'badge-warn', 'En Progreso': 'badge-info', Completado: 'badge-ok', Anulado: 'badge-mute' };
      return `<span class="badge ${m[e] || 'badge-mute'}">${esc(e || '—')}</span>`;
    }
    function bPrio(p) {
      const m = { Alta: 'badge-danger', Media: 'badge-warn', Baja: 'badge-ok' };
      return `<span class="badge ${m[p] || 'badge-mute'}">${esc(p || '—')}</span>`;
    }
    function bEstPC(e) {
      const m = { Activo: 'badge-ok', Mantenimiento: 'badge-warn', Baja: 'badge-danger' };
      return `<span class="badge ${m[e] || 'badge-mute'}">${esc(e || '—')}</span>`;
    }
    function fDate(v) {
      if (!v) return '—';
      try { const d = new Date(v); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; }
      catch (e) { return String(v); }
    }
    function toID(v) {
      if (!v) return '';
      try { const d = new Date(v); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
      catch (e) { return ''; }
    }
    function todayISO() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    function trunc(s, n) { return s.length > n ? s.substring(0, n) + '…' : s; }
    function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function showToast(msg, type = 'info') {
      const c = document.getElementById('toastWrap'), t = document.createElement('div');
      const ic = { success: '✅', error: '❌', info: 'ℹ️' };
      t.className = `toast toast-${type}`;
      t.innerHTML = `<span>${ic[type] || 'ℹ️'}</span><span>${esc(msg)}</span>`;
      c.appendChild(t); setTimeout(() => t.remove(), 3800);
    }
    function showLoader() { document.getElementById('gLoader').style.display = 'flex'; }
    function hideLoader() { document.getElementById('gLoader').style.display = 'none'; }

    // ══════════════════════════════════════════════════════════════
    // GLPI MODULE
    // ══════════════════════════════════════════════════════════════


    window.toggleTable = function(wrapId, titleEl) {
      const wrap = document.getElementById(wrapId);
      const span = titleEl.querySelector('span');
      if (wrap.style.display === 'none') {
        wrap.style.display = 'block';
        if(span) span.textContent = '🔽';
      } else {
        wrap.style.display = 'none';
        if(span) span.textContent = '▶️';
      }
    };

    window.syncGlpiComputers = function() {
      Swal.fire({
        title: '🔄 Sincronizar PCs desde GLPI',
        text: 'Se importarán todas las computadoras del inventario GLPI. Las existentes se actualizarán sin duplicar. ¿Continuar?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, sincronizar',
        cancelButtonText: 'Cancelar',
        background: 'var(--bg-main)',
        color: 'var(--text-dark)'
      }).then((result) => {
        if (!result.isConfirmed) return;

        const btn = document.getElementById('btnSyncGlpi');
        btn.disabled = true;
        btn.innerHTML = '⏳ Sincronizando...';

        google.script.run
          .withSuccessHandler(r => {
            btn.disabled = false;
            btn.innerHTML = '🔄 Sincronizar desde GLPI';
            if (r.success) {
              const d = r.data;
              Swal.fire({
                title: '✅ Sincronización Completada',
                html: `<div style="text-align:left; line-height:2">
                  <strong>📥 Importados:</strong> ${d.imported} nuevos<br>
                  <strong>🔄 Actualizados:</strong> ${d.updated} existentes<br>
                  <strong>❌ Errores:</strong> ${d.errors}<br>
                  <strong>📊 Total procesados:</strong> ${d.total}
                </div>`,
                icon: 'success',
                background: 'var(--bg-main)',
                color: 'var(--text-dark)'
              });
              // Recargar la vista de equipos
              S.eqCache = null;
              if (S.view === 'equipos') loadEq();
            } else {
              Swal.fire('Error', r.message, 'error');
            }
          })
          .withFailureHandler(err => {
            btn.disabled = false;
            btn.innerHTML = '🔄 Sincronizar desde GLPI';
            Swal.fire('Error', 'Error al sincronizar: ' + err.message, 'error');
          })
          .ctrl_syncComputers({});
      });
    };

    function loadGlpi() {
      document.getElementById('glpiPrintersBody').innerHTML = '<tr><td colspan="5" class="loading-cell"><div class="spinner"></div> Cargando impresoras...</td></tr>';
      document.getElementById('glpiTonersBody').innerHTML = '<tr><td colspan="4" class="loading-cell"><div class="spinner"></div> Cargando tóners...</td></tr>';

      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) { showToast(r.message || 'Error al cargar impresoras', 'error'); return; }
          renderGlpiPrinters(r.data);
        })
        .withFailureHandler(e => { console.error(e); showToast('Error al cargar impresoras', 'error'); })
        .ctrl_getPrinters();

      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) { showToast(r.message || 'Error al cargar tóners', 'error'); return; }
          renderGlpiToners(r.data);
        })
        .withFailureHandler(e => { console.error(e); showToast('Error al cargar tóners', 'error'); })
        .ctrl_getToners();
    }

    function renderGlpiPrinters(data) {
      const tb = document.getElementById('glpiPrintersBody');
      if (!data || !data.length) {
        tb.innerHTML = '<tr><td colspan="5" class="empty-cell">📭 No hay impresoras en GLPI</td></tr>';
        return;
      }
      tb.innerHTML = data.map(p => {
        let tonersHtml = '—';
        if (p.compatible_toners && p.compatible_toners.length > 0) {
           tonersHtml = p.compatible_toners.map(t => `<span class="badge badge-info">${esc(t)}</span>`).join(' ');
        }
        return `<tr>
          <td>${esc(p.id)}</td>
          <td><strong>${esc(p.name || 'Sin nombre')}</strong></td>
          <td>${esc(p.full_model || '—')}</td>
          <td><small class="text-muted">${esc(p.serial || '—')}</small></td>
          <td><strong>${esc(p.delegacion || '—')}</strong><br><small>${esc(p.area || '—')}</small></td>
          <td>${tonersHtml}</td>
        </tr>`;
      }).join('');
    }

    window.filterGlpiPrinters = function() {
      const query = (document.getElementById('glpi-printer-search').value || '').toLowerCase();
      const ubiFilter = (document.getElementById('glpi-printer-ubicacion').value || '').toLowerCase();
      const trs = document.getElementById('glpiPrintersBody').getElementsByTagName('tr');
      for (let i = 0; i < trs.length; i++) {
        // Skip the empty/loading cell row if present
        if (trs[i].cells.length < 6) continue; 
        const name = (trs[i].cells[1].textContent || '').toLowerCase();
        const model = (trs[i].cells[2].textContent || '').toLowerCase();
        const ubicacion = (trs[i].cells[4].textContent || '').toLowerCase();
        
        let show = true;
        if (query && !name.includes(query) && !model.includes(query) && !ubicacion.includes(query)) {
          show = false;
        }
        if (ubiFilter && !ubicacion.includes(ubiFilter)) {
          show = false;
        }

        trs[i].style.display = show ? '' : 'none';
      }
    };

    function renderGlpiToners(data) {
      const tb = document.getElementById('glpiTonersBody');
      if (!data || !data.length) {
        tb.innerHTML = '<tr><td colspan="4" class="empty-cell">📭 No hay tóners en GLPI</td></tr>';
        return;
      }
      tb.innerHTML = data.map(t => {
        const stock = parseInt(t.stock_available) || 0;
        let badgeClass = 'badge-danger';
        if (stock > 2) badgeClass = 'badge-ok';
        else if (stock > 0) badgeClass = 'badge-warn';
        
        return `<tr>
          <td>${esc(t.id)}</td>
          <td><strong>${esc(t.name || 'Sin referencia')}</strong></td>
          <td><span class="badge ${badgeClass}">${stock} disponibles</span></td>
          <td>${esc(t.locations_id || '—')}</td>
        </tr>`;
      }).join('');
    }
/* fin */

    // ══════════════════════════════════════════════════════════════
    // WIKI MODULE
    // ══════════════════════════════════════════════════════════════

    let wikiSearchTimeout = null;
    function debWikiSearch() {
      clearTimeout(wikiSearchTimeout);
      wikiSearchTimeout = setTimeout(applyWikiFilter, 300);
    }

    function loadWiki() {
      document.getElementById('wiki-list').innerHTML = '<div class="loading-cell"><div class="spinner"></div> Cargando base de conocimiento...</div>';
      google.script.run
        .withSuccessHandler(r => {
          if (!r.success) { showToast(r.message, 'error'); return; }
          S.wikiCache = r.data || [];
          applyWikiFilter();
        })
        .withFailureHandler(e => { console.error(e); showToast('Error al cargar Wiki', 'error'); })
        .ctrl_getWikiAll();
    }

    function applyWikiFilter() {
      if (!S.wikiCache) return;
      const text = (document.getElementById('wiki-search').value || '').toLowerCase().trim();
      const cat = document.getElementById('wiki-categoria').value;
      
      let filtered = S.wikiCache;
      if (cat) {
        filtered = filtered.filter(w => w.categoria === cat);
      }
      if (text) {
        filtered = filtered.filter(w => {
          return (w.titulo || '').toLowerCase().includes(text) ||
                 (w.contenido || '').toLowerCase().includes(text) ||
                 (w.enlaces || '').toLowerCase().includes(text);
        });
      }
      renderWiki(filtered);
    }

    function renderWiki(data) {
      const container = document.getElementById('wiki-list');
      if (!data || data.length === 0) {
        container.innerHTML = '<div class="empty-cell" style="padding: 30px; text-align: center;">📭 No se encontraron artículos.</div>';
        return;
      }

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

      container.innerHTML = data.map(w => {
        let linksHtml = '';
        if (w.enlaces && w.enlaces.trim() !== '') {
          linksHtml = `<div style="margin-top:10px; font-size:0.9em; background:var(--bg-main); padding:8px; border-radius:4px;">
            <strong>🔗 Enlaces:</strong> <a href="${esc(w.enlaces)}" target="_blank" style="color:var(--primary); word-break:break-all;">${esc(w.enlaces)}</a>
          </div>`;
        }
        
        // Convertir saltos de línea a <br>
        const contenidoFormat = esc(w.contenido).replace(/\n/g, '<br>');

        return `
          <div class="card" style="margin-bottom: 0;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
              <h3 style="margin-top:0; color:var(--primary); cursor:pointer;" onclick="toggleWikiBody('${w.id}')">${esc(w.titulo)}</h3>
              <span class="badge ${getCatColor(w.categoria)}">${esc(w.categoria)}</span>
            </div>
            <div style="color:var(--text-muted); font-size:0.85em; margin-bottom:10px;">
              🗓️ Actualizado: ${fDate(w.fecha_actualizacion)}
            </div>
            <div style="margin-bottom:5px;">
              <button class="btn btn-sm btn-primary" id="btn-wiki-${w.id}" onclick="toggleWikiBody('${w.id}')">📖 Leer Artículo</button>
              <button class="btn btn-sm btn-secondary" onclick="abrirEditWiki('${w.id}')">✏️ Editar</button>
              <button class="btn btn-sm btn-danger" onclick="eliminarWiki('${w.id}')">🗑️ Eliminar</button>
            </div>
            
            <div id="wiki-body-${w.id}" style="display:none; margin-top:15px; border-top:1px solid var(--border); padding-top:15px;">
              <div style="line-height:1.5; color:var(--text-dark);">
                ${contenidoFormat}
              </div>
              ${linksHtml}
            </div>
          </div>
        `;
      }).join('');
    }

    function toggleWikiBody(id) {
      const body = document.getElementById('wiki-body-' + id);
      const btn = document.getElementById('btn-wiki-' + id);
      if (body.style.display === 'none') {
        body.style.display = 'block';
        btn.innerHTML = '📖 Ocultar Artículo';
      } else {
        body.style.display = 'none';
        btn.innerHTML = '📖 Leer Artículo';
      }
    }

    function abrirEditWiki(id = null) {
      document.getElementById('wikiOv').classList.add('active');
      document.getElementById('wikiDr').classList.add('open');
      
      const formId = document.getElementById('wiki-id');
      const titulo = document.getElementById('wiki-titulo');
      const cat = document.getElementById('wiki-cat');
      const cont = document.getElementById('wiki-contenido');
      const links = document.getElementById('wiki-enlaces');
      const titleSpan = document.getElementById('wiki-drawer-title');

      if (id && S.wikiCache) {
        const w = S.wikiCache.find(x => x.id === id);
        if (w) {
          formId.value = w.id;
          titulo.value = w.titulo;
          cat.value = w.categoria;
          cont.value = w.contenido;
          links.value = w.enlaces || '';
          titleSpan.textContent = '✏️ Editar Artículo Wiki';
          return;
        }
      }

      formId.value = '';
      titulo.value = '';
      cat.value = 'Fallas';
      cont.value = '';
      links.value = '';
      titleSpan.textContent = '📚 Nuevo Artículo Wiki';
    }

    function cerrarWiki() {
      document.getElementById('wikiOv').classList.remove('active');
      document.getElementById('wikiDr').classList.remove('open');
    }

    function guardarWiki() {
      const id = document.getElementById('wiki-id').value;
      const data = {
        titulo: document.getElementById('wiki-titulo').value.trim(),
        categoria: document.getElementById('wiki-cat').value,
        contenido: document.getElementById('wiki-contenido').value.trim(),
        enlaces: document.getElementById('wiki-enlaces').value.trim()
      };

      if (!data.titulo || !data.contenido) {
        showToast('El título y el contenido son obligatorios', 'error');
        return;
      }

      const btn = document.getElementById('wikiSave');
      btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Guardando...';

      if (id) {
        // Edit
        google.script.run
          .withSuccessHandler(r => {
            btn.disabled = false; btn.innerHTML = '💾 Guardar Artículo';
            if (r.success) {
              showToast('Artículo actualizado', 'success');
              cerrarWiki();
              loadWiki();
            } else showToast(r.message, 'error');
          })
          .withFailureHandler(() => { btn.disabled = false; btn.innerHTML = '💾 Guardar Artículo'; showToast('Error al guardar', 'error'); })
          .ctrl_editarWiki(id, data);
      } else {
        // Create
        google.script.run
          .withSuccessHandler(r => {
            btn.disabled = false; btn.innerHTML = '💾 Guardar Artículo';
            if (r.success) {
              showToast('Artículo creado', 'success');
              cerrarWiki();
              loadWiki();
            } else showToast(r.message, 'error');
          })
          .withFailureHandler(() => { btn.disabled = false; btn.innerHTML = '💾 Guardar Artículo'; showToast('Error al crear', 'error'); })
          .ctrl_crearWiki(data);
      }
    }

    function eliminarWiki(id) {
      Swal.fire({
        title: '¿Eliminar artículo?',
        text: 'Esta acción no se puede deshacer.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar',
        background: 'var(--bg-main)',
        color: 'var(--text-dark)'
      }).then((result) => {
        if (result.isConfirmed) {
          showLoader();
          google.script.run
            .withSuccessHandler(r => {
              hideLoader();
              if (r.success) {
                showToast('Artículo eliminado', 'success');
                loadWiki();
              } else showToast(r.message, 'error');
            })
            .withFailureHandler(() => { hideLoader(); showToast('Error al eliminar', 'error'); })
            .ctrl_eliminarWiki(id);
        }
      });
    }

    // ══════════════════════════════════════════════════════════════
    // NOTICIAS IT
    // ══════════════════════════════════════════════════════════════
    function loadNoticias() {
      const container = document.getElementById('noticias-list');
      if (!container) return;
      container.innerHTML = '<div style="grid-column: 1/-1" class="loading-cell"><div class="spinner"></div> Cargando últimas noticias de IA, Redes y Software...</div>';
      
      const feeds = [
        'https://hipertextual.com/feed',
        'https://www.adslzone.net/feed/',
        'https://www.muycomputer.com/feed/',
        'https://www.microsiervos.com/index.xml'
      ];
      
      const fetchPromises = feeds.map(feedUrl => {
         const cb = new Date().getTime();
         return fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}&_=${cb}`)
           .then(res => res.json())
           .catch(() => ({ status: 'error', items: [] }));
      });

      Promise.all(fetchPromises).then(results => {
         let allItems = [];
         results.forEach(data => {
            if (data.status === 'ok' && data.items) {
               allItems = allItems.concat(data.items);
            }
         });
         
         if (allItems.length > 0) {
            const uniqueItems = Array.from(new Map(allItems.map(item => [item.link, item])).values());
            
            // Palabras clave para priorizar IA, Redes y Software
            const keywords = ['ia', 'inteligencia artificial', 'chatgpt', 'openai', 'gemini', 'red', 'redes', 'wifi', 'router', 'fibra', '5g', 'telecomunicaciones', 'software', 'windows', 'linux', 'app', 'aplicación', 'ciberseguridad', 'hacker', 'malware', 'actualización'];
            
            // Filtrar artículos que contengan las palabras clave en el título o categorías
            let filteredItems = uniqueItems.filter(item => {
               const textToSearch = (item.title + ' ' + (item.categories ? item.categories.join(' ') : '')).toLowerCase();
               return keywords.some(kw => textToSearch.includes(kw.toLowerCase()));
            });
            
            // Si hay muy pocos, rellenamos con el resto
            if (filteredItems.length < 12) {
               const others = uniqueItems.filter(x => !filteredItems.includes(x));
               filteredItems = filteredItems.concat(others);
            }
            
            for (let i = filteredItems.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [filteredItems[i], filteredItems[j]] = [filteredItems[j], filteredItems[i]];
            }
            
            renderNoticias(filteredItems);
         } else {
            container.innerHTML = '<div style="grid-column: 1/-1" class="empty-cell">Error al cargar noticias o no hay noticias recientes.</div>';
         }
      });
    }

    function renderNoticias(items) {
      const container = document.getElementById('noticias-list');
      container.innerHTML = items.slice(0, 12).map(item => {
        let imgHtml = '';
        if (item.thumbnail) {
           imgHtml = `<img src="${item.thumbnail}" style="width:100%; height:150px; object-fit:cover; border-radius:4px; margin-bottom:10px;">`;
        } else if (item.enclosure && item.enclosure.link) {
           imgHtml = `<img src="${item.enclosure.link}" style="width:100%; height:150px; object-fit:cover; border-radius:4px; margin-bottom:10px;">`;
        }
        
        const d = new Date(item.pubDate);
        const fechaFormat = `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')} ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;

        return `
          <div class="card" style="display:flex; flex-direction:column; padding: 15px;">
            ${imgHtml}
            <h3 style="font-size:14px; margin-bottom:8px; line-height:1.4;">
              <a href="${item.link}" target="_blank" style="color:var(--t1); text-decoration:none;">${item.title}</a>
            </h3>
            <div style="font-size:11px; color:var(--t3); margin-bottom:10px;">🗓️ ${fechaFormat} • ${item.author || 'Redacción'}</div>
            <div style="flex:1;"></div>
            <a href="${item.link}" target="_blank" class="btn btn-sm btn-secondary" style="text-align:center; display:block; margin-top:10px;">Leer noticia completa</a>
          </div>
        `;
      }).join('');
    }
