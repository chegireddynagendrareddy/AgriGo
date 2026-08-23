import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../supabaseClient';

export interface CartItem {
  id: string; // product_id
  name: string;
  price: number;
  unit: string;
  quantity: number;
  farmerId: string;
  farmerName: string;
  imageUrl: string;
  stockQuantity: number;
  organic: boolean;
  minOrderQty: number;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: any, quantity: number) => Promise<{ success: boolean; message: string }>;
  removeFromCart: (productId: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<{ success: boolean; message: string }>;
  clearCart: () => Promise<void>;
  cartSubtotal: number;
  cartCount: number;
  loading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. Fetch Cart from DB when user logs in, otherwise load from LocalStorage
  const loadCart = async () => {
    setLoading(true);
    if (user) {
      try {
        const { data: dbItems, error } = await supabase
          .from('cart_items')
          .select('*, product:product_id(*, farmer:farmer_id(*))')
          .eq('customer_id', user.id);

        if (!error && dbItems) {
          const formattedItems: CartItem[] = dbItems.map((item: any) => ({
            id: item.product_id,
            name: item.product?.name || 'Unknown Product',
            price: Number(item.product?.price || 0),
            unit: item.product?.unit || 'kg',
            quantity: Number(item.quantity),
            farmerId: item.product?.farmer_id || '',
            farmerName: item.product?.farmer?.farm_name || 'Farmer',
            imageUrl: item.product?.image_url || '',
            stockQuantity: Number(item.product?.stock_quantity || 0),
            organic: item.product?.organic || false,
            minOrderQty: Number(item.product?.minimum_order_quantity || 1)
          }));
          setCartItems(formattedItems);
        }
      } catch (err) {
        console.error('Failed to load cart from database:', err);
      }
    } else {
      const localCart = localStorage.getItem('agrigo_cart');
      if (localCart) {
        try {
          setCartItems(JSON.parse(localCart));
        } catch (e) {
          localStorage.removeItem('agrigo_cart');
        }
      } else {
        setCartItems([]);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadCart();
  }, [user]);

  // Sync LocalStorage when cartItems changes and user is logged out
  useEffect(() => {
    if (!user) {
      localStorage.setItem('agrigo_cart', JSON.stringify(cartItems));
    }
  }, [cartItems, user]);

  // 2. Add to Cart
  const addToCart = async (product: any, quantity: number): Promise<{ success: boolean; message: string }> => {
    const existingItem = cartItems.find((item) => item.id === product.id);
    const newQty = existingItem ? existingItem.quantity + quantity : quantity;

    // Check available stock
    if (newQty > Number(product.stock_quantity)) {
      return { 
        success: false, 
        message: `Cannot add more. Available stock: ${product.stock_quantity} ${product.unit}` 
      };
    }

    const minOrder = Number(product.minimum_order_quantity || 1);
    if (newQty < minOrder) {
      return {
        success: false,
        message: `Minimum order quantity is ${minOrder} ${product.unit}`
      };
    }

    const newItem: CartItem = {
      id: product.id,
      name: product.name,
      price: Number(product.price),
      unit: product.unit,
      quantity: newQty,
      farmerId: product.farmer_id || product.farmer?.id || '',
      farmerName: product.farmer?.farm_name || 'Farmer',
      imageUrl: product.image_url || '',
      stockQuantity: Number(product.stock_quantity),
      organic: product.organic || false,
      minOrderQty: minOrder
    };

    if (user) {
      try {
        if (existingItem) {
          const { error } = await supabase
            .from('cart_items')
            .update({ quantity: newQty, updated_at: new Date().toISOString() })
            .eq('customer_id', user.id)
            .eq('product_id', product.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('cart_items')
            .insert({
              customer_id: user.id,
              product_id: product.id,
              quantity
            });
          if (error) throw error;
        }
        await loadCart();
      } catch (err: any) {
        console.error('Failed to sync added item with db:', err);
        return { success: false, message: err.message || 'Database error adding to cart.' };
      }
    } else {
      if (existingItem) {
        setCartItems(cartItems.map((item) => item.id === product.id ? newItem : item));
      } else {
        setCartItems([...cartItems, newItem]);
      }
    }

    return { success: true, message: `${product.name} added to cart!` };
  };

  // 3. Remove from Cart
  const removeFromCart = async (productId: string) => {
    if (user) {
      try {
        await supabase
          .from('cart_items')
          .delete()
          .eq('customer_id', user.id)
          .eq('product_id', productId);
        await loadCart();
      } catch (err) {
        console.error('Failed to remove item from db cart:', err);
      }
    } else {
      setCartItems(cartItems.filter((item) => item.id !== productId));
    }
  };

  // 4. Update Quantity
  const updateQuantity = async (productId: string, quantity: number): Promise<{ success: boolean; message: string }> => {
    const item = cartItems.find((i) => i.id === productId);
    if (!item) return { success: false, message: 'Item not found in cart.' };

    if (quantity > item.stockQuantity) {
      return { 
        success: false, 
        message: `Only ${item.stockQuantity} ${item.unit} available in stock.` 
      };
    }

    if (quantity < item.minOrderQty) {
      return { 
        success: false, 
        message: `Minimum order quantity is ${item.minOrderQty} ${item.unit}.` 
      };
    }

    if (user) {
      try {
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity, updated_at: new Date().toISOString() })
          .eq('customer_id', user.id)
          .eq('product_id', productId);
        
        if (error) throw error;
        await loadCart();
      } catch (err: any) {
        console.error('Failed to update db cart item:', err);
        return { success: false, message: err.message || 'Database error updating quantity.' };
      }
    } else {
      setCartItems(cartItems.map((i) => i.id === productId ? { ...i, quantity } : i));
    }

    return { success: true, message: 'Cart updated.' };
  };

  // 5. Clear Cart
  const clearCart = async () => {
    if (user) {
      try {
        await supabase
          .from('cart_items')
          .delete()
          .eq('customer_id', user.id);
        setCartItems([]);
      } catch (err) {
        console.error('Failed to clear db cart:', err);
      }
    } else {
      setCartItems([]);
      localStorage.removeItem('agrigo_cart');
    }
  };

  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartSubtotal,
        cartCount,
        loading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
