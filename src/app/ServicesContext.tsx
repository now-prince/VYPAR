import { createContext, useContext, type ReactNode } from 'react';
import { appServices, type AppServices } from '../services';

const ServicesContext = createContext<AppServices>(appServices);

export function ServicesProvider({
  services = appServices,
  children,
}: {
  services?: AppServices;
  children: ReactNode;
}) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useServices(): AppServices {
  return useContext(ServicesContext);
}
