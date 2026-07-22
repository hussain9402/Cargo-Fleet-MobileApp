import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

type AddHandler = () => void;
export type CreateIntent = 'trip' | 'vehicle';

type AddActionState = {
  /** Whether the current screen exposes an Add action. */
  available: boolean;
  /** Accessibility / hint label, e.g. "Add vehicle". */
  label: string;
  /** Invoke the registered handler for the active screen. */
  trigger: () => void;
  /**
   * Screens call this to publish (or clear) their Add handler.
   * Pass null to clear when leaving the screen or when the user lacks permission.
   */
  setAction: (handler: AddHandler | null, label?: string) => void;
  /** Queue a create flow after navigating to another tab (used from Home sheet). */
  queueCreate: (intent: CreateIntent) => void;
  /** Consume a pending create intent for this screen; returns true once. */
  consumeCreateIntent: (intent: CreateIntent) => boolean;
};

const AddActionContext = createContext<AddActionState | null>(null);

export function AddActionProvider({ children }: { children: React.ReactNode }) {
  const handlerRef = useRef<AddHandler | null>(null);
  const pendingRef = useRef<CreateIntent | null>(null);
  const [available, setAvailable] = useState(false);
  const [label, setLabel] = useState('Add');

  const setAction = useCallback((handler: AddHandler | null, nextLabel = 'Add') => {
    handlerRef.current = handler;
    setAvailable(!!handler);
    setLabel(nextLabel);
  }, []);

  const trigger = useCallback(() => {
    handlerRef.current?.();
  }, []);

  const queueCreate = useCallback((intent: CreateIntent) => {
    pendingRef.current = intent;
  }, []);

  const consumeCreateIntent = useCallback((intent: CreateIntent) => {
    if (pendingRef.current !== intent) return false;
    pendingRef.current = null;
    return true;
  }, []);

  const value = useMemo(
    () => ({
      available,
      label,
      trigger,
      setAction,
      queueCreate,
      consumeCreateIntent,
    }),
    [available, label, trigger, setAction, queueCreate, consumeCreateIntent],
  );

  return <AddActionContext.Provider value={value}>{children}</AddActionContext.Provider>;
}

export function useAddAction() {
  const ctx = useContext(AddActionContext);
  if (!ctx) {
    throw new Error('useAddAction must be used within AddActionProvider');
  }
  return ctx;
}

/**
 * Registers an Add handler for the current screen while mounted / enabled.
 * Clears automatically on unmount or when `enabled` becomes false.
 */
export function useScreenAddAction(
  enabled: boolean,
  handler: AddHandler,
  label: string,
) {
  const { setAction } = useAddAction();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!enabled) {
      setAction(null);
      return;
    }
    setAction(() => handlerRef.current(), label);
    return () => setAction(null);
  }, [enabled, label, setAction]);
}
