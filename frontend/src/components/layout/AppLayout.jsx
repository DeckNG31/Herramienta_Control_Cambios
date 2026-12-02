import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { PcDrawer } from '../drawers/PcDrawer';
import { HistorialDrawer } from '../drawers/HistorialDrawer';
import { WikiDrawer } from '../drawers/WikiDrawer';
import { PrinterDrawer } from '../drawers/PrinterDrawer';
import styles from './AppLayout.module.css';

export function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(prev => !prev);

  return (
    <div className={styles.app}>
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
      
      <div className={styles.main}>
        <Topbar toggleSidebar={toggleSidebar} />
        
        <div className={styles.content}>
          <Outlet />
        </div>
      </div>
      
      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div className={styles.overlay} onClick={toggleSidebar}></div>
      )}

      {/* Global Drawers */}
      <PcDrawer />
      <HistorialDrawer />
      <WikiDrawer />
      <PrinterDrawer />
    </div>
  );
}
