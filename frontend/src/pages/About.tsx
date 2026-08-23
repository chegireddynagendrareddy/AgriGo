import React from 'react';
import { Leaf, Award, HeartHandshake, Smile } from 'lucide-react';

export const About: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Banner */}
      <div 
        className="bg-cover bg-center h-64 flex items-center justify-center text-white text-center"
        style={{ 
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&w=1200&q=80')` 
        }}
      >
        <div className="space-y-2">
          <h1 className="text-4xl font-extrabold">About AgriGo</h1>
          <p className="text-green-300 font-bold uppercase tracking-wider text-sm">From Farm to Your Door</p>
        </div>
      </div>

      {/* Intro */}
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <h2 className="text-3xl font-bold text-slate-800">Our Mission</h2>
        <p className="text-slate-600 text-lg leading-relaxed font-light">
          AgriGo is a direct farmer-to-customer agricultural marketplace. Our goal is to connect local producers directly with buyers, eliminating middleman exploitation, ensuring transparent pricing, and delivering fresh, healthy crops to consumers doors.
        </p>
      </div>

      {/* Core Highlights */}
      <div className="bg-white py-16 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3 flex flex-col items-center text-center">
            <div className="bg-green-50 p-4 rounded-full text-green-700">
              <Leaf className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Fresh Produce</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Harvests are posted by farmers in real-time, ensuring crops are delivered shortly after harvesting.
            </p>
          </div>
          
          <div className="space-y-3 flex flex-col items-center text-center">
            <div className="bg-green-50 p-4 rounded-full text-green-700">
              <Award className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Fair Trading</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Farmers decide their own rates based on current supply and efforts, retaining 100% of the market returns.
            </p>
          </div>

          <div className="space-y-3 flex flex-col items-center text-center">
            <div className="bg-green-50 p-4 rounded-full text-green-700">
              <HeartHandshake className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Community Support</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Every purchase on AgriGo directly funds regional farmers, keeping capital within local communities.
            </p>
          </div>

          <div className="space-y-3 flex flex-col items-center text-center">
            <div className="bg-green-50 p-4 rounded-full text-green-700">
              <Smile className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Organic Quality</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Look for our organic badge representing chemical-free, natural crop cultivating methods.
            </p>
          </div>
        </div>
      </div>

      {/* Dual Columns: Farmers vs Customers */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 gap-12">
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-4">
          <h3 className="text-2xl font-bold text-green-700">Benefits for Customers</h3>
          <ul className="space-y-3 text-slate-600 text-sm">
            <li className="flex gap-2 items-start">
              <span className="text-green-600 font-bold">•</span>
              <span>Access to seasonal vegetables, fruits, and organic staples not found in city retail shops.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-green-600 font-bold">•</span>
              <span>Transparent pricing showing exactly how much goes to the farmer vs delivery costs.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-green-600 font-bold">•</span>
              <span>Traceability—each product details which farm it was harvested on and the harvest date.</span>
            </li>
          </ul>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-4">
          <h3 className="text-2xl font-bold text-green-700">Benefits for Farmers</h3>
          <ul className="space-y-3 text-slate-600 text-sm">
            <li className="flex gap-2 items-start">
              <span className="text-green-600 font-bold">•</span>
              <span>Digital storefront accessible to local town and district populations without commission cuts.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-green-600 font-bold">•</span>
              <span>Ability to manage own inventory, set dynamic rates, and control logistics/shipping statuses.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-green-600 font-bold">•</span>
              <span>Secure Cash on Delivery or verified Online Payments with guaranteed payouts.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
export default About;
