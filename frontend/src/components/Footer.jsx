import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Clock, ShieldCheck, Truck, Headphones } from "lucide-react";
import { TelegramIcon, TikTokIcon } from "./SocialIcons";

const Footer = () => (
  <footer className="bg-dark text-white pt-12 pb-8 border-t border-gray-700">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <img src="/logo.jpg" alt="MicroTech Computers Logo" className="w-10 h-10 rounded-full object-cover" />
            <span className="font-bold text-xl tracking-tight">MicroTech <span className="text-primary">Computers</span></span>
          </div>
          <p className="text-gray-400 text-sm leading-relaxed mb-4 max-w-xs">
            Computer sales, accessories, and professional computer maintenance services in Addis Ababa, Ethiopia. Your trusted technology partner.
          </p>
          <div className="flex gap-4">
            <a href="https://www.tiktok.com/@micro_tech_computers" target="_blank" rel="noopener noreferrer" aria-label="MicroTech Computers on TikTok" className="group w-12 h-12 bg-[#EBF7FD] rounded-xl flex items-center justify-center hover:bg-[#00A8E8] transition-colors"><TikTokIcon size={22} className="text-[#00A8E8] group-hover:text-white" /></a>
            <a href="https://t.me/microtech22" target="_blank" rel="noopener noreferrer" aria-label="MicroTech Computers on Telegram" className="group w-12 h-12 bg-[#EBF7FD] rounded-xl flex items-center justify-center hover:bg-[#00A8E8] transition-colors"><TelegramIcon size={22} className="text-[#00A8E8] group-hover:text-white" /></a>
          </div>
        </div>
        <div>
          <h4 className="font-semibold mb-4">Quick Links</h4>
          <ul className="space-y-2 text-sm text-gray-400">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><Link to="/products" className="hover:text-white">Products</Link></li>
            <li><Link to="/services" className="hover:text-white">Services</Link></li>
            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-4">Categories</h4>
          <ul className="space-y-2 text-sm text-gray-400">
            <li>Laptops</li>
            <li>Desktop Computers</li>
            <li>Computer Accessories</li>
            <li>Monitors</li>
            <li>Keyboards and Mice</li>
            <li>Storage Devices</li>
            <li>Computer Components</li>
            <li>Other Accessories</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-4">Contact</h4>
          <ul className="space-y-3 text-sm text-gray-400">
            <li className="flex items-start gap-3"><MapPin size={16} className="mt-0.5 text-primary" /><a href="https://www.google.com/maps/search/?api=1&query=Megenagna%2C%20Metebaber%20Building%2C%202nd%20Floor%2C%20Addis%20Ababa%2C%20Ethiopia" target="_blank" rel="noopener noreferrer" className="hover:text-white">Megenagna, Metebaber Building, 2nd Floor, Addis Ababa, Ethiopia.</a></li>
            <li className="flex items-center gap-3"><Phone size={16} className="text-primary" /><a href="tel:0921778272" className="hover:text-white">0921778272</a></li>
            <li className="flex items-center gap-3"><TikTokIcon size={16} className="text-[#00A8E8]" /><a href="https://www.tiktok.com/@micro_tech_computers" target="_blank" rel="noopener noreferrer" className="text-[#00A8E8] hover:underline">TikTok</a></li>
            <li className="flex items-center gap-3"><TelegramIcon size={16} className="text-[#00A8E8]" /><a href="https://t.me/microtech22" target="_blank" rel="noopener noreferrer" className="text-[#00A8E8] hover:underline">Telegram</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-700 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-500">
        <p>&copy; {new Date().getFullYear()} MicroTech Computers. All rights reserved.</p>
        <div className="flex gap-6 text-sm text-gray-400">
          <span className="flex items-center gap-1"><ShieldCheck size={14} /> Secure Payments</span>
          <span className="flex items-center gap-1"><Truck size={14} /> Delivery Available</span>
          <span className="flex items-center gap-1"><Headphones size={14} /> 24/7 Support</span>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;

