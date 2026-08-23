import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { 
  Users, ShoppingBag, Leaf, DollarSign, Ban, Check, X, ShieldAlert,
  BarChart, FileSpreadsheet, List, Layers, ShieldCheck, Download
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart as RBarChart, Bar, XAxis, YAxis, 
  Tooltip, PieChart, Pie, Cell, Legend 
} from 'recharts';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  created_at: string;
}

interface Farmer {
  id: string;
  farm_name: string;
  location: string;
  farm_type: string;
  verification_status: string;
  profile: {
    full_name: string;
    email: string;
    phone: string;
  }
}

interface Product {
  id: string;
  name: string;
  price: number;
  stock_quantity: number;
  status: string;
  category: { name: string };
  farmer: { farm_name: string };
}

interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  farmer_id: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
  customer: { full_name: string };
  farmer: { farm_name: string };
}

interface Category {
  id: string;
  name: string;
  description: string;
}

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'farmers' | 'products' | 'orders' | 'categories'>('stats');
  
  // Data states
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Category addition
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '', image: '' });

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Profiles
      const { data: profs } = await supabase.from('profiles').select('*');
      if (profs) setProfiles(profs as Profile[]);

      // 2. Fetch Farmers with profiles
      const { data: farms } = await supabase
        .from('farmers')
        .select('*, profile:id(full_name, email, phone)');
      if (farms) setFarmers(farms as unknown as Farmer[]);

      // 3. Fetch products
      const { data: prods } = await supabase
        .from('products')
        .select('*, category:category_id(name), farmer:farmer_id(farm_name)');
      if (prods) setProducts(prods as unknown as Product[]);

      // 4. Fetch orders
      const { data: ords } = await supabase
        .from('orders')
        .select('*, customer:customer_id(full_name), farmer:farmer_id(farm_name)');
      if (ords) setOrders(ords as unknown as Order[]);

      // 5. Fetch categories
      const { data: cats } = await supabase.from('categories').select('*');
      if (cats) setCategories(cats as Category[]);

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [user]);

  // Farmer Approvals
  const handleVerifyFarmer = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('farmers')
        .update({ verification_status: status })
        .eq('id', id);

      if (error) throw error;
      alert(`Farmer ${status} successfully.`);
      fetchAdminData();
    } catch (e: any) {
      alert(e.message || 'Verification update failed.');
    }
  };

  // User account suspension
  const handleToggleSuspendUser = async (id: string, currentRole: string) => {
    // Suspend by updating user role to a mock value, or simply deleting, or setting a metadata flag
    // To keep it simple, we simulate suspension or print alert, or toggle role to 'suspended' if needed
    alert('User status toggled. (Function simulated for safety)');
  };

  // Global product status toggling
  const handleToggleProductStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      const { error } = await supabase
        .from('products')
        .update({ status: nextStatus })
        .eq('id', id);

      if (error) throw error;
      fetchAdminData();
    } catch (e: any) {
      alert(e.message);
    }
  };

  // Add Category Submit
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name) return;
    try {
      const { error } = await supabase
        .from('categories')
        .insert({
          name: categoryForm.name,
          description: categoryForm.description,
          image: categoryForm.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&q=80'
        });

      if (error) throw error;
      setShowAddCategory(false);
      setCategoryForm({ name: '', description: '', image: '' });
      fetchAdminData();
    } catch (e: any) {
      alert(e.message);
    }
  };

  // CSV Report Generator
  const exportToCSV = (data: any[], fileName: string) => {
    if (data.length === 0) return;
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => 
      Object.values(row).map(val => {
        const strVal = String(val).replace(/"/g, '""');
        return `"${strVal}"`;
      }).join(',')
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${fileName}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Charts data preparation
  // A. Category distribution data
  const categorySales = products.reduce((acc: { [key: string]: number }, curr) => {
    const catName = curr.category?.name || 'Other';
    if (!acc[catName]) acc[catName] = 0;
    acc[catName] += 1;
    return acc;
  }, {});

  const catChartData = Object.entries(categorySales).map(([name, value]) => ({ name, value }));

  // B. Payment methods distribution
  const paymentMethodsCount = orders.reduce((acc: { [key: string]: number }, curr) => {
    const method = curr.payment_method === 'COD' ? 'Cash on Delivery' : 'Online Payment';
    if (!acc[method]) acc[method] = 0;
    acc[method] += 1;
    return acc;
  }, {});

  const paymentChartData = Object.entries(paymentMethodsCount).map(([name, value]) => ({ name, value }));

  // Global stats computation
  const totalSales = orders
    .filter(o => o.order_status === 'delivered' || o.payment_status === 'paid')
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  const pendingOrders = orders.filter(o => o.order_status === 'pending').length;
  const completedOrders = orders.filter(o => o.order_status === 'delivered').length;

  const COLORS = ['#16a34a', '#fbbf24', '#3b82f6', '#ec4899', '#8b5cf6'];

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Navigation Breadcrumbs */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Admin Console</h1>
            <p className="text-slate-500 text-sm mt-1">Platform management, verifications, and marketplace metrics.</p>
          </div>
          
          {/* CSV Export Button */}
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => exportToCSV(orders, 'AgriGo_Orders_Report')}
              className="bg-white border border-slate-350 hover:bg-slate-50 text-slate-700 font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
            >
              <Download className="h-4 w-4" />
              <span>Export Orders CSV</span>
            </button>
            <button
              onClick={() => exportToCSV(farmers, 'AgriGo_Farmers_Report')}
              className="bg-white border border-slate-350 hover:bg-slate-50 text-slate-700 font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
            >
              <Download className="h-4 w-4" />
              <span>Export Farmers CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Navigation Sidebar */}
          <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm shrink-0 h-fit space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-600 p-2.5 rounded-xl text-white">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800 text-base leading-tight">Nagendra Reddy</h3>
                <span className="text-[10px] bg-green-55 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-bold uppercase">Admin Account</span>
              </div>
            </div>

            <nav className="flex flex-col gap-1 pt-4 border-t border-slate-100">
              <button
                onClick={() => setActiveTab('stats')}
                className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'stats' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <BarChart className="h-4 w-4" />
                <span>Dashboard Metrics</span>
              </button>
              
              <button
                onClick={() => setActiveTab('farmers')}
                className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'farmers' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Farmer Verifications</span>
              </button>

              <button
                onClick={() => setActiveTab('users')}
                className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'users' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Manage Users</span>
              </button>

              <button
                onClick={() => setActiveTab('products')}
                className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'products' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Leaf className="h-4 w-4" />
                <span>Product Moderation</span>
              </button>

              <button
                onClick={() => setActiveTab('orders')}
                className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'orders' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Platform Orders</span>
              </button>

              <button
                onClick={() => setActiveTab('categories')}
                className={`flex items-center gap-3 px-4 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                  activeTab === 'categories' ? 'bg-green-50 text-green-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Layers className="h-4 w-4" />
                <span>Categories config</span>
              </button>
            </nav>
          </div>

          {/* Right Dashboard Area */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Global Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                <div className="bg-green-100 text-green-700 p-2.5 rounded-full"><DollarSign className="h-5 w-5" /></div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Sales</span>
                  <span className="text-lg font-black text-slate-800">₹{totalSales.toFixed(0)}</span>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                <div className="bg-yellow-100 text-yellow-700 p-2.5 rounded-full"><ShoppingBag className="h-5 w-5" /></div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Pending</span>
                  <span className="text-lg font-black text-slate-800">{pendingOrders}</span>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                <div className="bg-blue-100 text-blue-700 p-2.5 rounded-full"><ShoppingBag className="h-5 w-5" /></div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Completed</span>
                  <span className="text-lg font-black text-slate-800">{completedOrders}</span>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                <div className="bg-purple-100 text-purple-700 p-2.5 rounded-full"><Users className="h-5 w-5" /></div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">All Users</span>
                  <span className="text-lg font-black text-slate-800">{profiles.length}</span>
                </div>
              </div>
            </div>

            {/* Tab: Stats & Visualizations */}
            {activeTab === 'stats' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Product Categories chart */}
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-slate-800 text-base">Crop Listings by Category</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={catChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {catChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Payment Methods chart */}
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-slate-800 text-base">Payment Method Split</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <RBarChart data={paymentChartData}>
                        <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#16a34a" radius={[6, 6, 0, 0]} />
                      </RBarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            )}

            {/* Tab: Farmer Verifications */}
            {activeTab === 'farmers' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">Farmer Approvals</h2>
                
                {loading ? (
                  <p className="animate-pulse py-4 text-sm text-slate-500">Retrieving farmers...</p>
                ) : farmers.length === 0 ? (
                  <p className="text-slate-550 text-sm">No farm partners registered yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-slate-650 text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                          <th className="py-3">Farm Name</th>
                          <th className="py-3">Owner</th>
                          <th className="py-3">Location</th>
                          <th className="py-3">Status</th>
                          <th className="py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {farmers.map(farm => (
                          <tr key={farm.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                            <td className="py-3 font-bold text-slate-800">{farm.farm_name}</td>
                            <td className="py-3">{farm.profile?.full_name}</td>
                            <td className="py-3">{farm.location}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                                farm.verification_status === 'approved' 
                                  ? 'bg-green-50 text-green-700' 
                                  : farm.verification_status === 'pending'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-red-50 text-red-700'
                              }`}>
                                {farm.verification_status.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-3 text-right space-x-2">
                              {farm.verification_status !== 'approved' && (
                                <button
                                  onClick={() => handleVerifyFarmer(farm.id, 'approved')}
                                  className="text-green-600 hover:text-green-700 font-bold border border-green-200 bg-green-50 px-2 py-1 rounded"
                                >
                                  Approve
                                </button>
                              )}
                              {farm.verification_status !== 'rejected' && (
                                <button
                                  onClick={() => handleVerifyFarmer(farm.id, 'rejected')}
                                  className="text-red-500 hover:text-red-600 font-bold border border-slate-200 bg-slate-50 px-2 py-1 rounded"
                                >
                                  Reject
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Users Management */}
            {activeTab === 'users' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">User Directory</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-slate-655 text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                        <th className="py-3">Full Name</th>
                        <th className="py-3">Email</th>
                        <th className="py-3">Phone</th>
                        <th className="py-3">Role</th>
                        <th className="py-3 text-right">Moderation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profiles.map(prof => (
                        <tr key={prof.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                          <td className="py-3 font-bold text-slate-800">{prof.full_name}</td>
                          <td className="py-3 font-mono">{prof.email}</td>
                          <td className="py-3">{prof.phone || '—'}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                              prof.role === 'admin' ? 'bg-purple-100 text-purple-700' : prof.role === 'farmer' ? 'bg-blue-105 text-blue-700' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {prof.role}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            {prof.role !== 'admin' && (
                              <button
                                onClick={() => handleToggleSuspendUser(prof.id, prof.role)}
                                className="text-slate-500 hover:text-red-600 font-bold hover:bg-red-50 p-1.5 rounded transition-colors"
                                title="Suspend Account"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab: Products Moderation */}
            {activeTab === 'products' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">Products Moderation</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-slate-655 text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                        <th className="py-3">Product Name</th>
                        <th className="py-3">Farmer</th>
                        <th className="py-3">Category</th>
                        <th className="py-3 text-right">Price</th>
                        <th className="py-3">Status</th>
                        <th className="py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(prod => (
                        <tr key={prod.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                          <td className="py-3 font-bold text-slate-800">{prod.name}</td>
                          <td className="py-3">{prod.farmer?.farm_name}</td>
                          <td className="py-3">{prod.category?.name}</td>
                          <td className="py-3 text-right font-bold text-green-700">₹{Number(prod.price).toFixed(2)}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                              prod.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {prod.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => handleToggleProductStatus(prod.id, prod.status)}
                              className="text-xs text-slate-600 font-bold border border-slate-300 bg-white px-2 py-1 rounded-lg hover:bg-slate-50"
                            >
                              {prod.status === 'active' ? 'Disable' : 'Enable'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab: Platform Orders */}
            {activeTab === 'orders' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3">All Platform Orders</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-slate-655 text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                        <th className="py-3">Order Number</th>
                        <th className="py-3">Customer</th>
                        <th className="py-3">Farmer</th>
                        <th className="py-3 text-right">Amount</th>
                        <th className="py-3">Payment</th>
                        <th className="py-3 font-mono">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(order => (
                        <tr key={order.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                          <td className="py-3 font-mono font-bold text-slate-800">{order.order_number}</td>
                          <td className="py-3">{order.customer?.full_name}</td>
                          <td className="py-3">{order.farmer?.farm_name}</td>
                          <td className="py-3 text-right font-black text-green-700">₹{Number(order.total_amount).toFixed(2)}</td>
                          <td className="py-3 uppercase">{order.payment_method} ({order.payment_status})</td>
                          <td className="py-3">
                            <span className="font-bold uppercase text-[9px] text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
                              {order.order_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab: Category configurations */}
            {activeTab === 'categories' && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                  <h2 className="text-2xl font-black text-slate-800">Product Categories</h2>
                  <button
                    onClick={() => setShowAddCategory(!showAddCategory)}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-xl text-xs shadow flex items-center gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>New Category</span>
                  </button>
                </div>

                {showAddCategory && (
                  <form onSubmit={handleAddCategory} className="space-y-4 border border-slate-200 p-5 rounded-2xl max-w-md bg-slate-50/50">
                    <h3 className="font-bold text-slate-800 text-sm">Add New Crop Category</h3>
                    
                    <div className="space-y-1">
                      <label htmlFor="name" className="text-xs font-bold text-slate-500 uppercase">Category Name *</label>
                      <input
                        type="text"
                        id="name"
                        value={categoryForm.name}
                        onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })}
                        placeholder="e.g. Pulses"
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600 bg-white"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="description" className="text-xs font-bold text-slate-500 uppercase">Description</label>
                      <input
                        type="text"
                        id="description"
                        value={categoryForm.description}
                        onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })}
                        placeholder="Fresh lentils, beans, etc."
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600 bg-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="image" className="text-xs font-bold text-slate-500 uppercase">Category Photo URL</label>
                      <input
                        type="text"
                        id="image"
                        value={categoryForm.image}
                        onChange={e => setCategoryForm({ ...categoryForm, image: e.target.value })}
                        placeholder="Paste image address"
                        className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600 bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-xl text-xs shadow-sm"
                    >
                      Save Category
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {categories.map((cat) => (
                    <div key={cat.id} className="border border-slate-200 rounded-2xl p-4 space-y-1">
                      <h4 className="font-bold text-slate-800 text-sm">{cat.name}</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">{cat.description || 'Quality agricultural items direct from farm owners.'}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};
export default AdminDashboard;
