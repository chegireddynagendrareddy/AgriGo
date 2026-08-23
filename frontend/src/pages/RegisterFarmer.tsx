import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import { UserPlus, User, Mail, Phone, Key, MapPin, Sprout, AlertCircle, CheckCircle } from 'lucide-react';

export const RegisterFarmer: React.FC = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    farmName: '',
    location: '',
    village: '',
    district: '',
    state: '',
    pincode: '',
    farmType: 'Organic Farming'
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const { 
      fullName, email, phone, password, confirmPassword, 
      farmName, location, village, district, state, pincode, farmType 
    } = formData;

    if (!fullName || !email || !phone || !password || !confirmPassword || !farmName || !location || !village || !district || !state || !pincode) {
      setErrorMsg('All fields are required.');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      // 1. Supabase Sign Up
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone: phone,
            role: 'farmer'
          }
        }
      });

      if (error) throw error;

      if (data.user) {
        // 2. Insert into Farmers Table (Auth user is logged in, so this succeeds via RLS insert)
        const { error: farmErr } = await supabase
          .from('farmers')
          .insert({
            id: data.user.id,
            farm_name: farmName,
            location: location,
            village: village,
            district: district,
            state: state,
            pincode: pincode,
            farm_type: farmType,
            verification_status: 'pending' // starts as pending verification
          });

        if (farmErr) throw farmErr;

        // Success! Show success message
        setSuccess(true);
        await refreshProfile();
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Farmer registration failed. Please check inputs.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center space-y-6">
          <div className="bg-green-100 text-green-700 p-4 rounded-full w-fit mx-auto">
            <CheckCircle className="h-12 w-12" />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900">Application Submitted!</h2>
          <p className="text-slate-600 text-sm leading-relaxed">
            Your farmer profile for <strong>{formData.farmName}</strong> has been successfully created.
          </p>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left text-xs text-slate-500 space-y-2">
            <span className="font-bold text-slate-700 uppercase block">Application Status: Pending Verification</span>
            <p>Our platform administrator will review your farm details shortly. You will be able to publish agricultural listings once your profile is approved.</p>
          </div>
          <button
            onClick={() => navigate('/farmer/dashboard')}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-colors shadow"
          >
            Go to Farmer Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-2xl w-full bg-white p-6 sm:p-10 rounded-3xl border border-slate-100 shadow-sm space-y-8">
        
        {/* Header */}
        <div className="text-center">
          <span className="bg-green-50 text-green-700 text-xs font-bold tracking-widest uppercase px-3 py-1.5 rounded-full">
            Sell Direct to Customers
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-2">Farmer Registration</h2>
          <p className="text-slate-500 text-sm mt-1">
            Fill in your farm details to register as a seller on AgriGo.
          </p>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-700 border border-red-200 p-4 rounded-xl text-sm font-semibold flex items-center gap-2">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-6">
          {/* Section 1: Account Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">1. Personal Account Details</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="fullName" className="text-xs font-bold text-slate-500 uppercase">Full Name *</label>
                <div className="relative">
                  <input
                    type="text"
                    id="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Enter your name"
                    className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                  <User className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="phone" className="text-xs font-bold text-slate-500 uppercase">Mobile Number *</label>
                <div className="relative">
                  <input
                    type="tel"
                    id="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91 XXXXX XXXXX"
                    className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                  <Phone className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-bold text-slate-500 uppercase">Email Address *</label>
              <div className="relative">
                <input
                  type="email"
                  id="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-green-600"
                  required
                />
                <Mail className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-bold text-slate-500 uppercase">Password *</label>
                <div className="relative">
                  <input
                    type="password"
                    id="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min 6 characters"
                    className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                  <Key className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="confirmPassword" className="text-xs font-bold text-slate-500 uppercase">Confirm Password *</label>
                <div className="relative">
                  <input
                    type="password"
                    id="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Repeat password"
                    className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                  <Key className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Farm Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">2. Farm Details</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="farmName" className="text-xs font-bold text-slate-500 uppercase">Farm Name *</label>
                <div className="relative">
                  <input
                    type="text"
                    id="farmName"
                    value={formData.farmName}
                    onChange={handleChange}
                    placeholder="e.g. Green Valley Farm"
                    className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                  <Sprout className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="farmType" className="text-xs font-bold text-slate-500 uppercase">Farm Type *</label>
                <select
                  id="farmType"
                  value={formData.farmType}
                  onChange={handleChange}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600 bg-white"
                  required
                >
                  <option value="Organic Farming">Organic Farming</option>
                  <option value="Horticulture">Horticulture (Vegetables/Fruits)</option>
                  <option value="Grain/Grain Crops">Grain Crops (Paddy, Wheat)</option>
                  <option value="Dairy Farm">Dairy Farm</option>
                  <option value="Floriculture">Floriculture (Flowers)</option>
                  <option value="Mixed Farming">Mixed Farming</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="location" className="text-xs font-bold text-slate-500 uppercase">Farm Location (City/Town) *</label>
                <div className="relative">
                  <input
                    type="text"
                    id="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g. Vijayawada"
                    className="w-full border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-green-600"
                    required
                  />
                  <MapPin className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="village" className="text-xs font-bold text-slate-500 uppercase">Village *</label>
                <input
                  type="text"
                  id="village"
                  value={formData.village}
                  onChange={handleChange}
                  placeholder="Enter village"
                  className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="district" className="text-xs font-bold text-slate-500 uppercase">District *</label>
                <input
                  type="text"
                  id="district"
                  value={formData.district}
                  onChange={handleChange}
                  placeholder="District"
                  className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="state" className="text-xs font-bold text-slate-500 uppercase">State *</label>
                <input
                  type="text"
                  id="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="State"
                  className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pincode" className="text-xs font-bold text-slate-500 uppercase">Pincode *</label>
                <input
                  type="text"
                  id="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="Pincode"
                  className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm outline-none focus:border-green-600"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-colors shadow flex items-center justify-center gap-2 text-sm disabled:bg-slate-300 disabled:shadow-none"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <UserPlus className="h-4.5 w-4.5" />
                <span>Submit Profile for Approval</span>
              </>
            )}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-4 text-center text-xs">
          <p className="text-slate-500 font-medium">
            Already have an account?{' '}
            <Link to="/login" className="text-green-600 font-bold hover:underline">
              Log In here
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
};
export default RegisterFarmer;
