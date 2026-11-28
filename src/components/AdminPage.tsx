import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { PageHeader } from "./PageHeader";
import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
type Heading = { title: string; onBack?: () => void };
const Context = createContext<((value: Heading | null) => void) | null>(null);
export function useAdminHeading(title: string | undefined, onBack: () => void) {
  const set = useContext(Context);
  useEffect(() => {
    if (!set || !title) return;
    set({ title, onBack });
    return () => set(null);
  }, [set, title, onBack]);
}
export function AdminPage({
  title,
  wide,
  onMenu,
  onBack,
  children,
  onRefresh,
  refreshing,
}: {
  title: string;
  wide?: boolean;
  onMenu: () => void;
  onBack: () => void;
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const [override, setOverride] = useState<Heading | null>(null);
  return (
    <Context.Provider value={setOverride}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="admin-page"
      >
        <PageHeader
          title={override?.title ?? title}
          onBack={override?.onBack ?? onBack}
          onMenu={onMenu}
        />
        <div
          className={
            "page-width admin-content " + (wide ? "" : "admin-content-narrow")
          }
        >
          {onRefresh && !override && (
            <div className="module-refresh">
              <button
                type="button"
                className="ui-secondary"
                disabled={refreshing}
                onClick={onRefresh}
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "animate-spin" : ""}
                />
                {refreshing ? "A atualizar…" : "Atualizar"}
              </button>
            </div>
          )}
          {children}
        </div>
      </motion.div>
    </Context.Provider>
  );
}
