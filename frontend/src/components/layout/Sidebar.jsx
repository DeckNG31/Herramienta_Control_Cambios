import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  History, 
  Monitor, 
  Printer,
  Database,
  PlusSquare, 
  BookOpen, 
  Newspaper,
  ShieldCheck 
} from 'lucide-react';
import styles from './Sidebar.module.css';
import { useDrawers } from '../../context/DrawerContext';

export function Sidebar({ isOpen, toggleSidebar }) {
  const { openHistorialDrawer } = useDrawers();
  const navItems = [
    { section: 'Principal' },
    { to: '/', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { to: '/historial', icon: <History size={18} />, label: 'Historial' },
    
    { section: 'Gestión' },
    { to: '/equipos', icon: <Monitor size={18} />, label: 'Equipos' },
    { to: '/impresoras', icon: <Printer size={18} />, label: 'Impresoras' },
    { to: '/glpi', icon: <Database size={18} />, label: 'GLPI (Datos)' },
    { type: 'button', icon: <PlusSquare size={18} />, label: 'Nuevo Registro', onClick: openHistorialDrawer },
    
    { section: 'Conocimiento' },
    { to: '/wiki', icon: <BookOpen size={18} />, label: 'Wiki' },
    { to: '/noticias', icon: <Newspaper size={18} />, label: 'Noticias IT' },
  ];

  return (
    <aside className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
      <div className={styles.brand}>
        <div className={styles.logo}><ShieldCheck size={22} /></div>
        <div>
          <div className={styles.name}>Sentinel <span className={styles.nameAccent}>IT</span></div>
          <div className={styles.sub}>Security • Monitoring • Control</div>
        </div>
      </div>

      <nav className={styles.nav}>
        {navItems.map((item, index) => {
          if (item.section) {
            return <div key={index} className={styles.section}>{item.section}</div>;
          }
          if (item.type === 'button') {
            return (
              <button
                key={item.label}
                className={styles.navItem}
                onClick={() => {
                  item.onClick();
                  if (window.innerWidth < 768) toggleSidebar();
                }}
              >
                <span className={styles.icon}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          }
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => 
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
              onClick={() => {
                if (window.innerWidth < 768) toggleSidebar();
              }}
            >
              <span className={styles.icon}>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <div className={styles.userAv}>IT</div>
        <div style={{ minWidth: 0 }}>
          <div className={styles.userName}>Soporte IT</div>
          <div className={styles.userEmail}>it@empresa.local</div>
        </div>
      </div>
    </aside>
  );
}
