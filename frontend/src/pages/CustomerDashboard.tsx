import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { supabase } from '../supabaseClient';
import { User, ShoppingBag, MapPin, Heart, Star, Layout, LogOut, CheckCircle2, Truck, Eye, PenTool } from 'lucide-react';

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
  total: number;
  product?: {
    image_url: string;
  }
}

interface Order {
  id: string;
  order_number: string;
  farmer_id: string;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
  shipping_address: any;
  items?: OrderItem[];
  farmer?: {
    farm_name: string;
  };
}

interface Address {
  id: string;
  full_name: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
}

interface WishlistItem {
  id: string;
  product_id: string;
  product: {
    id: string;
    name: string;
    price: number;
    unit: string;
    image_url: string;
    organic: boolean;
    stock_quantity: number;
    farmer: {
      farm_name: string;
    }
  }
}

export const CustomerDashboard: React.FC = () => {
  const { user, profile, signOut } = useAuth();
  const { addToCart } = useCart();

  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'wishlist' | 'profile'>('orders');
  
  // Data states
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Review states
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedItemForReview, setSelectedItemForReview] = useState<{ productId: string; itemId: string; name: string } | null>(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Track detail modal
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);

  // Profile update form
  const [profileForm, setProfileForm] = useState({
    fullName: profile?.full_name || '',
    phone: profile?.phone || '',
    successMsg: null as string | null
  });

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Fetch Orders with Items & Farmer Name
      const { data: ordData } = await supabase
        .from('orders')
        .select('*, farmer:farmer_id(farm_name)')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      if (ordData) {
        // Fetch order items for each order
        const ordersWithItems = await Promise.all(ordData.map(async (order: any) => {
          const { data: items } = await supabase
            .from('order_items')
            .select('*, product:product_id(image_url)')
            .eq('order_id', order.id);
          return {
            ...order,
            items: items || []
          };
        }));
        setOrders(ordersWithItems as Order[]);
      }

      // 2. Fetch Saved Addresses
      const { data: addrData } = await supabase
        .from('addresses')
        .select('*')
        .eq('customer_id', user.id);
      if (addrData) setAddresses(addrData as Address[]);

      // 3. Fetch Wishlist Items
      const { data: wishData } = await supabase
        .from('wishlist')
        .select('*, product:product_id(*, farmer:farmer_id(farm_name))')
        .eq('customer_id', user.id);
      if (wishData) setWishlist(wishData as unknown as WishlistItem[]);

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Sync profile details if they load slowly
  useEffect(() => {
    if (profile) {
      setProfileForm({
        fullName: profile.full_name,
        phone: profile.phone,
        successMsg: null
      });
    }
  }, [profile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: profileForm.fullName,
          phone: profileForm.phone
        })
        .eq('id', user.id);

      if (error) throw error;
      setProfileForm(prev => ({ ...prev, successMsg: 'Profile updated successfully!' }));
      setTimeout(() => setProfileForm(prev => ({ ...prev, successMsg: null })), 3000);
    } catch (e: any) {
      alert(e.message || 'Profile update failed.');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (confirm('Are you sure you want to delete this address?')) {
      await supabase.from('addresses').delete().eq('id', id);
      setAddresses(addresses.filter(a => a.id !== id));
    }
  };

  const handleRemoveWishlist = async (id: string) => {
    await supabase.from('wishlist').delete().eq('id', id);
    setWishlist(wishlist.filter(w => w.id !== id));
  };

  const handleMoveWishToCart = async (item: WishlistItem) => {
    const res = await addToCart(item.product, Number(item.product.minimum_order_quantity || 1));
    if (res.success) {
      await handleRemoveWishlist(item.id);
    }
    alert(res.message);
  };

  const handleOpenReview = (productId: string, itemId: string, name: string) => {
    setSelectedItemForReview({ productId, itemId, name });
    setReviewForm({ rating: 5, comment: '' });
    setReviewError(null);
    setShowReviewModal(true);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedItemForReview) return;
    setReviewError(null);

    try {
      const { error } = await supabase
        .from('reviews')
        .insert({
          product_id: selectedItemForReview.productId,
          customer_id: user.id,
          order_item_id: selectedItemForReview.itemId,
          rating: reviewForm.rating,
          review: reviewForm.comment
        });

      if (error) {
        throw error;
      }

      setShowReviewModal(false);
      alert('Thank you! Your review has been submitted.');
      fetchData(); // reload orders to hide review button
    } catch (err: any) {
      console.error(err);
      setReviewError(err.message || 'Verification failed. Database rejected review request.');
    }
  };

  const getOrderStatusStep = (status: string) => {
    const steps = ['pending', 'accepted', 'processing', 'shipped', 'out_for_delivery', 'delivered'];
    return steps.indexOf(status);
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar controls */}
          <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm shrink-0 h-fit space-y-6">
            <div className="flex items-center gap-3">
              <div className="bg-green-600 p-3 rounded-2xl text-white">
                <Layout className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Customer</span>
                <h3 className="font-extrabold text-slate-800 text-lg leading-tight">{profile?.full_name}</h3>
              </div>
            </div>

            <nav className="flex flex-col gap-1.5 pt-4 border-t border-slate-100">
              <button
                onClick={() => setActiveTab('orders')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'orders' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ShoppingBag className="h-4.5 w-4.5" />
                <span>My Orders</span>
              </button>
              
              <button
                onClick={() => setActiveTab('addresses')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'addresses' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <MapPin className="h-4.5 w-4.5" />
                <span>Saved Addresses</span>
              </button>

              <button
                onClick={() => setActiveTab('wishlist')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'wishlist' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Heart className="h-4.5 w-4.5" />
                <span>Wishlist</span>
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'profile' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <User className="h-4.5 w-4.5" />
                <span>Profile Settings</span>
              </button>

              <button
                onClick={signOut}
                className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors text-left mt-6 border-t border-slate-100 pt-6"
              >
                <LogOut className="h-4.5 w-4.5" />
                <span>Logout</span>
              </button>
            </nav>
          </div>

          {/* Main Dashboard Panel */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Orders Tab */}
            {activeTab === 'orders' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">My Orders</h2>
                
                {loading ? (
                  <div className="animate-pulse space-y-4 py-6">
                    <div className="h-10 bg-slate-100 rounded w-full" />
                    <div className="h-20 bg-slate-100 rounded w-full" />
                  </div>
                ) : orders.length === 0 ? (
                  <div className="text-center py-16 space-y-3">
                    <p className="text-slate-500 font-bold text-lg">No Orders Placed Yet</p>
                    <p className="text-slate-400 text-sm">Explore fresh agricultural harvests directly from regional farmers.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {orders.map((order) => (
                      <div key={order.id} className="border border-slate-200 rounded-3xl p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 font-black uppercase">ORDER NUMBER</span>
                            <span className="font-mono text-slate-800 font-bold text-sm block">{order.order_number}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-black uppercase">ORDER DATE</span>
                            <span className="text-slate-600 block">{new Date(order.created_at).toLocaleDateString()}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-black uppercase">FARM</span>
                            <span className="text-slate-800 font-bold block">{order.farmer?.farm_name}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-black uppercase">TOTAL AMOUNT</span>
                            <span className="text-green-700 font-black text-sm block">₹{Number(order.total_amount).toFixed(2)}</span>
                          </div>
                        </div>

                        {/* Order Items list */}
                        <div className="space-y-3">
                          {order.items?.map((item) => (
                            <div key={item.id} className="flex justify-between items-center text-xs">
                              <div className="flex items-center gap-3">
                                <img
                                  src={item.product?.image_url || 'https://images.unsplash.com/photo-1543083503-0c40dacd1f72?auto=format&fit=crop&w=100&q=80'}
                                  alt={item.product_name}
                                  className="h-10 w-10 object-cover rounded-lg border border-slate-100 shrink-0"
                                />
                                <div>
                                  <span className="font-bold text-slate-800 text-sm block">{item.product_name}</span>
                                  <span className="text-slate-400 font-medium">₹{Number(item.price).toFixed(2)} x {item.quantity}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-bold text-slate-800">₹{Number(item.total).toFixed(2)}</span>
                                {order.order_status === 'delivered' && (
                                  <button
                                    onClick={() => handleOpenReview(item.product_id, item.id, item.product_name)}
                                    className="text-xs text-green-700 font-bold border border-green-200 bg-green-50 px-2.5 py-1 rounded-lg hover:bg-green-100 transition-colors flex items-center gap-1 shrink-0"
                                  >
                                    <PenTool className="h-3 w-3" />
                                    <span>Review</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Status tracking timeline */}
                        {order.order_status !== 'rejected' && order.order_status !== 'cancelled' ? (
                          <div className="pt-4 border-t border-slate-100 space-y-4">
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Delivery Progress</span>
                              <span className="text-xs font-extrabold text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200 uppercase">
                                {order.order_status}
                              </span>
                            </div>

                            {/* Tracking visual timeline */}
                            <div className="flex justify-between items-center relative w-full pt-6 pb-2 text-[10px] sm:text-xs">
                              {/* Horizontal track line */}
                              <div className="absolute top-8 left-0 right-0 h-1 bg-slate-200 z-0 rounded-full" />
                              
                              {/* Active tracking line */}
                              <div 
                                className="absolute top-8 left-0 h-1 bg-green-600 z-0 rounded-full transition-all duration-500"
                                style={{
                                  width: `${(getOrderStatusStep(order.order_status) / 5) * 100}%`
                                }}
                              />

                              {['Placed', 'Accepted', 'Packing', 'Shipped', 'Out', 'Delivered'].map((stepName, idx) => {
                                const currentStep = getOrderStatusStep(order.order_status);
                                const isDone = idx <= currentStep;
                                const isCurrent = idx === currentStep;

                                return (
                                  <div key={stepName} className="flex flex-col items-center z-10 relative space-y-2">
                                    <div 
                                      className={`h-5 w-5 rounded-full flex items-center justify-center border-2 transition-all ${
                                        isDone 
                                          ? 'bg-green-600 border-green-600 text-white' 
                                          : 'bg-white border-slate-350 text-slate-400'
                                      } ${isCurrent ? 'ring-4 ring-green-100 font-bold scale-110' : ''}`}
                                    >
                                      {isDone ? (
                                        <CheckCircle2 className="h-3 w-3 fill-current" />
                                      ) : (
                                        <span className="text-[8px] font-bold">{idx + 1}</span>
                                      )}
                                    </div>
                                    <span className={`font-semibold ${isDone ? 'text-green-700' : 'text-slate-400'} ${isCurrent ? 'font-bold' : ''}`}>
                                      {stepName}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-xs space-y-1 mt-3">
                            <span className="font-extrabold uppercase">Order Rejected or Cancelled</span>
                            {order.rejection_reason && (
                              <p className="font-light">Reason: {order.rejection_reason}</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Addresses Tab */}
            {activeTab === 'addresses' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">Saved Addresses</h2>
                
                {addresses.length === 0 ? (
                  <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-150 text-slate-400">
                    No saved addresses found. Addresses entered during checkout can be saved here.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {addresses.map((addr) => (
                      <div key={addr.id} className="border border-slate-200 rounded-3xl p-5 relative flex flex-col justify-between h-48">
                        <div className="space-y-2 text-xs">
                          <h3 className="font-bold text-slate-800 text-sm">{addr.full_name}</h3>
                          <span className="text-slate-500 block">{addr.phone}</span>
                          <p className="text-slate-500 leading-relaxed">{addr.address}, {addr.city}, {addr.district}, {addr.state} - {addr.pincode}</p>
                        </div>
                        <div className="border-t border-slate-100 pt-3 mt-4 text-right">
                          <button
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="text-red-500 hover:text-red-600 font-bold text-xs"
                          >
                            Delete Address
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Wishlist Tab */}
            {activeTab === 'wishlist' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">Wishlist</h2>
                
                {wishlist.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    No items in wishlist yet. Save items during shopping to view them here.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {wishlist.map((item) => (
                      <div key={item.id} className="border border-slate-200 rounded-3xl p-4 flex gap-4 items-center">
                        <img
                          src={item.product?.image_url || 'https://images.unsplash.com/photo-1543083503-0c40dacd1f72?auto=format&fit=crop&w=100&q=80'}
                          alt={item.product?.name}
                          className="h-16 w-16 object-cover rounded-2xl border border-slate-100 shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <span className="text-[10px] text-green-700 font-black tracking-widest uppercase block">{item.product?.farmer?.farm_name}</span>
                          <h4 className="font-bold text-slate-800 text-sm truncate">{item.product?.name}</h4>
                          <span className="font-black text-green-700 text-sm block">₹{Number(item.product?.price).toFixed(2)} / {item.product?.unit}</span>
                          
                          <div className="flex gap-3 text-xs pt-1 border-t border-slate-100 mt-2">
                            <button
                              onClick={() => handleMoveWishToCart(item)}
                              className="text-green-700 font-bold hover:underline"
                            >
                              Move to Cart
                            </button>
                            <button
                              onClick={() => handleRemoveWishlist(item.id)}
                              className="text-red-500 font-bold hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">Profile Settings</h2>
                
                {profileForm.successMsg && (
                  <div className="bg-green-50 text-green-700 border border-green-200 p-4 rounded-xl text-sm font-semibold">
                    {profileForm.successMsg}
                  </div>
                )}

                <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-md">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase">Email Address</label>
                    <input
                      type="text"
                      value={user?.email || ''}
                      disabled
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 text-slate-400 cursor-not-allowed outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="fullName" className="text-xs font-bold text-slate-500 uppercase">Full Name</label>
                    <input
                      type="text"
                      id="fullName"
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                      placeholder="Enter full name"
                      className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-600"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="phone" className="text-xs font-bold text-slate-500 uppercase">Mobile Number</label>
                    <input
                      type="tel"
                      id="phone"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="Enter phone number"
                      className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-600"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 px-6 rounded-xl transition-colors shadow text-sm"
                  >
                    Save Profile Changes
                  </button>
                </form>
              </div>
            )}

          </div>

        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && selectedItemForReview && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in duration-200">
            <h3 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">Write a Review</h3>
            
            {reviewError && (
              <div className="bg-red-50 text-red-700 border border-red-200 p-4 rounded-xl text-xs font-semibold">
                {reviewError}
              </div>
            )}

            <div className="text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
              <span className="font-bold text-slate-500 uppercase block">Reviewing Product</span>
              <span className="text-slate-850 font-bold text-sm">{selectedItemForReview.name}</span>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              {/* Star selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Product Rating</label>
                <div className="flex gap-2 text-slate-300">
                  {[1, 2, 3, 4, 5].map((stars) => (
                    <button
                      key={stars}
                      type="button"
                      onClick={() => setReviewForm({ ...reviewForm, rating: stars })}
                      className="p-1 rounded-md hover:bg-slate-50 transition-colors"
                    >
                      <Star className={`h-8 w-8 ${stars <= reviewForm.rating ? 'text-amber-500 fill-current' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment */}
              <div className="space-y-1.5">
                <label htmlFor="comment" className="text-xs font-bold text-slate-500 uppercase">Review Text</label>
                <textarea
                  id="comment"
                  rows={4}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Share details of your experience with the crop freshness and delivery..."
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-600 resize-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="w-full border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl text-sm transition-colors shadow-md"
                >
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default CustomerDashboard;
