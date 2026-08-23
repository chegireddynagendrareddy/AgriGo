import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { Layout, Plus, Edit, Trash, Check, X, ShieldAlert, ShoppingBag, DollarSign, List, Truck, Phone, MapPin, Eye } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  stock_quantity: number;
  minimum_order_quantity: number;
  organic: boolean;
  harvest_date: string;
  status: string;
  image_url: string;
  category_id: string;
}

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
  total: number;
}

interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  shipping_address: any;
  created_at: string;
  items: OrderItem[];
  customer?: {
    full_name: string;
    phone: string;
    email: string;
  };
}

interface Category {
  id: string;
  name: string;
}

export const FarmerDashboard: React.FC = () => {
  const { user, farmerProfile } = useAuth();

  const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals & form states
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showEditProductModal, setShowEditProductModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    unit: 'kg',
    stockQuantity: '',
    minOrderQty: '1',
    organic: false,
    harvestDate: new Date().toISOString().split('T')[0],
    status: 'active',
    categoryId: '',
    imageUrl: ''
  });

  // Rejection modal
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedOrderIdForReject, setSelectedOrderIdForReject] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchFarmerData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Fetch categories
      const { data: catData } = await supabase.from('categories').select('*');
      if (catData) {
        setCategories(catData as Category[]);
        setProductForm(prev => ({ ...prev, categoryId: catData[0]?.id || '' }));
      }

      // 2. Fetch products
      const { data: prodData } = await supabase
        .from('products')
        .select('*')
        .eq('farmer_id', user.id);
      if (prodData) setProducts(prodData as Product[]);

      // 3. Fetch orders containing this farmer's products
      const { data: ordData } = await supabase
        .from('orders')
        .select('*, customer:customer_id(full_name, phone, email)')
        .eq('farmer_id', user.id)
        .order('created_at', { ascending: false });

      if (ordData) {
        const ordersWithItems = await Promise.all(ordData.map(async (order: any) => {
          const { data: items } = await supabase
            .from('order_items')
            .select('*')
            .eq('order_id', order.id);
          return { ...order, items: items || [] };
        }));
        setOrders(ordersWithItems as Order[]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmerData();
  }, [user]);

  const handleOpenEditProduct = (prod: Product) => {
    setSelectedProduct(prod);
    setProductForm({
      name: prod.name,
      description: prod.description,
      price: prod.price.toString(),
      unit: prod.unit,
      stockQuantity: prod.stock_quantity.toString(),
      minOrderQty: prod.minimum_order_quantity.toString(),
      organic: prod.organic,
      harvestDate: prod.harvest_date || new Date().toISOString().split('T')[0],
      status: prod.status,
      categoryId: prod.category_id,
      imageUrl: prod.image_url
    });
    setShowEditProductModal(true);
  };

  // Helper to fallback to standard Unsplash image urls based on categories
  const getCategoryFallbackImage = (catId: string) => {
    const matched = categories.find(c => c.id === catId);
    if (!matched) return 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&q=80';
    
    switch (matched.name) {
      case 'Vegetables': return 'https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=500&q=80';
      case 'Fruits': return 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=500&q=80';
      case 'Grains': return 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80';
      case 'Pulses': return 'https://images.unsplash.com/photo-1547050605-2f228e965bd4?auto=format&fit=crop&w=500&q=80';
      case 'Spices': return 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=500&q=80';
      case 'Dairy Products': return 'https://images.unsplash.com/photo-1627914842512-42a176846985?auto=format&fit=crop&w=500&q=80';
      default: return 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=500&q=80';
    }
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const imgUrl = productForm.imageUrl.trim() || getCategoryFallbackImage(productForm.categoryId);

    try {
      const { error } = await supabase
        .from('products')
        .insert({
          farmer_id: user.id,
          category_id: productForm.categoryId,
          name: productForm.name,
          description: productForm.description,
          price: Number(productForm.price),
          unit: productForm.unit,
          stock_quantity: Number(productForm.stockQuantity),
          minimum_order_quantity: Number(productForm.minOrderQty),
          organic: productForm.organic,
          harvest_date: productForm.harvestDate || null,
          status: productForm.status,
          image_url: imgUrl
        });

      if (error) throw error;
      setShowAddProductModal(false);
      fetchFarmerData();
    } catch (e: any) {
      alert(e.message || 'Failed to add product.');
    }
  };

  const handleEditProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const imgUrl = productForm.imageUrl.trim() || getCategoryFallbackImage(productForm.categoryId);

    try {
      const { error } = await supabase
        .from('products')
        .update({
          category_id: productForm.categoryId,
          name: productForm.name,
          description: productForm.description,
          price: Number(productForm.price),
          unit: productForm.unit,
          stock_quantity: Number(productForm.stockQuantity),
          minimum_order_quantity: Number(productForm.minOrderQty),
          organic: productForm.organic,
          harvest_date: productForm.harvestDate || null,
          status: productForm.status,
          image_url: imgUrl
        })
        .eq('id', selectedProduct.id);

      if (error) throw error;
      setShowEditProductModal(false);
      fetchFarmerData();
    } catch (e: any) {
      alert(e.message || 'Failed to edit product.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm('Are you sure you want to delete this listing?')) {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) alert(error.message);
      else setProducts(products.filter(p => p.id !== id));
    }
  };

  // Farmer Order Actions (Calls Secure Backend)
  const handleUpdateOrderStatus = async (orderId: string, status: string, reason?: string) => {
    try {
      const payload: any = { orderId, status, userId: user?.id };
      if (reason) payload.rejectionReason = reason;

      const res = await fetch('http://localhost:5000/api/orders/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      alert(data.message);
      fetchFarmerData(); // reload
    } catch (e: any) {
      console.error(e);
      alert(e.message || 'Failed to update order status.');
    }
  };

  const handleOpenReject = (orderId: string) => {
    setSelectedOrderIdForReject(orderId);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedOrderIdForReject || !rejectionReason.trim()) {
      alert('Please specify a rejection reason.');
      return;
    }
    setShowRejectModal(false);
    await handleUpdateOrderStatus(selectedOrderIdForReject, 'rejected', rejectionReason);
  };

  // Farmer Analytics computations
  const totalSales = orders
    .filter(o => o.order_status === 'delivered' || o.payment_status === 'paid')
    .reduce((sum, o) => sum + Number(o.total_amount), 0);
  
  const pendingOrders = orders.filter(o => o.order_status === 'pending').length;
  const acceptedOrders = orders.filter(o => o.order_status === 'accepted' || o.order_status === 'processing' || o.order_status === 'shipped' || o.order_status === 'out_for_delivery').length;

  const isApproved = farmerProfile?.verification_status === 'approved';

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Verification Alert Banner */}
        {!isApproved && (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-5 rounded-2xl flex gap-4 items-start mb-8 shadow-sm">
            <ShieldAlert className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm text-amber-800">
              <span className="font-extrabold uppercase tracking-wide block">Account Verification Pending</span>
              <p>Your farm registration is currently under review by our administration team. You can pre-configure products, but they will not be published in the public shop catalog until your account is marked as <strong>Approved</strong>.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Farmer Sidebar Menu */}
          <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm shrink-0 h-fit space-y-6">
            <div>
              <span className="text-[10px] text-green-700 font-black tracking-widest uppercase block">FARM PARTNER</span>
              <h3 className="font-extrabold text-slate-800 text-lg leading-tight">{farmerProfile?.farm_name}</h3>
              <p className="text-xs text-slate-400 mt-1">{farmerProfile?.location}, {farmerProfile?.district}</p>
            </div>

            <nav className="flex flex-col gap-1.5 pt-4 border-t border-slate-100">
              <button
                onClick={() => setActiveTab('products')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'products' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <List className="h-4.5 w-4.5" />
                <span>My Products ({products.length})</span>
              </button>
              
              <button
                onClick={() => setActiveTab('orders')}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'orders' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ShoppingBag className="h-4.5 w-4.5" />
                <span>Manage Orders ({orders.length})</span>
              </button>
            </nav>
          </div>

          {/* Main Panel */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Quick Analytics Counters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="bg-green-100 text-green-700 p-3 rounded-full"><DollarSign className="h-6 w-6" /></div>
                <div>
                  <span className="text-slate-450 text-[10px] font-bold block uppercase">Total Sales</span>
                  <span className="text-2xl font-black text-slate-800">₹{totalSales.toFixed(2)}</span>
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="bg-amber-100 text-amber-700 p-3 rounded-full"><ShoppingBag className="h-6 w-6" /></div>
                <div>
                  <span className="text-slate-450 text-[10px] font-bold block uppercase">Pending Orders</span>
                  <span className="text-2xl font-black text-slate-800">{pendingOrders}</span>
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="bg-blue-100 text-blue-700 p-3 rounded-full"><Truck className="h-6 w-6" /></div>
                <div>
                  <span className="text-slate-450 text-[10px] font-bold block uppercase">Active Orders</span>
                  <span className="text-2xl font-black text-slate-800">{acceptedOrders}</span>
                </div>
              </div>
            </div>

            {/* Tab: Products */}
            {activeTab === 'products' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                  <h2 className="text-2xl font-black text-slate-800">My Listings</h2>
                  <button
                    onClick={() => {
                      setProductForm({
                        name: '',
                        description: '',
                        price: '',
                        unit: 'kg',
                        stockQuantity: '',
                        minOrderQty: '1',
                        organic: false,
                        harvestDate: new Date().toISOString().split('T')[0],
                        status: 'active',
                        categoryId: categories[0]?.id || '',
                        imageUrl: ''
                      });
                      setShowAddProductModal(true);
                    }}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-1.5 shadow"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Product</span>
                  </button>
                </div>

                {products.length === 0 ? (
                  <div className="text-center py-16 text-slate-400">
                    No products added yet. Click Add Product to start listing your crops.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {products.map((prod) => (
                      <div key={prod.id} className="border border-slate-200 rounded-3xl p-4 flex gap-4 items-center">
                        <img
                          src={prod.image_url || 'https://images.unsplash.com/photo-1543083503-0c40dacd1f72?auto=format&fit=crop&w=150&q=80'}
                          alt={prod.name}
                          className="h-16 w-16 object-cover rounded-2xl shrink-0 border border-slate-100"
                        />
                        <div className="flex-grow min-w-0 space-y-1">
                          <div className="flex justify-between items-start gap-2">
                            <h4 className="font-extrabold text-slate-800 text-base truncate">{prod.name}</h4>
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                              prod.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {prod.status.toUpperCase()}
                            </span>
                          </div>
                          
                          <div className="text-xs text-slate-500">
                            Price: <strong className="text-green-700">₹{Number(prod.price).toFixed(2)}</strong> / {prod.unit}
                          </div>
                          <div className="text-xs text-slate-500">
                            Available: <strong>{prod.stock_quantity} {prod.unit}</strong>
                          </div>

                          <div className="flex gap-4 border-t border-slate-100 pt-2 mt-2 text-xs font-bold">
                            <button
                              onClick={() => handleOpenEditProduct(prod)}
                              className="text-slate-550 hover:text-green-700 flex items-center gap-1"
                            >
                              <Edit className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(prod.id)}
                              className="text-slate-550 hover:text-red-600 flex items-center gap-1"
                            >
                              <Trash className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Orders */}
            {activeTab === 'orders' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-4">Order Management</h2>
                
                {orders.length === 0 ? (
                  <div className="text-center py-16 text-slate-400">
                    No orders received yet for your crops.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {orders.map((order) => (
                      <div key={order.id} className="border border-slate-200 rounded-3xl p-5 space-y-4">
                        
                        {/* Order Header */}
                        <div className="flex flex-wrap justify-between items-center gap-4 border-b border-slate-100 pb-3 text-xs">
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 font-bold block uppercase">ORDER ID</span>
                            <span className="font-mono text-slate-850 font-bold">{order.order_number}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block uppercase font-mono">Date</span>
                            <span>{new Date(order.created_at).toLocaleDateString()}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block uppercase">Customer</span>
                            <span className="font-bold text-slate-700">{order.customer?.full_name}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block uppercase font-mono">Payment</span>
                            <span className={`font-bold uppercase ${order.payment_status === 'paid' ? 'text-green-700' : 'text-slate-500'}`}>
                              {order.payment_method} ({order.payment_status})
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block uppercase">Status</span>
                            <span className="font-bold uppercase text-green-700">{order.order_status}</span>
                          </div>
                        </div>

                        {/* Customer Address Details */}
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs space-y-2">
                          <h4 className="font-bold text-slate-500 uppercase tracking-wide">Shipping Logistics details</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5 text-slate-400" />
                              <span>{order.customer?.phone}</span>
                            </div>
                            <div className="flex items-start gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-slate-400 mt-0.5" />
                              <span>
                                {order.shipping_address.address}, {order.shipping_address.city}, {order.shipping_address.district}, {order.shipping_address.state} - {order.shipping_address.pincode}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Line Items */}
                        <table className="w-full text-xs text-slate-650 text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                              <th className="py-2">Item</th>
                              <th className="py-2 text-center">Qty</th>
                              <th className="py-2 text-right">Price</th>
                              <th className="py-2 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {order.items.map(item => (
                              <tr key={item.id} className="border-b border-slate-50 last:border-b-0">
                                <td className="py-2 font-bold text-slate-800">{item.product_name}</td>
                                <td className="py-2 text-center">{item.quantity}</td>
                                <td className="py-2 text-right">₹{Number(item.price).toFixed(2)}</td>
                                <td className="py-2 text-right font-bold text-slate-800">₹{Number(item.total).toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {/* Action buttons */}
                        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                          {order.order_status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, 'accepted')}
                                className="bg-green-600 hover:bg-green-700 text-white font-bold py-1.5 px-4 rounded-xl text-xs flex items-center gap-1 shadow-sm"
                              >
                                <Check className="h-4 w-4" />
                                <span>Accept Order</span>
                              </button>
                              <button
                                onClick={() => handleOpenReject(order.id)}
                                className="border border-slate-300 hover:bg-slate-55 text-slate-700 font-bold py-1.5 px-4 rounded-xl text-xs flex items-center gap-1"
                              >
                                <X className="h-4 w-4" />
                                <span>Reject Order</span>
                              </button>
                            </>
                          )}

                          {order.order_status === 'accepted' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'processing')}
                              className="bg-green-600 hover:bg-green-700 text-white font-bold py-1.5 px-4 rounded-xl text-xs flex items-center gap-1 shadow-sm"
                            >
                              <span>Start Processing</span>
                            </button>
                          )}

                          {order.order_status === 'processing' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'shipped')}
                              className="bg-green-600 hover:bg-green-700 text-white font-bold py-1.5 px-4 rounded-xl text-xs flex items-center gap-1 shadow-sm"
                            >
                              <span>Mark as Shipped</span>
                            </button>
                          )}

                          {order.order_status === 'shipped' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'out_for_delivery')}
                              className="bg-green-600 hover:bg-green-700 text-white font-bold py-1.5 px-4 rounded-xl text-xs flex items-center gap-1 shadow-sm"
                            >
                              <span>Out for Delivery</span>
                            </button>
                          )}

                          {order.order_status === 'out_for_delivery' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'delivered')}
                              className="bg-green-600 hover:bg-green-700 text-white font-bold py-1.5 px-4 rounded-xl text-xs flex items-center gap-1 shadow-sm"
                            >
                              <span>Mark Delivered</span>
                            </button>
                          )}
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Add / Edit Product Modals */}
      {(showAddProductModal || showEditProductModal) && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl border border-slate-100 space-y-6 my-8 animate-in fade-in zoom-in duration-200">
            <h3 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">
              {showAddProductModal ? 'Add Farm Listing' : 'Edit Farm Listing'}
            </h3>

            <form onSubmit={showAddProductModal ? handleAddProductSubmit : handleEditProductSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="name" className="text-xs font-bold text-slate-500 uppercase">Product Name *</label>
                  <input
                    type="text"
                    id="name"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="e.g. Tomatoes"
                    className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="categoryId" className="text-xs font-bold text-slate-500 uppercase">Category *</label>
                  <select
                    id="categoryId"
                    value={productForm.categoryId}
                    onChange={e => setProductForm({ ...productForm, categoryId: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600 bg-white"
                    required
                  >
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="description" className="text-xs font-bold text-slate-500 uppercase">Description</label>
                <textarea
                  id="description"
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Describe farm details, freshness, growing style..."
                  className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label htmlFor="price" className="text-xs font-bold text-slate-500 uppercase">Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    id="price"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    placeholder="45"
                    className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="unit" className="text-xs font-bold text-slate-500 uppercase">Selling Unit *</label>
                  <input
                    type="text"
                    id="unit"
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    placeholder="kg"
                    className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="stockQuantity" className="text-xs font-bold text-slate-500 uppercase">Stock Qty *</label>
                  <input
                    type="number"
                    step="0.01"
                    id="stockQuantity"
                    value={productForm.stockQuantity}
                    onChange={(e) => setProductForm({ ...productForm, stockQuantity: e.target.value })}
                    placeholder="120"
                    className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label htmlFor="minOrderQty" className="text-xs font-bold text-slate-500 uppercase">Min Order Qty *</label>
                  <input
                    type="number"
                    step="0.01"
                    id="minOrderQty"
                    value={productForm.minOrderQty}
                    onChange={(e) => setProductForm({ ...productForm, minOrderQty: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="harvestDate" className="text-xs font-bold text-slate-500 uppercase">Harvest Date</label>
                  <input
                    type="date"
                    id="harvestDate"
                    value={productForm.harvestDate}
                    onChange={(e) => setProductForm({ ...productForm, harvestDate: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="status" className="text-xs font-bold text-slate-500 uppercase">Listing Status *</label>
                  <select
                    id="status"
                    value={productForm.status}
                    onChange={(e) => setProductForm({ ...productForm, status: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600 bg-white"
                    required
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="imageUrl" className="text-xs font-bold text-slate-500 uppercase">Product Image URL</label>
                <input
                  type="text"
                  id="imageUrl"
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                  placeholder="Paste URL or leave blank for category default"
                  className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="organic"
                  checked={productForm.organic}
                  onChange={(e) => setProductForm({ ...productForm, organic: e.target.checked })}
                  className="h-4.5 w-4.5 text-green-600 border-slate-300 rounded focus:ring-green-500 cursor-pointer"
                />
                <label htmlFor="organic" className="text-sm font-semibold text-slate-700 cursor-pointer">
                  This product is 100% Organic certified
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-105">
                <button
                  type="button"
                  onClick={() => { setShowAddProductModal(false); setShowEditProductModal(false); }}
                  className="w-full border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl text-sm transition-colors shadow-md"
                >
                  Save Listing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Order Reason Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in duration-200">
            <h3 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">Reject Order Request</h3>
            
            <div className="space-y-1.5">
              <label htmlFor="rejectionReason" className="text-xs font-bold text-slate-500 uppercase">Reason for Rejection *</label>
              <textarea
                id="rejectionReason"
                rows={3}
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                placeholder="e.g. Stock spoiled, transport issues, insufficient quantities available..."
                className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600 resize-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="w-full border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                className="w-full bg-red-650 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-sm transition-colors shadow-md"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
export default FarmerDashboard;
