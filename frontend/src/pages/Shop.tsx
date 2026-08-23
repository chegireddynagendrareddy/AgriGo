import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useCart } from '../context/CartContext';
import { Search, SlidersHorizontal, Star, MapPin, ShoppingCart, Leaf } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  image_url: string;
  organic: boolean;
  stock_quantity: number;
  minimum_order_quantity: number;
  farmer_id: string;
  category_id: string;
  status: string;
  farmer: {
    farm_name: string;
    location: string;
  };
  category: {
    name: string;
  };
}

interface Category {
  id: string;
  name: string;
}

export const Shop: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [onlyOrganic, setOnlyOrganic] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(1000);
  const [sortBy, setSortBy] = useState('newest');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchFiltersAndProducts = async () => {
    setLoading(true);
    try {
      // Fetch categories
      const { data: catData } = await supabase
        .from('categories')
        .select('id, name');
      if (catData) setCategories(catData as Category[]);

      // Fetch active products (with farmer details)
      const { data: prodData, error } = await supabase
        .from('products')
        .select('*, farmer:farmer_id(farm_name, location), category:category_id(name)')
        .eq('status', 'active');

      if (!error && prodData) {
        setProducts(prodData as Product[]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiltersAndProducts();
  }, []);

  // Update search states if searchParams change externally (e.g. from navbar search)
  useEffect(() => {
    const q = searchParams.get('search') || '';
    setSearchQuery(q);

    const c = searchParams.get('category') || 'All';
    setSelectedCategory(c);
  }, [searchParams]);

  const handleAddToCart = async (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await addToCart(product, Number(product.minimum_order_quantity || 1));
    setToastMessage(res.message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleBuyNow = async (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await addToCart(product, Number(product.minimum_order_quantity || 1));
    if (res.success) {
      navigate('/checkout');
    } else {
      setToastMessage(res.message);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  // Perform filtering & sorting in memory for high responsiveness
  const filteredProducts = products.filter(product => {
    const matchesSearch = 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.farmer?.farm_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.farmer?.location.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = 
      selectedCategory === 'All' || 
      product.category?.name === selectedCategory;

    const matchesOrganic = !onlyOrganic || product.organic;
    const matchesPrice = Number(product.price) <= maxPrice;

    return matchesSearch && matchesCategory && matchesOrganic && matchesPrice;
  }).sort((a, b) => {
    if (sortBy === 'price-low') return Number(a.price) - Number(b.price);
    if (sortBy === 'price-high') return Number(b.price) - Number(a.price);
    if (sortBy === 'rating') return 5.0 - 5.0; // Mock average rating
    return new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime(); // newest
  });

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-xl z-50 transition-all flex items-center gap-2 border-l-4 border-green-500">
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row gap-8">
          
          {/* Filter Sidebar - Desktop */}
          <div className="w-full md:w-64 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 shrink-0 h-fit space-y-6">
            <div className="flex items-center gap-2 font-bold text-slate-800 text-lg border-b border-slate-100 pb-3">
              <SlidersHorizontal className="h-5 w-5 text-green-600" />
              <span>Filters</span>
            </div>

            {/* Category Filter */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-700 text-sm">Categories</h4>
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={() => { setSelectedCategory('All'); setSearchParams({}); }}
                  className={`text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    selectedCategory === 'All' 
                      ? 'bg-green-50 text-green-700 font-bold' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  All Categories
                </button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => { setSelectedCategory(cat.name); setSearchParams({ category: cat.name }); }}
                    className={`text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      selectedCategory === cat.name 
                        ? 'bg-green-50 text-green-700 font-bold' 
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Filter */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm font-bold text-slate-700">
                <span>Max Price</span>
                <span className="text-green-700 font-black">₹{maxPrice}</span>
              </div>
              <input
                type="range"
                min="10"
                max="1000"
                step="10"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>

            {/* Organic Badge Checkbox */}
            <div className="flex items-center gap-2 border-t border-slate-100 pt-4">
              <input
                type="checkbox"
                id="organic"
                checked={onlyOrganic}
                onChange={(e) => setOnlyOrganic(e.target.checked)}
                className="h-4.5 w-4.5 text-green-600 border-slate-300 rounded focus:ring-green-500"
              />
              <label htmlFor="organic" className="text-sm font-semibold text-slate-700 cursor-pointer flex items-center gap-1">
                <Leaf className="h-4 w-4 text-green-600" />
                <span>100% Organic Only</span>
              </label>
            </div>
          </div>

          {/* Product Grid Area */}
          <div className="flex-1 space-y-6">
            
            {/* Search and Sort controls */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row gap-4 justify-between items-center">
              {/* Search Bar */}
              <div className="relative w-full sm:max-w-md">
                <input
                  type="text"
                  placeholder="Search products, farms, or locations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-full text-sm outline-none focus:border-green-600"
                />
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              </div>

              {/* Sort selector */}
              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
                <span className="text-xs font-semibold text-slate-500 uppercase">Sort by</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-sm border border-slate-300 rounded-lg py-1.5 px-3 bg-white text-slate-700 font-semibold focus:outline-none focus:border-green-600 cursor-pointer"
                >
                  <option value="newest">Newest Harvest</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </div>
            </div>

            {/* Product Cards Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map(n => (
                  <div key={n} className="bg-white rounded-2xl p-4 border border-slate-100 animate-pulse space-y-4">
                    <div className="bg-slate-200 h-48 rounded-xl w-full" />
                    <div className="h-6 bg-slate-200 rounded w-2/3" />
                    <div className="h-4 bg-slate-200 rounded w-1/2" />
                    <div className="h-10 bg-slate-200 rounded-lg w-full" />
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-slate-100 space-y-3">
                <p className="text-slate-500 font-bold text-lg">No Products Found</p>
                <p className="text-slate-400 text-sm">Try changing your search keywords or adjusting the filters.</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setOnlyOrganic(false);
                    setMaxPrice(1000);
                  }}
                  className="text-green-600 font-bold hover:underline text-sm"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map(product => (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200 group flex flex-col h-full cursor-pointer"
                    onClick={() => navigate(`/product/${product.id}`)}
                  >
                    {/* Image Area */}
                    <div className="relative h-48 bg-slate-100 overflow-hidden shrink-0">
                      <img 
                        src={product.image_url || 'https://images.unsplash.com/photo-1543083503-0c40dacd1f72?auto=format&fit=crop&w=500&q=80'} 
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                      />
                      {product.organic && (
                        <span className="absolute top-3 left-3 bg-green-600 text-white text-[10px] font-extrabold tracking-wider uppercase px-2.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm">
                          <Leaf className="h-3 w-3 fill-current" />
                          <span>Organic</span>
                        </span>
                      )}
                      
                      {Number(product.stock_quantity) <= 0 && (
                        <span className="absolute inset-0 bg-slate-900/60 text-white text-sm font-extrabold tracking-wider uppercase flex items-center justify-center">
                          Out of Stock
                        </span>
                      )}
                    </div>

                    {/* Content Details */}
                    <div className="p-4 flex flex-col flex-grow">
                      <div className="flex-grow space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded uppercase">
                            {product.category?.name}
                          </span>
                          <div className="flex items-center text-amber-500 gap-0.5 text-xs font-bold">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            <span>4.8</span>
                          </div>
                        </div>

                        <h3 className="font-extrabold text-slate-800 text-lg group-hover:text-green-700 transition-colors">
                          {product.name}
                        </h3>

                        <p className="text-xs text-slate-500 font-medium">
                          Farmer: <span className="text-slate-700 font-bold">{product.farmer?.farm_name}</span>
                        </p>

                        <div className="flex items-center gap-1 text-slate-400 text-xs">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span>{product.farmer?.location}</span>
                        </div>

                        <div className="text-slate-500 text-xs mt-1">
                          Available: <span className="text-slate-700 font-bold">{product.stock_quantity} {product.unit}</span>
                        </div>
                      </div>

                      {/* Pricing and Actions */}
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="text-2xl font-black text-green-700">₹{Number(product.price).toFixed(2)}</span>
                            <span className="text-xs text-slate-400 font-bold ml-1">/ {product.unit}</span>
                          </div>
                          
                          <button
                            onClick={(e) => handleAddToCart(product, e)}
                            disabled={Number(product.stock_quantity) <= 0}
                            className="bg-green-100 hover:bg-green-200 text-green-700 p-2.5 rounded-full transition-transform hover:scale-105 disabled:bg-slate-100 disabled:text-slate-400 disabled:scale-100"
                            title="Add to Cart"
                          >
                            <ShoppingCart className="h-5 w-5" />
                          </button>
                        </div>

                        <button
                          onClick={(e) => handleBuyNow(product, e)}
                          disabled={Number(product.stock_quantity) <= 0}
                          className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 rounded-xl text-sm transition-colors shadow-sm hover:shadow disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                        >
                          Buy Now
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Shop;
