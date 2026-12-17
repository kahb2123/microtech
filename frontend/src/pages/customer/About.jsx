import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import { ShieldCheck, Truck, Headphones, MapPin, Phone, CheckCircle2 } from "lucide-react";
import { TelegramIcon, TikTokIcon } from "../../components/SocialIcons";

const About = () => (
  <div className="min-h-screen bg-light">
    <Navbar />
    <Hero
      title="About Us"
      subtitle="Learn more about MicroTech Computers, our mission, and our commitment to quality technology solutions in Addis Ababa, Ethiopia."
      buttons={[
        { label: "Shop Products", to: "/products", primary: true },
        { label: "Contact Us", to: "/contact", primary: false },
      ]}
    />
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-xl border border-gray-100 p-8 lg:p-12 shadow-sm">
        <h1 className="text-3xl font-bold text-dark mb-6">About MicroTech Computers</h1>
        <p className="text-gray-600 text-lg mb-6 leading-relaxed">
          MicroTech Computers is a technology-focused business based in Addis Ababa, Ethiopia, specializing in computer sales, accessories, and professional computer maintenance services. Our goal is to provide quality technology products, reliable technical solutions, and excellent customer service.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
          <div className="p-6 bg-light rounded-xl border border-gray-100">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-4"><ShieldCheck size={24} /></div>
            <h3 className="font-semibold text-dark mb-2">Our Mission</h3>
            <p className="text-sm text-gray-600 leading-relaxed">To provide quality technology products and reliable technical solutions at affordable prices to businesses and individuals across Ethiopia.</p>
          </div>
          <div className="p-6 bg-light rounded-xl border border-gray-100">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-4"><Truck size={24} /></div>
            <h3 className="font-semibold text-dark mb-2">Our Vision</h3>
            <p className="text-sm text-gray-600 leading-relaxed">To become the most trusted computer sales and maintenance provider in Addis Ababa and beyond.</p>
          </div>
          <div className="p-6 bg-light rounded-xl border border-gray-100">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-4"><Headphones size={24} /></div>
            <h3 className="font-semibold text-dark mb-2">Core Values</h3>
            <p className="text-sm text-gray-600 leading-relaxed">Quality products, professional support, affordable prices, reliable customer service, and trusted computer solutions.</p>
          </div>
        </div>

        <div className="mb-10">
          <h2 className="text-xl font-bold text-dark mb-4">Products &amp; Services</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /><span className="text-gray-700">Laptops &amp; Desktop Computers</span></div>
            <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /><span className="text-gray-700">Computer Accessories &amp; Components</span></div>
            <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /><span className="text-gray-700">Monitors, Keyboards &amp; Mice</span></div>
            <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /><span className="text-gray-700">Storage &amp; Networking Devices</span></div>
            <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /><span className="text-gray-700">Computer Maintenance &amp; Repair</span></div>
            <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /><span className="text-gray-700">Technical Support &amp; Troubleshooting</span></div>
          </div>
        </div>

        <div className="bg-primary rounded-xl p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Visit Us</h2>
          <p className="text-blue-100 mb-6">Megenagna, Metebaber Building, 2nd Floor, Addis Ababa, Ethiopia.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-4 text-white">
            <a href="tel:0921778272" className="flex items-center gap-2"><Phone size={18} className="text-white" /> 0921778272</a>
            <a href="https://t.me/microtech22" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2"><TelegramIcon size={18} className="text-white" /> Telegram</a>
            <a href="https://www.tiktok.com/@micro_tech_computers" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2"><TikTokIcon size={18} className="text-white" /> TikTok</a>
          </div>
        </div>
      </div>
    </div>
    <Footer />
  </div>
);

export default About;

