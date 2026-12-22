import { Link } from "react-router-dom";
import { RefreshCw, ShieldCheck, Headphones, Truck, Cpu, Laptop, Monitor, Wrench, Phone, ShoppingCart } from "lucide-react";
import { TelegramIcon, TikTokIcon } from "../../components/SocialIcons";
import PageHero from "../../components/PageHero";

const Services = () => (
  <>
    <PageHero
      title="Our Services"
      subtitle="MicroTech Computers provides quality computers, accessories sales, and professional computer maintenance and repair services in Addis Ababa, Ethiopia."
    />

    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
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
          <div key={i} className="bg-[#102536] p-6 rounded-2xl border border-[#19384B] hover:border-[#079FE8]/50 hover:shadow-[0_0_30px_rgba(7,159,232,0.15)] transition-all">
            <div className="w-12 h-12 bg-[#079FE8]/20 rounded-xl flex items-center justify-center text-[#32B9FF] mb-4">{service.icon}</div>
            <h3 className="font-semibold text-white text-lg mb-2">{service.title}</h3>
            <p className="text-[#A9B9C7] text-sm leading-relaxed">{service.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 bg-[#32B9FF]/10 rounded-2xl p-8 md:p-12 border border-[#32B9FF]/20 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Contact for Service</h2>
        <p className="text-[#A9B9C7] mb-8">Need computer repair or maintenance? Get in touch with our team today.</p>
        <div className="flex flex-col sm:flex-row justify-center gap-4 text-white">
          <a href="tel:0921778272" className="flex items-center gap-2"><Phone size={20} className="text-white" /> 0921778272</a>
          <a href="https://t.me/microtech22" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2"><TelegramIcon size={20} className="text-white" /> Telegram</a>
          <a href="https://www.tiktok.com/@micro_tech_computers" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2"><TikTokIcon size={20} className="text-white" /> TikTok</a>
          <Link to="/contact" className="px-8 py-3 rounded-xl font-semibold border border-[#079FE8] text-[#079FE8] hover:bg-[#079FE8] hover:text-white transition-colors">Contact Us</Link>
        </div>
      </div>
    </div>
  </>
);

export default Services;
