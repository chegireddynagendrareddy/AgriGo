import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { supabase } from '../supabaseClient';
import { MapPin, ShoppingBag, CreditCard, ChevronRight, CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';

interface SavedAddress {
  id: string;
  full_name: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
}

export const Checkout: React.FC = () => {
  const { user } = useAuth();
  const { cartItems, cartSubtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  
  // New address form fields
  const [addressForm, setAddressForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    saveAddress: true
  });

  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'online'>('COD');
  
  // Checkout process states
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [createdOrderNumbers, setCreatedOrderNumbers] = useState<string[]>([]);
  
  // Mock payment simulation
  const [showMockPaymentModal, setShowMockPaymentModal] = useState(false);
  const [mockPaymentData, setMockPaymentData] = useState<any>(null);

  // Group items by farmer for fee calculations
  const itemsByFarmer = cartItems.reduce((acc: { [key: string]: any[] }, item) => {
    if (!acc[item.farmerId]) acc[item.farmerId] = [];
    acc[item.farmerId].push(item);
    return acc;
  }, {});

  const farmerCount = Object.keys(itemsByFarmer).length;
  const deliveryCharge = farmerCount * 40;
  const overallTotal = cartSubtotal + deliveryCharge;

  const fetchAddresses = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('customer_id', user.id);

      if (!error && data && data.length > 0) {
        setSavedAddresses(data as SavedAddress[]);
        setSelectedAddressId(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (cartItems.length === 0 && !orderSuccess) {
      navigate('/cart');
    }
    fetchAddresses();
  }, [user]);

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAddressForm({
      ...addressForm,
      [e.target.id]: e.target.value
    });
  };

  // Helper to compile final shipping address object
  const getSelectedAddress = () => {
    if (selectedAddressId === 'new') {
      return {
        full_name: addressForm.fullName,
        phone: addressForm.phone,
        address: addressForm.address,
        city: addressForm.city,
        district: addressForm.district,
        state: addressForm.state,
        pincode: addressForm.pincode
      };
    } else {
      const saved = savedAddresses.find(a => a.id === selectedAddressId);
      return saved ? {
        full_name: saved.full_name,
        phone: saved.phone,
        address: saved.address,
        city: saved.city,
        district: saved.district,
        state: saved.state,
        pincode: saved.pincode
      } : null;
    }
  };

  const handlePlaceOrder = async () => {
    setErrorMsg(null);
    setLoading(true);

    const shippingAddress = getSelectedAddress();
    if (!shippingAddress || !shippingAddress.full_name || !shippingAddress.phone || !shippingAddress.address || !shippingAddress.city || !shippingAddress.district || !shippingAddress.state || !shippingAddress.pincode) {
      setErrorMsg('Please complete your shipping address details.');
      setLoading(false);
      return;
    }

    try {
      // 1. If 'saveAddress' is checked and this is a new address, save to addresses table
      if (selectedAddressId === 'new' && addressForm.saveAddress && user) {
        await supabase.from('addresses').insert({
          customer_id: user.id,
          full_name: addressForm.fullName,
          phone: addressForm.phone,
          address: addressForm.address,
          city: addressForm.city,
          district: addressForm.district,
          state: addressForm.state,
          pincode: addressForm.pincode
        });
      }

      // 2. Submit checkout request to backend API
      const checkoutPayload = {
        customerId: user?.id,
        shippingAddress,
        paymentMethod,
        cartItems: cartItems.map(item => ({
          productId: item.id,
          quantity: item.quantity
        }))
      };

      const response = await fetch('http://localhost:5000/api/orders/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(checkoutPayload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Server rejected checkout process.');
      }

      // 3. Handle response based on payment method
      if (paymentMethod === 'COD') {
        setCreatedOrderNumbers(data.orders);
        setOrderSuccess(true);
        clearCart();
        confetti({ particleCount: 150, spread: 80 });
      } else {
        // Online Payment Flow
        if (data.paymentMethod === 'online') {
          // Open Razorpay Checkout (if credentials are set and SDK is loaded)
          const options = {
            key: data.key,
            amount: data.amount,
            currency: data.currency,
            name: "AgriGo Marketplace",
            description: "Farm Fresh Agricultural Products",
            order_id: data.razorpayOrderId,
            handler: async (paymentResponse: any) => {
              // Trigger signature verification on backend
              setLoading(true);
              const verifyResponse = await fetch('http://localhost:5000/api/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_order_id: paymentResponse.razorpay_order_id,
                  razorpay_payment_id: paymentResponse.razorpay_payment_id,
                  razorpay_signature: paymentResponse.razorpay_signature
                })
              });
              const verifyData = await verifyResponse.json();
              if (verifyResponse.ok) {
                setCreatedOrderNumbers(data.orders.map((o: any) => o.number));
                setOrderSuccess(true);
                clearCart();
                confetti({ particleCount: 150, spread: 80 });
              } else {
                setErrorMsg(verifyData.error || 'Payment signature verification failed.');
              }
              setLoading(false);
            },
            prefill: {
              name: shippingAddress.full_name,
              contact: shippingAddress.phone,
              email: user?.email || ''
            },
            theme: { color: "#16a34a" }
          };

          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        } else {
          // Mock Payment Sandbox mode
          setMockPaymentData(data);
          setShowMockPaymentModal(true);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'An error occurred during placing the order.');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatePayment = async (success: boolean) => {
    setShowMockPaymentModal(false);
    setLoading(true);
    setErrorMsg(null);

    if (success) {
      try {
        const verifyResponse = await fetch('http://localhost:5000/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: mockPaymentData.razorpayOrderId,
            razorpay_payment_id: `pay_mock_${Date.now()}`,
            isMock: true
          })
        });

        const verifyData = await verifyResponse.json();
        if (verifyResponse.ok) {
          setCreatedOrderNumbers(mockPaymentData.orders.map((o: any) => o.number));
          setOrderSuccess(true);
          clearCart();
          confetti({ particleCount: 150, spread: 80 });
        } else {
          setErrorMsg(verifyData.error || 'Mock Payment verification rejected by server.');
        }
      } catch (e: any) {
        setErrorMsg(e.message);
      } finally {
        setLoading(false);
      }
    } else {
      setErrorMsg('Payment Simulation Cancelled / Failed.');
      setLoading(false);
    }
  };

  if (orderSuccess) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center py-16 px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center space-y-6">
          <div className="bg-green-100 text-green-700 p-4 rounded-full w-fit mx-auto">
            <CheckCircle2 className="h-12 w-12" />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900">Order Confirmed!</h2>
          <p className="text-slate-600 text-sm leading-relaxed">
            Thank you for purchasing. Your agricultural order has been sent to the respective farm producers for processing.
          </p>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
            <span className="font-bold text-slate-700 text-xs uppercase block tracking-wider">AgriGo Order ID(s)</span>
            <div className="flex flex-col gap-1.5">
              {createdOrderNumbers.map((num) => (
                <span key={num} className="font-mono text-green-700 font-bold bg-green-50 px-3 py-1 rounded border border-green-200 w-fit mx-auto text-sm">
                  {num}
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={() => navigate('/customer/dashboard')}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-colors shadow"
          >
            Track in My Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Navigation Breadcrumbs */}
        <div className="flex items-center gap-2 mb-8 text-sm font-semibold">
          <button onClick={() => navigate('/cart')} className="text-slate-500 hover:text-green-700 flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" />
            <span>Cart</span>
          </button>
          <ChevronRight className="h-4 w-4 text-slate-300" />
          <span className="text-green-600">Checkout Checkout</span>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-700 border border-red-200 p-4 rounded-xl text-sm font-semibold mb-6">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Checkout Steps */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Step 1: Shipping Address */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <div className="bg-green-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">1</div>
                <h3 className="font-extrabold text-slate-800 text-lg">Delivery Address</h3>
              </div>

              {/* Saved Address Selection */}
              {savedAddresses.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase">Saved Addresses</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {savedAddresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`border rounded-2xl p-4 flex gap-3 cursor-pointer hover:border-green-600 transition-colors ${
                          selectedAddressId === addr.id ? 'border-green-600 bg-green-50/20' : 'border-slate-200'
                        }`}
                      >
                        <input
                          type="radio"
                          name="selectedAddress"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="h-4 w-4 mt-0.5 accent-green-600"
                        />
                        <div className="text-xs space-y-1">
                          <span className="font-bold text-slate-800 text-sm block">{addr.full_name}</span>
                          <span className="text-slate-500 block">{addr.phone}</span>
                          <p className="text-slate-500 leading-relaxed">{addr.address}, {addr.city}, {addr.district}, {addr.state} - {addr.pincode}</p>
                        </div>
                      </label>
                    ))}
                    
                    {/* Add New Address Label */}
                    <label
                      className={`border rounded-2xl p-4 flex gap-3 cursor-pointer hover:border-green-600 transition-colors ${
                        selectedAddressId === 'new' ? 'border-green-600 bg-green-50/20' : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="selectedAddress"
                        checked={selectedAddressId === 'new'}
                        onChange={() => setSelectedAddressId('new')}
                        className="h-4 w-4 mt-0.5 accent-green-600"
                      />
                      <div className="text-xs">
                        <span className="font-bold text-slate-800 text-sm block">Enter New Address</span>
                        <span className="text-slate-500 block mt-1">Specify new delivery parameters.</span>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {/* New Address Form */}
              {selectedAddressId === 'new' && (
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label htmlFor="fullName" className="text-xs font-bold text-slate-500 uppercase">Contact Name *</label>
                      <input
                        type="text"
                        id="fullName"
                        value={addressForm.fullName}
                        onChange={handleAddressChange}
                        placeholder="Receiver full name"
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="phone" className="text-xs font-bold text-slate-500 uppercase">Mobile Number *</label>
                      <input
                        type="tel"
                        id="phone"
                        value={addressForm.phone}
                        onChange={handleAddressChange}
                        placeholder="Receiver phone number"
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="address" className="text-xs font-bold text-slate-500 uppercase">Street Address / House No. *</label>
                    <input
                      type="text"
                      id="address"
                      value={addressForm.address}
                      onChange={handleAddressChange}
                      placeholder="Flat, House No, Building, Street, Area"
                      className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label htmlFor="city" className="text-xs font-bold text-slate-500 uppercase">City / Village *</label>
                      <input
                        type="text"
                        id="city"
                        value={addressForm.city}
                        onChange={handleAddressChange}
                        placeholder="Enter City/Village"
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="district" className="text-xs font-bold text-slate-500 uppercase">District *</label>
                      <input
                        type="text"
                        id="district"
                        value={addressForm.district}
                        onChange={handleAddressChange}
                        placeholder="Enter District"
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label htmlFor="state" className="text-xs font-bold text-slate-500 uppercase">State *</label>
                      <input
                        type="text"
                        id="state"
                        value={addressForm.state}
                        onChange={handleAddressChange}
                        placeholder="Enter State"
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="pincode" className="text-xs font-bold text-slate-500 uppercase">Pincode *</label>
                      <input
                        type="text"
                        id="pincode"
                        value={addressForm.pincode}
                        onChange={handleAddressChange}
                        placeholder="6-digit pincode"
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                        required
                      />
                    </div>
                  </div>

                  {user && (
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="checkbox"
                        id="saveAddress"
                        checked={addressForm.saveAddress}
                        onChange={(e) => setAddressForm({ ...addressForm, saveAddress: e.target.checked })}
                        className="h-4 w-4 text-green-600 border-slate-300 rounded focus:ring-green-500 cursor-pointer"
                      />
                      <label htmlFor="saveAddress" className="text-xs font-semibold text-slate-600 cursor-pointer">
                        Save this address to my profile
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Payment Method */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <div className="bg-green-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">2</div>
                <h3 className="font-extrabold text-slate-800 text-lg">Select Payment Method</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Cash on Delivery */}
                <label
                  className={`border rounded-2xl p-5 flex gap-4 cursor-pointer hover:border-green-600 transition-colors ${
                    paymentMethod === 'COD' ? 'border-green-600 bg-green-50/20' : 'border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="h-5 w-5 mt-1 accent-green-600"
                  />
                  <div className="space-y-1">
                    <span className="font-extrabold text-slate-800 text-base block flex items-center gap-1.5">
                      <MapPin className="h-5 w-5 text-green-600" />
                      Cash on Delivery
                    </span>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Pay with cash directly to the farmer/delivery executive when products arrive.
                    </p>
                  </div>
                </label>

                {/* Online Payment */}
                <label
                  className={`border rounded-2xl p-5 flex gap-4 cursor-pointer hover:border-green-600 transition-colors ${
                    paymentMethod === 'online' ? 'border-green-600 bg-green-50/20' : 'border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'online'}
                    onChange={() => setPaymentMethod('online')}
                    className="h-5 w-5 mt-1 accent-green-600"
                  />
                  <div className="space-y-1">
                    <span className="font-extrabold text-slate-800 text-base block flex items-center gap-1.5">
                      <CreditCard className="h-5 w-5 text-green-600" />
                      Online Payment
                    </span>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Pay instantly and securely using Razorpay gateway (UPI, Cards, NetBanking, Wallets).
                    </p>
                  </div>
                </label>
              </div>
            </div>

          </div>

          {/* Checkout Right Side Panel - Bill Review */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6 sticky top-24">
              <h3 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-green-600" />
                <span>Order Review</span>
              </h3>

              {/* Simple grid list */}
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                {cartItems.map((item) => (
                  <div key={item.id} className="py-2 flex justify-between items-center gap-2">
                    <div className="space-y-0.5">
                      <span className="font-bold text-slate-800 block text-sm">{item.name}</span>
                      <span className="text-slate-400 font-medium">Qty: {item.quantity} {item.unit} ({item.farmerName})</span>
                    </div>
                    <span className="font-bold text-slate-700 shrink-0">₹{(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* Fees Summary */}
              <div className="space-y-3 text-sm text-slate-600 border-t border-slate-100 pt-4">
                <div className="flex justify-between items-center">
                  <span>Items Subtotal</span>
                  <span className="font-bold text-slate-800">₹{cartSubtotal.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span>Shipping Fee (x{farmerCount})</span>
                  <span className="font-bold text-slate-800">₹{deliveryCharge.toFixed(2)}</span>
                </div>

                <div className="border-t border-slate-100 pt-4 flex justify-between items-center text-base">
                  <span className="font-extrabold text-slate-850">Grand Total</span>
                  <span className="text-2xl font-black text-green-700">₹{overallTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={loading}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 rounded-xl transition-colors shadow flex items-center justify-center gap-2 text-sm disabled:bg-slate-300 disabled:shadow-none"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <span>Place Order & Pay</span>
                )}
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Mock Payment Simulation Modal */}
      {showMockPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-6 text-center animate-in fade-in zoom-in duration-200">
            <div className="bg-amber-100 text-amber-800 p-4 rounded-full w-fit mx-auto border border-amber-200">
              <AlertTriangle className="h-10 w-10 text-amber-600" />
            </div>
            
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-slate-800">Razorpay Simulation</h3>
              <p className="text-xs text-slate-400 uppercase tracking-widest font-black">Development Sandbox Mode</p>
              <p className="text-sm text-slate-500 leading-relaxed">
                The AgriGo backend has created a mock transaction for <strong>₹{overallTotal.toFixed(2)}</strong>. Please simulate the payment response.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleSimulatePayment(false)}
                className="w-full border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold py-3 rounded-xl text-sm transition-colors"
              >
                Simulate Fail
              </button>
              <button
                onClick={() => handleSimulatePayment(true)}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl text-sm transition-colors shadow-md shadow-green-600/10"
              >
                Simulate Success
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Checkout;
