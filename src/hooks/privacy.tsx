import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { getValuesHidden, setValuesHidden } from "@/lib/format";

interface PrivacyValue {
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
}

const PrivacyContext = createContext<PrivacyValue | null>(null);

/**
 * "Hide values": money amounts show as a fixed mask. The formatters read the
 * flag from lib/format.ts; this provider holds it in React state, so the app
 * re-renders when it changes. Saved on this device only.
 */
export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hidden, setHiddenState] = useState<boolean>(getValuesHidden);
  const value = useMemo<PrivacyValue>(
    () => ({
      hidden,
      setHidden(next) {
        setValuesHidden(next);
        setHiddenState(next);
      },
    }),
    [hidden],
  );
  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy(): PrivacyValue {
  const ctx = useContext(PrivacyContext);
  if (!ctx) throw new Error("usePrivacy must be used inside <PrivacyProvider>");
  return ctx;
}
