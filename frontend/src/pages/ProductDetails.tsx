import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useCart } from '../context/CartContext';
import { Star, MapPin, Leaf, Calendar, ShoppingCart, ShoppingBag, Plus, Minus, ArrowLeft, User } from 'lucide-react';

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
  harvest_date: string;
  farmer_id: string;
  category_id: string;
  farmer: {
    farm_name: string;
    location: string;
    village: string;
    district: string;
    state: string;
    pincode: string;
  };
  category: {
    name: string;
  };
}

interface Review {
  id: string;
  rating: number;
  review: string;
  created_at: string;
  customer: {
    full_name: string;
  };
}

export const ProductDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchProductDetails = async () => {
    if (!id) return;
    setLoading(true);
    try {
      // 1. Fetch Product
      const { data: prodData, error } = await supabase
        .from('products')
        .select('*, farmer:farmer_id(*), category:category_id(name)')
        .eq('id', id)
        .single();

      if (error || !prodData) {
        navigate('/shop');
        return;
      }
      setProduct(prodData as Product);
      setQuantity(Number(prodData.minimum_order_quantity || 1));

      // 2. Fetch Reviews
      const { data: revData } = await supabase
        .from('reviews')
        .select('*, customer:customer_id(full_name)')
        .eq('product_id', id);

      if (revData) {
        setReviews(revData as unknown as Review[]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductDetails();
  }, [id]);

  const handleIncrement = () => {
    if (!product) return;
    if (quantity < Number(product.stock_quantity)) {
      setQuantity(prev => prev + 1);
    }
  };

  const handleDecrement = () => {
    if (!product) return;
    const min = Number(product.minimum_order_quantity || 1);
    if (quantity > min) {
      setQuantity(prev => prev - 1);
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;
    const res = await addToCart(product, quantity);
    setToastMessage(res.message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleBuyNow = async () => {
    if (!product) return;
    const res = await addToCart(product, quantity);
    if (res.success) {
      navigate('/checkout');
    } else {
      setToastMessage(res.message);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!product) {
    return <div className="text-center py-20">Product not found.</div>;
  }

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1)
    : '4.8'; // default mock if no reviews yet

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-xl z-50 transition-all flex items-center gap-2 border-l-4 border-green-500">
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <Link to="/shop" className="inline-flex items-center gap-2 text-slate-500 hover:text-green-700 font-bold mb-6 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Marketplace</span>
        </Link>

        {/* Product Details Grid */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-10">
          
          {/* Product Image */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-100 h-80 sm:h-[450px]">
            <img
              src={product.image_url || 'https://images.unsplash.com/photo-1543083503-0c40dacd1f72?auto=format&fit=crop&w=800&q=80'}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.organic && (
              <span className="absolute top-4 left-4 bg-green-600 text-white text-xs font-black tracking-widest uppercase px-3 py-1 rounded-full shadow-sm flex items-center gap-1">
                <Leaf className="h-3.5 w-3.5 fill-current" />
                <span>100% Organic</span>
              </span>
            )}
          </div>

          {/* Details & Actions */}
          <div className="flex flex-col justify-between">
            <div className="space-y-6">
              {/* Header */}
              <div className="space-y-2">
                <span className="text-xs bg-green-50 text-green-700 font-extrabold px-3 py-1 rounded-full uppercase">
                  {product.category?.name}
                </span>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">{product.name}</h1>
                
                {/* Rating & Location */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                  <div className="flex items-center text-amber-500 gap-1 font-bold">
                    <Star className="h-4 w-4 fill-current" />
                    <span>{averageRating} ({reviews.length} Reviews)</span>
                  </div>
                  <div className="flex items-center gap-1 font-semibold">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>{product.farmer?.location}, {product.farmer?.state}</span>
                  </div>
                </div>
              </div>

              {/* Price */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center">
                <div>
                  <span className="text-slate-400 text-xs font-bold block mb-1">PRICE AT HARVEST</span>
                  <span className="text-3xl sm:text-4xl font-black text-green-700">₹{Number(product.price).toFixed(2)}</span>
                  <span className="text-slate-400 font-bold ml-1">/ {product.unit}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 text-xs font-bold block mb-1">AVAILABILITY</span>
                  <span className="bg-green-100 text-green-800 text-xs font-extrabold px-3 py-1 rounded-full">
                    {product.stock_quantity > 0 ? `${product.stock_quantity} ${product.unit} In Stock` : 'Out of Stock'}
                  </span>
                </div>
              </div>

              {/* Harvest details */}
              <div className="grid grid-cols-2 gap-4 text-sm bg-white p-4 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-green-600" />
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold block">HARVEST DATE</span>
                    <span className="font-semibold text-slate-700">
                      {product.harvest_date ? new Date(product.harvest_date).toLocaleDateString() : 'Fresh Daily'}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] font-bold block">MINIMUM ORDER</span>
                  <span className="font-semibold text-slate-700">{product.minimum_order_quantity} {product.unit}</span>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h3 className="font-extrabold text-slate-800">Description</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{product.description || 'No description available for this farm-fresh crop.'}</p>
              </div>

              {/* Farmer Info */}
              <div className="p-4 bg-green-50/50 rounded-2xl border border-green-100 space-y-2">
                <h4 className="text-xs text-green-700 font-black tracking-wider uppercase">Sold by Local Producer</h4>
                <div className="font-bold text-slate-800 text-lg">{product.farmer?.farm_name}</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Located in {product.farmer?.village}, {product.farmer?.district}, {product.farmer?.state} - {product.farmer?.pincode}
                </p>
                <div className="text-xs font-bold text-green-700 uppercase mt-1">Verified Farm Owner</div>
              </div>
            </div>

            {/* Quantity Selector & Checkout Actions */}
            <div className="border-t border-slate-100 pt-6 mt-8 space-y-4">
              {Number(product.stock_quantity) > 0 ? (
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  {/* Quantity Selector */}
                  <div className="flex items-center border border-slate-300 rounded-full py-1.5 px-3 bg-white w-full sm:w-auto justify-between gap-4">
                    <button
                      onClick={handleDecrement}
                      className="p-1 rounded-full hover:bg-slate-100 text-slate-500 hover:text-green-600 transition-colors"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="font-bold text-slate-800 w-12 text-center text-sm">
                      {quantity} {product.unit}
                    </span>
                    <button
                      onClick={handleIncrement}
                      className="p-1 rounded-full hover:bg-slate-100 text-slate-500 hover:text-green-600 transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 w-full sm:flex-1">
                    <button
                      onClick={handleAddToCart}
                      className="flex-1 bg-green-50 hover:bg-green-100 border border-green-200 text-green-700 font-bold py-3 px-6 rounded-full flex items-center justify-center gap-2 transition-colors text-sm"
                    >
                      <ShoppingCart className="h-4.5 w-4.5" />
                      Add to Cart
                    </button>
                    <button
                      onClick={handleBuyNow}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-full flex items-center justify-center gap-2 transition-colors shadow-md text-sm"
                    >
                      <ShoppingBag className="h-4.5 w-4.5" />
                      Buy Now
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  disabled
                  className="w-full bg-slate-200 text-slate-400 font-bold py-3 rounded-full cursor-not-allowed text-sm"
                >
                  Harvest Sold Out / Out of Stock
                </button>
              )}
            </div>

          </div>
        </div>

        {/* Reviews Section */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 mt-8 shadow-sm border border-slate-100 space-y-6">
          <h2 className="text-2xl font-extrabold text-slate-900 border-b border-slate-100 pb-4">Customer Reviews ({reviews.length})</h2>
          
          {reviews.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400">
              No reviews available yet for this item. Be the first to review after purchasing!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reviews.map((rev) => (
                <div key={rev.id} className="py-6 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="bg-slate-100 p-2 rounded-full text-slate-500">
                        <User className="h-4 w-4" />
                      </div>
                      <span className="font-bold text-slate-800 text-sm">{rev.customer?.full_name || 'Anonymous User'}</span>
                    </div>
                    <span className="text-xs text-slate-400">{new Date(rev.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex text-amber-400 gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4.5 w-4.5 ${i < rev.rating ? 'fill-current' : 'text-slate-200'}`}
                      />
                    ))}
                  </div>
                  <p className="text-slate-600 text-sm leading-relaxed font-light">{rev.review}</p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
export default ProductDetails;
