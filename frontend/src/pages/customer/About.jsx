import { Link } from "react-router-dom";
import { ShieldCheck, Truck, Headphones, MapPin, Phone, CheckCircle2 } from "lucide-react";
import { TelegramIcon, TikTokIcon } from "../../components/SocialIcons";
import PageHero from "../../components/PageHero";

const About = () => (
  <>
    <PageHero
      title="About MicroTech Computers"
      subtitle="MicroTech Computers is a technology-focused business based in Addis Ababa, Ethiopia, specializing in computer sales, accessories, and professional computer maintenance services. Our goal is to provide quality technology products, reliable technical solutions, and excellent customer service."
    />

    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="bg-[#102536] p-8 rounded-2xl border border-[#19384B]">
          <div className="w-14 h-14 bg-[#079FE8]/20 rounded-xl flex items-center justify-center text-[#32B9FF] mb-6"><ShieldCheck size={28} /></div>
          <h3 className="font-semibold text-white mb-3">Our Mission</h3>
          <p className="text-[#A9B9C7] text-sm leading-relaxed">To provide quality technology products and reliable technical solutions at affordable prices to businesses and individuals across Ethiopia.</p>
        </div>
        <div className="bg-[#102536] p-8 rounded-2xl border border-[#19384B]">
          <div className="w-14 h-14 bg-[#079FE8]/20 rounded-xl flex items-center justify-center text-[#32B9FF] mb-6"><Truck size={28} /></div>
          <h3 className="font-semibold text-white mb-3">Our Vision</h3>
          <p className="text-[#A9B9C7] text-sm leading-relaxed">To become the most trusted computer sales and maintenance provider in Addis Ababa and beyond.</p>
        </div>
        <div className="bg-[#102536] p-8 rounded-2xl border border-[#19384B]">
          <div className="w-14 h-14 bg-[#079FE8]/20 rounded-xl flex items-center justify-center text-[#32B9FF] mb-6"><Headphones size={28} /></div>
          <h3 className="font-semibold text-white mb-3">Core Values</h3>
          <p className="text-[#A9B9C7] text-sm leading-relaxed">Quality products, professional support, affordable prices, reliable customer service, and trusted computer solutions.</p>
        </div>
      </div>

      <div className="mb-12">
        <h2 className="text-2xl font-bold text-white mb-6">Products &amp; Services</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            "Laptops & Desktop Computers",
            "Computer Accessories & Components",
            "Monitors, Keyboards & Mice",
            "Storage & Networking Devices",
            "Computer Maintenance & Repair",
            "Technical Support & Troubleshooting",
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 bg-[#102536] rounded-xl border border-[#19384B] p-4 hover:border-[#079FE8]/50 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#32B9FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
              <span className="text-[#A9B9C7] text-sm">{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#079FE8] rounded-2xl p-8 md:p-12 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Visit Us</h2>
        <p className="text-[#A9B9C7] mb-8">Megenagna, Metebaber Building, 2nd Floor, Addis Ababa, Ethiopia.</p>
        <div className="flex flex-col sm:flex-row justify-center gap-4 text-white">
          <a href="tel:0921778272" className="flex items-center gap-2"><Phone size={20} className="text-white" /> 0921778272</a>
          <a href="https://t.me/microtech22" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2"><TelegramIcon size={20} className="text-white" /> Telegram</a>
          <a href="https://www.tiktok.com/@micro_tech_computers" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2"><TikTokIcon size={20} className="text-white" /> TikTok</a>
        </div>
      </div>
    </div>
  </>
);

export default About;
