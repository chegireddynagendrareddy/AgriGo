import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'customer' | 'farmer' | 'admin';
  profile_image: string;
  created_at: string;
}

export interface FarmerProfile {
  id: string;
  farm_name: string;
  location: string;
  village: string;
  district: string;
  state: string;
  pincode: string;
  farm_type: string;
  verification_status: 'pending' | 'approved' | 'rejected';
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  farmerProfile: FarmerProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isFarmer: boolean;
  isCustomer: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfileData = async (currentUser: User) => {
    try {
      // 1. Fetch public profile
      const { data: prof, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (error) {
        console.error('Error fetching user profile:', error.message);
        setProfile(null);
        setFarmerProfile(null);
        return;
      }

      setProfile(prof as Profile);

      // 2. Fetch farmer profile if role is farmer
      if (prof.role === 'farmer') {
        const { data: farm, error: farmErr } = await supabase
          .from('farmers')
          .select('*')
          .eq('id', currentUser.id)
          .single();

        if (!farmErr && farm) {
          setFarmerProfile(farm as FarmerProfile);
        } else {
          setFarmerProfile(null);
        }
      } else {
        setFarmerProfile(null);
      }
    } catch (e) {
      console.error('Auth Profile Fetch Error:', e);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfileData(user);
    }
  };

  const signOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setFarmerProfile(null);
    setLoading(false);
  };

  useEffect(() => {
    // Check active sessions
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchProfileData(currentUser).then(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      
      if (currentUser) {
        await fetchProfileData(currentUser);
      } else {
        setProfile(null);
        setFarmerProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const isAdmin = profile?.role === 'admin';
  const isFarmer = profile?.role === 'farmer';
  const isCustomer = profile?.role === 'customer';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        farmerProfile,
        loading,
        isAdmin,
        isFarmer,
        isCustomer,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
