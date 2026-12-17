import { Link } from "react-router-dom";
import { ShoppingCart, Mail, Phone } from "lucide-react";

const Hero = ({ title, subtitle, buttons, imageClass = "bg-[linear-gradient(to_right,#079FE8,#087DC5)]" }) => (
  <section className={`relative overflow-hidden ${imageClass} py-16 lg:py-24`}>
    <div className="absolute inset-0 opacity-20 bg-[url('https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1600&q=80')] bg-cover bg-center"></div>
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
      <h1 className="text-3xl md:text-5xl font-bold text-white mb-4">{title}</h1>
      <p className="text-lg md:text-xl text-blue-100 mb-8 max-w-2xl mx-auto leading-relaxed">{subtitle}</p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        {buttons.map((btn, i) => (
          <Link key={i} to={btn.to} className={btn.primary ? "btn-primary px-8 py-3 text-lg" : "btn-outline px-8 py-3 text-lg"}>
            {btn.label}
          </Link>
        ))}
      </div>
    </div>
  </section>
);

export default Hero;
