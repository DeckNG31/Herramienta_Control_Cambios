import { createContext, useContext, useState } from 'react';

const DrawerContext = createContext();

export function DrawerProvider({ children }) {
  const [pcDrawerState, setPcDrawerState] = useState({ isOpen: false, data: null });
  const [historialDrawerState, setHistorialDrawerState] = useState({ isOpen: false, data: null });
  const [wikiDrawerState, setWikiDrawerState] = useState({ isOpen: false, data: null });
  const [printerDrawerState, setPrinterDrawerState] = useState({ isOpen: false, data: null });

  const [refreshPcCount, setRefreshPcCount] = useState(0);
  const [refreshHistorialCount, setRefreshHistorialCount] = useState(0);
  const [refreshWikiCount, setRefreshWikiCount] = useState(0);
  const [refreshPrinterCount, setRefreshPrinterCount] = useState(0);

  const triggerPcRefresh = () => setRefreshPcCount(prev => prev + 1);
  const triggerHistorialRefresh = () => setRefreshHistorialCount(prev => prev + 1);
  const triggerWikiRefresh = () => setRefreshWikiCount(prev => prev + 1);
  const triggerPrinterRefresh = () => setRefreshPrinterCount(prev => prev + 1);

  const openPcDrawer = (data = null) => {
    setPcDrawerState({ isOpen: true, data });
  };

  const closePcDrawer = () => {
    setPcDrawerState({ isOpen: false, data: null });
  };

  const openHistorialDrawer = (data = null) => {
    setHistorialDrawerState({ isOpen: true, data });
  };

  const closeHistorialDrawer = () => {
    setHistorialDrawerState({ isOpen: false, data: null });
  };

  const openWikiDrawer = (data = null) => {
    setWikiDrawerState({ isOpen: true, data });
  };

  const closeWikiDrawer = () => {
    setWikiDrawerState({ isOpen: false, data: null });
  };

  const openPrinterDrawer = (data = null) => {
    setPrinterDrawerState({ isOpen: true, data });
  };

  const closePrinterDrawer = () => {
    setPrinterDrawerState({ isOpen: false, data: null });
  };

  return (
    <DrawerContext.Provider value={{
      pcDrawerState, openPcDrawer, closePcDrawer,
      historialDrawerState, openHistorialDrawer, closeHistorialDrawer,
      wikiDrawerState, openWikiDrawer, closeWikiDrawer,
      printerDrawerState, openPrinterDrawer, closePrinterDrawer,
      refreshPcCount, triggerPcRefresh,
      refreshHistorialCount, triggerHistorialRefresh,
      refreshWikiCount, triggerWikiRefresh,
      refreshPrinterCount, triggerPrinterRefresh
    }}>
      {children}
    </DrawerContext.Provider>
  );
}

export function useDrawers() {
  const context = useContext(DrawerContext);
  if (!context) {
    throw new Error('useDrawers must be used within a DrawerProvider');
  }
  return context;
}
