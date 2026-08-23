import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { ShoppingCart, Star, MapPin, ShieldCheck, Truck, RefreshCw, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';

interface Product {
  id: string;
  name: string;
  price: number;
  unit: string;
  image_url: string;
  organic: boolean;
  stock_quantity: number;
  farmer: {
    farm_name: string;
    location: string;
  };
}

export const Home: React.FC = () => {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchFeaturedProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*, farmer:farmer_id(farm_name, location)')
        .eq('status', 'active')
        .limit(4);

      if (!error && data) {
        setFeaturedProducts(data as Product[]);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeaturedProducts();
  }, []);

  const handleAddToCart = async (product: Product) => {
    const res = await addToCart(product, 1);
    setToastMessage(res.message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const categories = [
    { name: 'Vegetables', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=80', count: '10+ Items' },
    { name: 'Fruits', image: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&w=500&q=80', count: '15+ Items' },
    { name: 'Grains', image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=500&q=80', count: '8+ Items' },
    { name: 'Dairy Products', image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=500&q=80', count: '6+ Items' },
  ];

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-xl z-50 transition-all flex items-center gap-2 border-l-4 border-green-500">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Section */}
      <div 
        className="relative bg-cover bg-center h-[550px] flex items-center justify-center text-white"
        style={{ 
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.45)), url('https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1400&q=80')` 
        }}
      >
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <span className="bg-green-600/80 text-white text-xs font-bold tracking-widest uppercase px-3 py-1.5 rounded-full">
            From Farm to Your Door
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight">
            Fresh From Farmers.<br/>Directly To You.
          </h1>
          <p className="text-lg sm:text-xl text-slate-100 font-light max-w-2xl mx-auto">
            Buy fresh agricultural products directly from farmers with transparent pricing and reliable delivery.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link
              to="/shop"
              className="bg-green-600 hover:bg-green-700 text-white font-semibold px-8 py-3 rounded-full text-base shadow-lg transition-transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
            >
              <ShoppingBag className="h-5 w-5" />
              Shop Fresh Products
            </Link>
            <Link
              to="/register-farmer"
              className="bg-white hover:bg-slate-100 text-slate-800 font-semibold px-8 py-3 rounded-full text-base shadow-lg transition-transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
            >
              Sell Your Products
            </Link>
          </div>
        </div>
      </div>

      {/* Value Proposition Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center space-y-4">
            <div className="bg-green-100 p-4 rounded-full text-green-700">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">100% Certified Farmers</h3>
            <p className="text-slate-500 text-sm">
              We verify and audit every registered farm to guarantee that listings are genuine and crops are fresh.
            </p>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center space-y-4">
            <div className="bg-green-100 p-4 rounded-full text-green-700">
              <RefreshCw className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Direct From Source</h3>
            <p className="text-slate-500 text-sm">
              No middle-men margins. Customers receive fresh products while farmers secure higher, fairer returns.
            </p>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center space-y-4">
            <div className="bg-green-100 p-4 rounded-full text-green-700">
              <Truck className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Express Delivery</h3>
            <p className="text-slate-500 text-sm">
              Local distribution networks deliver orders directly to your address, maintaining peak freshness.
            </p>
          </div>
        </div>
      </div>

      {/* Categories Showcase */}
      <div className="bg-white py-16 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10">
            <div>
              <h2 className="text-3xl font-extrabold text-slate-900">Browse Categories</h2>
              <p className="text-slate-500 text-sm mt-1">Explore our wide selection of farm fresh products</p>
            </div>
            <Link to="/categories" className="text-green-600 hover:text-green-700 font-semibold text-sm mt-2 sm:mt-0 flex items-center gap-1">
              View All Categories →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat) => (
              <Link 
                key={cat.name} 
                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group relative h-48 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                  style={{ backgroundImage: `url('${cat.image}')` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/35 to-transparent" />
                <div className="absolute bottom-4 left-4 text-white">
                  <h3 className="text-lg font-bold">{cat.name}</h3>
                  <span className="text-xs text-green-300 font-medium">{cat.count}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Featured Products */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-3xl font-extrabold text-slate-900">Featured Fresh Produce</h2>
            <p className="text-slate-500 text-sm mt-1">Picked fresh, priced fairly, delivered reliably</p>
          </div>
          <Link to="/shop" className="text-green-600 hover:text-green-700 font-semibold text-sm">
            Explore Shop →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-2xl p-4 border border-slate-100 animate-pulse space-y-4">
                <div className="bg-slate-200 h-48 rounded-xl w-full" />
                <div className="h-6 bg-slate-200 rounded w-2/3" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-10 bg-slate-200 rounded-lg w-full" />
              </div>
            ))}
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
            <p className="text-slate-500 font-medium">No active products found. Run migrations & seed data to populate marketplace!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <div 
                key={product.id}
                className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col h-full"
              >
                {/* Product Image */}
                <div className="relative h-48 bg-slate-100 overflow-hidden shrink-0">
                  <img 
                    src={product.image_url || 'https://images.unsplash.com/photo-1543083503-0c40dacd1f72?auto=format&fit=crop&w=500&q=80'} 
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                  />
                  {product.organic && (
                    <span className="absolute top-3 left-3 bg-green-600 text-white text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full">
                      Organic
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-4 flex flex-col flex-grow">
                  <div className="flex-grow space-y-2">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-slate-800 text-lg group-hover:text-green-700 transition-colors">
                        <Link to={`/product/${product.id}`}>{product.name}</Link>
                      </h3>
                      <div className="flex items-center text-amber-500 gap-0.5 text-xs font-semibold mt-1">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        <span>4.8</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 font-medium">
                      Sold by: <span className="text-slate-700 font-semibold">{product.farmer?.farm_name}</span>
                    </p>

                    <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                      <MapPin className="h-3 w-3" />
                      <span>{product.farmer?.location}</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-2xl font-black text-green-700">₹{Number(product.price).toFixed(2)}</span>
                      <span className="text-xs text-slate-400 font-bold ml-1">/ {product.unit}</span>
                    </div>

                    <button
                      onClick={() => handleAddToCart(product)}
                      disabled={Number(product.stock_quantity) <= 0}
                      className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-full hover:scale-105 transition-transform disabled:bg-slate-200 disabled:text-slate-400 disabled:scale-100"
                      title="Add to Cart"
                    >
                      <ShoppingCart className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CTA Box */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-green-700 rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden shadow-xl flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="absolute inset-0 bg-cover bg-center opacity-10" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80')` }} />
          <div className="relative space-y-4 max-w-xl text-center md:text-left">
            <h2 className="text-3xl font-extrabold tracking-tight">Are you a Local Farmer?</h2>
            <p className="text-green-100 font-light">
              Connect directly with thousands of household customers in your district. Publish your harvests, choose your rates, and accept local orders directly.
            </p>
          </div>
          <div className="relative shrink-0">
            <Link
              to="/register-farmer"
              className="bg-white hover:bg-green-50 text-green-800 font-bold px-8 py-3.5 rounded-full text-base shadow-md transition-transform hover:-translate-y-0.5 block text-center"
            >
              Register as Farmer
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Home;
