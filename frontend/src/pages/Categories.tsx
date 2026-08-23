import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';

interface Category {
  id: string;
  name: string;
  description: string;
  image: string;
}

export const Categories: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*');

      if (!error && data) {
        setCategories(data as Category[]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Product Categories</h1>
          <p className="text-slate-500 text-sm sm:text-base mt-2">
            Discover a wide variety of fresh local farm harvests directly from producers in your region.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map(n => (
              <div key={n} className="bg-white h-60 rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group relative h-64 bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md border border-slate-100 transition-all flex flex-col justify-end"
              >
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-103"
                  style={{ backgroundImage: `url('${cat.image || 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=500&q=80'}')` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent" />
                <div className="relative p-6 text-white space-y-2">
                  <h3 className="text-2xl font-bold">{cat.name}</h3>
                  <p className="text-slate-200 text-sm font-light leading-relaxed line-clamp-2">
                    {cat.description || 'Quality agricultural items direct from farm owners.'}
                  </p>
                  <span className="inline-block text-xs font-bold text-green-300 group-hover:translate-x-1 transition-transform">
                    Explore items &rarr;
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default Categories;
