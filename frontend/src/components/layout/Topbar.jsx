import { useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, Plus } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useDrawers } from '../../context/DrawerContext';
import styles from './Topbar.module.css';

export function Topbar({ toggleSidebar }) {
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { openHistorialDrawer } = useDrawers();

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/': return '📊 Dashboard';
      case '/historial': return '📋 Historial de Cambios';
      case '/equipos': return '🖥️ Equipos';
      case '/glpi': return '🖨️ Impresoras (GLPI)';
      case '/nuevo': return '➕ Nuevo Registro';
      case '/wiki': return '📚 Wiki / Base de Conocimiento';
      case '/noticias': return '📰 Noticias Tecnológicas';
      default: return 'Sentinel IT';
    }
  };

  return (
    <header className={styles.topbar}>
      <button className={styles.hamburger} onClick={toggleSidebar}>
        <Menu size={20} />
      </button>
      
      <h1 className={styles.pageTitle}>{getPageTitle()}</h1>
      
      <div className={styles.topbarRight}>
        <button 
          className="btn-icon" 
          onClick={toggleTheme}
          title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="btn btn-primary btn-sm" onClick={() => openHistorialDrawer()}>
          <Plus size={14} /> Nuevo
        </button>
      </div>
    </header>
  );
}

