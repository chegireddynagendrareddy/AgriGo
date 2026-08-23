import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { Trash2, Plus, Minus, ArrowRight, ShoppingCart, AlertCircle } from 'lucide-react';

export const Cart: React.FC = () => {
  const { cartItems, updateQuantity, removeFromCart, cartSubtotal, clearCart } = useCart();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Group items by farmer for clear delivery fee split (₹40 per farmer)
  const itemsByFarmer = cartItems.reduce((acc: { [key: string]: any[] }, item) => {
    if (!acc[item.farmerId]) acc[item.farmerId] = [];
    acc[item.farmerId].push(item);
    return acc;
  }, {});

  const farmerCount = Object.keys(itemsByFarmer).length;
  const deliveryCharge = farmerCount * 40; // ₹40 delivery fee per farmer order
  const overallTotal = cartSubtotal + deliveryCharge;

  const handleQtyChange = async (productId: string, currentQty: number, change: number) => {
    setErrorMsg(null);
    const res = await updateQuantity(productId, currentQty + change);
    if (!res.success) {
      setErrorMsg(res.message);
    }
  };

  const handleCheckout = () => {
    setErrorMsg(null);
    // Double check stock quantities before proceeding
    const outOfStockItem = cartItems.find(item => item.quantity > item.stockQuantity);
    if (outOfStockItem) {
      setErrorMsg(`Insufficient stock for ${outOfStockItem.name}. Available: ${outOfStockItem.stockQuantity} ${outOfStockItem.unit}`);
      return;
    }
    navigate('/checkout');
  };

  if (cartItems.length === 0) {
    return (
      <div className="bg-slate-50 min-h-screen py-16 px-4">
        <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center space-y-6">
          <div className="bg-green-50 p-4 rounded-full w-fit mx-auto text-green-700">
            <ShoppingCart className="h-10 w-10" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Your Cart is Empty</h2>
          <p className="text-slate-500 text-sm">
            Explore fresh agricultural products directly from local farmers and fill up your cart.
          </p>
          <Link
            to="/shop"
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-xl transition-colors shadow block"
          >
            Explore Fresh Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-slate-900 mb-8 border-b border-slate-100 pb-4">
          Shopping Cart ({cartItems.length} Products)
        </h1>

        {errorMsg && (
          <div className="bg-red-50 text-red-700 border border-red-200 p-4 rounded-xl text-sm font-semibold mb-6 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Cart Items List */}
          <div className="lg:col-span-2 space-y-6">
            {Object.entries(itemsByFarmer).map(([farmerId, farmerItems]: [string, any[]]) => (
              <div key={farmerId} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
                {/* Farmer Group Header */}
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[10px] text-green-700 font-black tracking-widest uppercase block">PRODUCER</span>
                    <h3 className="font-extrabold text-slate-800 text-base">{farmerItems[0].farmerName}</h3>
                  </div>
                  <span className="text-xs bg-slate-50 border border-slate-200 text-slate-500 font-semibold py-1 px-2.5 rounded-lg">
                    Local Shipping Charge: ₹40.00
                  </span>
                </div>

                {/* Items */}
                <div className="divide-y divide-slate-100">
                  {farmerItems.map((item) => (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row items-center gap-4 justify-between">
                      {/* Image and Meta */}
                      <div className="flex items-center gap-4 w-full sm:w-auto">
                        <img
                          src={item.imageUrl || 'https://images.unsplash.com/photo-1543083503-0c40dacd1f72?auto=format&fit=crop&w=150&q=80'}
                          alt={item.name}
                          className="h-16 w-16 object-cover rounded-xl border border-slate-100 shrink-0"
                        />
                        <div className="space-y-1">
                          <h4 className="font-extrabold text-slate-800 text-base">
                            <Link to={`/product/${item.id}`} className="hover:text-green-700">{item.name}</Link>
                          </h4>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-green-700 font-bold">₹{item.price.toFixed(2)}</span>
                            <span className="text-slate-400">/ {item.unit}</span>
                            {item.organic && (
                              <span className="bg-green-50 text-green-700 font-bold px-1.5 py-0.5 rounded text-[9px] uppercase">
                                Organic
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Controls and Subtotal */}
                      <div className="flex items-center justify-between w-full sm:w-auto gap-6 mt-4 sm:mt-0">
                        {/* Quantity selector */}
                        <div className="flex items-center border border-slate-200 rounded-full py-1 px-2 bg-white">
                          <button
                            onClick={() => handleQtyChange(item.id, item.quantity, -1)}
                            className="p-1 rounded-full text-slate-500 hover:text-green-600 hover:bg-slate-50"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="font-bold text-slate-800 text-xs w-12 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleQtyChange(item.id, item.quantity, 1)}
                            className="p-1 rounded-full text-slate-500 hover:text-green-600 hover:bg-slate-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Subtotal */}
                        <div className="text-right w-20">
                          <span className="font-bold text-slate-800">₹{(item.price * item.quantity).toFixed(2)}</span>
                        </div>

                        {/* Remove */}
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove item"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </div>

                    </div>
                  ))}
                </div>
              </div>
            ))}

            <button
              onClick={clearCart}
              className="text-red-500 hover:text-red-600 font-bold text-sm"
            >
              Clear Shopping Cart
            </button>
          </div>

          {/* Totals Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6 sticky top-24">
              <h3 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-3">Bill Details</h3>
              
              <div className="space-y-3 text-sm text-slate-600">
                <div className="flex justify-between items-center">
                  <span>Cart Subtotal</span>
                  <span className="font-bold text-slate-800">₹{cartSubtotal.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between items-start">
                  <div>
                    <span>Delivery Fees</span>
                    <span className="text-[10px] text-slate-400 block">₹40 per farm order (x{farmerCount})</span>
                  </div>
                  <span className="font-bold text-slate-800">₹{deliveryCharge.toFixed(2)}</span>
                </div>

                <div className="border-t border-slate-100 pt-4 flex justify-between items-center text-base">
                  <span className="font-bold text-slate-800">To Pay</span>
                  <span className="text-2xl font-black text-green-700">₹{overallTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={handleCheckout}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 rounded-xl transition-colors shadow flex items-center justify-center gap-2 text-sm"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
export default Cart;
