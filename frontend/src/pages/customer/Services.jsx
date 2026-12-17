import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import { RefreshCw, ShieldCheck, Headphones, Truck, Cpu, Laptop, Monitor, Wrench, Phone, ShoppingCart } from "lucide-react";
import { TelegramIcon, TikTokIcon } from "../../components/SocialIcons";

const Services = () => (
  <div className="min-h-screen bg-light">
    <Navbar />
    <Hero
      title="Our Services"
      subtitle="MicroTech Computers provides quality computers, accessories sales, and professional computer maintenance and repair services in Addis Ababa, Ethiopia."
      buttons={[
        { label: "Shop Products", to: "/products", primary: true },
        { label: "Contact for Service", to: "/contact", primary: false },
      ]}
    />
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-xl border border-gray-100 p-8 lg:p-12 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: "Computer Maintenance",
              icon: <RefreshCw size={24} />,
              desc: "Routine system checks, cleaning, and performance optimization to keep your computer running smoothly."
            },
            {
              title: "Computer & Accessories Sales",
              icon: <ShoppingCart size={24} />,
              desc: "Quality computers, laptops, desktops, monitors, keyboards, mice, storage, and other computer accessories at affordable prices."
            },
            {
              title: "Laptop Repair",
              icon: <Laptop size={24} />,
              desc: "Screen replacement, keyboard repair, battery service, and motherboard diagnostics for all laptop brands."
            },
            {
              title: "Desktop Computer Repair",
              icon: <Cpu size={24} />,
              desc: "Hardware troubleshooting, component replacement, and system assembly for desktop PCs and workstations."
            },
            {
              title: "Hardware Installation",
              icon: <Wrench size={24} />,
              desc: "Professional installation of RAM, storage, graphics cards, and other internal components."
            },
            {
              title: "Software Installation",
              icon: <ShieldCheck size={24} />,
              desc: "Operating system installation, drivers, antivirus, and application software setup and configuration."
            },
            {
              title: "Computer Troubleshooting",
              icon: <Headphones size={24} />,
              desc: "Diagnosis and resolution of software conflicts, boot issues, connectivity problems, and system errors."
            },
            {
              title: "Computer Upgrades",
              icon: <Truck size={24} />,
              desc: "Memory, storage, and processor upgrades to improve your computer's speed and performance."
            },
            {
              title: "Technical Support",
              icon: <Monitor size={24} />,
              desc: "Ongoing technical assistance and remote support for homes and businesses across Addis Ababa."
            },
          ].map((service, i) => (
            <div key={i} className="card p-6 hover:shadow-md transition-shadow group">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-4 group-hover:bg-primary group-hover:text-white transition-colors">
                {service.icon}
              </div>
              <h3 className="font-semibold text-dark text-lg mb-2 group-hover:text-primary transition-colors">{service.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{service.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 bg-primary rounded-xl p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Contact for Service</h2>
          <p className="text-blue-100 mb-6">Need computer repair or maintenance? Get in touch with our team today.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-4 text-white">
            <a href="tel:0921778272" className="flex items-center gap-2"><Phone size={18} className="text-white" /> 0921778272</a>
            <a href="https://t.me/microtech22" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2"><TelegramIcon size={18} className="text-white" /> Telegram</a>
            <a href="https://www.tiktok.com/@micro_tech_computers" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2"><TikTokIcon size={18} className="text-white" /> TikTok</a>
            <Link to="/contact" className="btn-outline px-8 py-3 text-lg inline-flex items-center justify-center">Contact Us</Link>
          </div>
        </div>
      </div>
    </div>
    <Footer />
  </div>
);

export default Services;
