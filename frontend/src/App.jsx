import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { Dashboard } from './pages/Dashboard/Dashboard';
import { Historial } from './pages/Historial/Historial';
import { Equipos } from './pages/Equipos/Equipos';
import { Impresoras } from './pages/Impresoras/Impresoras';
import { GlpiView } from './pages/GLPI/GlpiView';
import { Wiki } from './pages/Wiki/Wiki';
import { Noticias } from './pages/Noticias/Noticias';

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/historial" element={<Historial />} />
          <Route path="/equipos" element={<Equipos />} />
          <Route path="/impresoras" element={<Impresoras />} />
          <Route path="/glpi" element={<GlpiView />} />
          <Route path="/wiki" element={<Wiki />} />
          <Route path="/noticias" element={<Noticias />} />
          <Route path="*" element={<div style={{padding:'20px'}}>Página no encontrada</div>} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
