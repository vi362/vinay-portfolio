import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { publicApi } from '../../api/portfolioApi';
import { careerPilotApi, cpTokenStore } from '../api/careerPilotApi';
import type { CPUserPublic } from '../../types/careerpilot';
import type { CareerPilotPublicStatus } from '../../types/portfolio';

interface CareerPilotAuthCtx {
  user: CPUserPublic | null;
  gate: CareerPilotPublicStatus | null;
  loading: boolean;
  blockedMessage: string | null;
  setUser: (u: CPUserPublic | null) => void;
  refreshGate: () => Promise<CareerPilotPublicStatus | null>;
  logout: () => Promise<void>;
}

const Ctx = createContext<CareerPilotAuthCtx | null>(null);

export function CareerPilotAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CPUserPublic | null>(null);
  const [gate, setGate] = useState<CareerPilotPublicStatus | null>(null);
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshGate = useCallback(async () => {
    try {
      const status = await publicApi.getCareerPilotStatus();
      setGate(status);
      if (!status.canAccess) {
        setBlockedMessage(
          status.blockReason === 'MAINTENANCE'
            ? status.maintenanceMessage
            : status.disabledMessage
        );
      } else {
        setBlockedMessage(null);
      }
      return status;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    cpTokenStore.onGateBlocked((code, message) => {
      setBlockedMessage(message);
      setGate((prev) =>
        prev
          ? {
              ...prev,
              canAccess: false,
              blockReason:
                code === 'CAREERPILOT_MAINTENANCE'
                  ? 'MAINTENANCE'
                  : code === 'CAREERPILOT_SCHEDULED_OFFLINE'
                  ? 'SCHEDULED_OFFLINE'
                  : code === 'DIRECT_ACCESS_DISABLED'
                  ? 'DIRECT_ACCESS_DISABLED'
                  : 'DISABLED',
            }
          : prev
      );
    });

    (async () => {
      const status = await refreshGate();
      if (status?.canAccess && cpTokenStore.getAccess()) {
        try {
          const me = await careerPilotApi.auth.me();
          setUser(me);
        } catch {
          cpTokenStore.clear();
          setUser(null);
        }
      }
      setLoading(false);
    })();

    return () => {
      cpTokenStore.onGateBlocked(null);
    };
  }, [refreshGate]);

  const logout = useCallback(async () => {
    await careerPilotApi.auth.logout();
    setUser(null);
  }, []);

  return (
    <Ctx.Provider value={{ user, gate, loading, blockedMessage, setUser, refreshGate, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCareerPilotAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCareerPilotAuth must be used within CareerPilotAuthProvider');
  return ctx;
}
