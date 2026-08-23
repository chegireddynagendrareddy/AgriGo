import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Phone, Mail, MapPin, Facebook, Twitter, Instagram } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Column 1 - Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="bg-green-600 p-2 rounded-lg text-white">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">
                Agri<span className="text-green-500">Go</span>
              </span>
            </Link>
            <p className="text-sm text-slate-400">
              Connecting local farmers directly to customers. Fresh agricultural products at transparent pricing, delivered straight to your door.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-slate-400 hover:text-green-500"><Facebook className="h-5 w-5" /></a>
              <a href="#" className="text-slate-400 hover:text-green-500"><Twitter className="h-5 w-5" /></a>
              <a href="#" className="text-slate-400 hover:text-green-500"><Instagram className="h-5 w-5" /></a>
            </div>
          </div>

          {/* Column 2 - Links */}
          <div>
            <h3 className="text-white font-semibold text-base mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="hover:text-green-500">Home</Link></li>
              <li><Link to="/shop" className="hover:text-green-500">Shop Marketplace</Link></li>
              <li><Link to="/categories" className="hover:text-green-500">Categories</Link></li>
              <li><Link to="/farmers" className="hover:text-green-500">Verified Farmers</Link></li>
              <li><Link to="/about" className="hover:text-green-500">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-green-500">Contact</Link></li>
            </ul>
          </div>

          {/* Column 3 - Categories */}
          <div>
            <h3 className="text-white font-semibold text-base mb-4">Categories</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/shop?category=Vegetables" className="hover:text-green-500">Fresh Vegetables</Link></li>
              <li><Link to="/shop?category=Fruits" className="hover:text-green-500">Seasonal Fruits</Link></li>
              <li><Link to="/shop?category=Grains" className="hover:text-green-500">Grains & Cereals</Link></li>
              <li><Link to="/shop?category=Organic Products" className="hover:text-green-500">Organic Produce</Link></li>
              <li><Link to="/shop?category=Dairy Products" className="hover:text-green-500">Fresh Dairy</Link></li>
            </ul>
          </div>

          {/* Column 4 - Contact Info */}
          <div className="space-y-3">
            <h3 className="text-white font-semibold text-base mb-4">Get in Touch</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <MapPin className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                <span>Vijayawada, Andhra Pradesh, India</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-5 w-5 text-green-500 shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-green-500 shrink-0" />
                <span>support@agrigo.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-6 flex flex-col md:flex-row justify-between items-center text-sm text-slate-500">
          <p>© {new Date().getFullYear()} AgriGo. All rights reserved.</p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <a href="#" className="hover:text-green-500">Privacy Policy</a>
            <a href="#" className="hover:text-green-500">Terms of Service</a>
            <a href="#" className="hover:text-green-500">Refund Policy</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
