import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { MapPin, ShieldCheck, Search, Sprout, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Farmer {
  id: string;
  farm_name: string;
  location: string;
  village: string;
  district: string;
  state: string;
  pincode: string;
  farm_type: string;
  verification_status: string;
  profile: {
    full_name: string;
    profile_image: string;
    phone: string;
    email: string;
  };
}

export const Farmers: React.FC = () => {
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchFarmers = async () => {
    try {
      const { data, error } = await supabase
        .from('farmers')
        .select('*, profile:id(full_name, profile_image, phone, email)')
        .eq('verification_status', 'approved');

      if (!error && data) {
        setFarmers(data as unknown as Farmer[]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmers();
  }, []);

  const filteredFarmers = farmers.filter(
    (f) =>
      f.farm_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.profile?.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <div className="text-center md:text-left max-w-xl">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Our Verified Farmers</h1>
            <p className="text-slate-500 text-sm mt-2">
              Meet the hardworking farm owners supplying fresh harvests directly to your district with zero middlemen.
            </p>
          </div>
          
          {/* Search bar */}
          <div className="relative w-full md:max-w-md shrink-0">
            <input
              type="text"
              placeholder="Search by farm name, location, or owner..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-full text-sm outline-none focus:border-green-600 bg-white"
            />
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
          </div>
        </div>

        {/* Farmers Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white h-72 rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : filteredFarmers.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-100">
            <p className="text-slate-500 font-bold text-lg">No Verified Farmers Found</p>
            <p className="text-slate-400 text-sm mt-1">Try another search keyword.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredFarmers.map((farmer) => (
              <div
                key={farmer.id}
                className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between h-80"
              >
                {/* Verification badge */}
                <span className="absolute top-4 right-4 bg-green-50 text-green-700 text-[10px] font-extrabold px-3 py-1 rounded-full flex items-center gap-1 border border-green-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
                  <span>Verified Partner</span>
                </span>

                <div className="space-y-4">
                  {/* Farm Icon */}
                  <div className="bg-green-100 p-3 rounded-2xl w-fit text-green-700">
                    <Sprout className="h-7 w-7" />
                  </div>

                  {/* Title and Owner */}
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-800">{farmer.farm_name}</h3>
                    <p className="text-sm text-slate-500">
                      Owner: <span className="text-slate-700 font-semibold">{farmer.profile?.full_name}</span>
                    </p>
                  </div>

                  {/* Location & Crop Type */}
                  <div className="space-y-2 text-sm text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <span>
                        {farmer.village}, {farmer.district}, {farmer.state}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-semibold text-green-700">
                      <ShoppingBag className="h-4 w-4 shrink-0" />
                      <span>{farmer.farm_type}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="border-t border-slate-100 pt-4 mt-6 flex justify-between items-center">
                  <span className="text-xs text-slate-400">PIN: {farmer.pincode}</span>
                  <Link
                    to={`/shop?search=${encodeURIComponent(farmer.farm_name)}`}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-xl text-xs transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    View Products
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default Farmers;
