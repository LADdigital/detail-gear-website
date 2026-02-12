import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';

export interface CartItem {
  itemId: string;
  variationId: string;
  name: string;
  variantName: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
  category?: 'chemicals' | 'tools' | 'polishers' | 'other';
}

interface CartState {
  items: CartItem[];
  fulfillmentType: 'PICKUP' | null;
  businessDiscounts?: {
    chemicals: number;
    tools: number;
    polishers: number;
  };
}

type CartAction =
  | { type: 'ADD'; payload: Omit<CartItem, 'quantity'> & { quantity?: number } }
  | { type: 'UPDATE_QTY'; variationId: string; quantity: number }
  | { type: 'REMOVE'; variationId: string }
  | { type: 'CLEAR' }
  | { type: 'HYDRATE'; items: CartItem[] }
  | { type: 'SET_FULFILLMENT'; fulfillmentType: 'PICKUP' | null }
  | { type: 'SET_BUSINESS_DISCOUNTS'; discounts: { chemicals: number; tools: number; polishers: number } | null };

const STORAGE_KEY = 'dg_cart';

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD': {
      const existing = state.items.find((i) => i.variationId === action.payload.variationId);
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            i.variationId === action.payload.variationId
              ? { ...i, quantity: i.quantity + (action.payload.quantity || 1) }
              : i
          ),
        };
      }
      return {
        ...state,
        items: [
          ...state.items,
          { ...action.payload, quantity: action.payload.quantity || 1 },
        ],
      };
    }
    case 'UPDATE_QTY': {
      if (action.quantity <= 0) {
        return { ...state, items: state.items.filter((i) => i.variationId !== action.variationId) };
      }
      return {
        ...state,
        items: state.items.map((i) =>
          i.variationId === action.variationId ? { ...i, quantity: action.quantity } : i
        ),
      };
    }
    case 'REMOVE':
      return { ...state, items: state.items.filter((i) => i.variationId !== action.variationId) };
    case 'CLEAR':
      return { ...state, items: [] };
    case 'HYDRATE':
      return { ...state, items: action.items };
    case 'SET_FULFILLMENT':
      return { ...state, fulfillmentType: action.fulfillmentType };
    case 'SET_BUSINESS_DISCOUNTS':
      return { ...state, businessDiscounts: action.discounts || undefined };
    default:
      return state;
  }
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  fulfillmentType: 'PICKUP' | null;
  businessDiscounts?: { chemicals: number; tools: number; polishers: number };
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  updateQuantity: (variationId: string, quantity: number) => void;
  removeItem: (variationId: string) => void;
  clearCart: () => void;
  setFulfillmentType: (type: 'PICKUP' | null) => void;
  setBusinessDiscounts: (discounts: { chemicals: number; tools: number; polishers: number } | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], fulfillmentType: null });

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed.items)) dispatch({ type: 'HYDRATE', items: parsed.items });
      }
    } catch { /* corrupt data, start fresh */ }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: state.items }));
  }, [state.items]);

  const totalItems = state.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = state.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const value: CartContextValue = {
    items: state.items,
    totalItems,
    subtotal,
    fulfillmentType: state.fulfillmentType,
    businessDiscounts: state.businessDiscounts,
    addItem: (item) => dispatch({ type: 'ADD', payload: item }),
    updateQuantity: (variationId, quantity) => dispatch({ type: 'UPDATE_QTY', variationId, quantity }),
    removeItem: (variationId) => dispatch({ type: 'REMOVE', variationId }),
    clearCart: () => dispatch({ type: 'CLEAR' }),
    setFulfillmentType: (fulfillmentType) => dispatch({ type: 'SET_FULFILLMENT', fulfillmentType }),
    setBusinessDiscounts: (discounts) => dispatch({ type: 'SET_BUSINESS_DISCOUNTS', discounts }),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
