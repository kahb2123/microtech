import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API from "../../services/api";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { ArrowRight, Truck, ShieldCheck, Headphones, Medal, RefreshCw } from "lucide-react";
import { toast } from "react-hot-toast";
import { useCart } from "../../hooks/useCart";
import ProductImage from "../../components/ProductImage";

const Home = () => {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { add } = useCart();

  useEffect(() => {
    const load = async () => {
      try {
        const [catRes, prodRes] = await Promise.all([
          API.get("/categories"),
          API.get("/products/public?limit=8"),
        ]);
        setCategories(catRes.data.data || catRes.data);
        setProducts(prodRes.data.data?.data || prodRes.data.data || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const addToCart = (p) => {
    add(p);
    toast.success("Added to cart");
  };

  return (
    <div className="min-h-screen bg-light">
      <Navbar />
      {loading ? (
        <div className="flex h-[60vh] items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
      ) : (
        <>
          <section className="relative overflow-hidden bg-[linear-gradient(to_right,#079FE8,#087DC5)] py-20 lg:py-32">
            <div className="absolute inset-0 opacity-20 bg-[url('https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1600&q=80')] bg-cover bg-center"></div>
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
              <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">Your Trusted Technology Partner</h1>
              <p className="text-lg md:text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
                Discover quality computers, laptops, accessories, and professional computer maintenance services at MicroTech Computers.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/products" className="btn-primary px-8 py-3 text-lg">Explore Products</Link>
                <Link to="/contact" className="btn-outline px-8 py-3 text-lg">Contact Us</Link>
              </div>
            </div>
          </section>

          <section className="py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-dark">Featured Categories</h2>
                <Link to="/products" className="text-sm font-medium text-primary">View all</Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {categories.slice(0, 8).map((c) => (
                  <Link key={c.id} to={`/products?category=${c.id}`} className="group card p-6 text-center hover:border-primary">
                    <div className="w-12 h-12 bg-light rounded-lg flex items-center justify-center mx-auto mb-3 group-hover:bg-primary group-hover:text-white transition-colors">
                      <span className="text-lg">{c.name.charAt(0)}</span>
                    </div>
                    <h3 className="font-semibold text-dark">{c.name}</h3>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="py-16 bg-light">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-dark">Featured Products</h2>
                <Link to="/products" className="text-sm font-medium text-primary">View all</Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {products.map((p) => (
                  <div key={p.id} className="card group">
                    {p.images?.[0] ? (
                      <ProductImage src={p.images[0].image_url} alt={p.name} className="h-48 w-full object-cover bg-gray-100" />
                    ) : (
                      <div className="h-48 bg-gray-100 flex items-center justify-center text-gray-400">No Image</div>
                    )}
                    <div className="p-5">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">{p.condition}</span>
                        <span className={`text-xs font-medium ${p.available_quantity > 0 ? "text-green-600" : "text-red-600"}`}>{p.available_quantity > 0 ? "In Stock" : "Out of Stock"}</span>
                      </div>
                      <Link to={`/products/${p.id}`} className="block mb-2">
                        <h3 className="font-semibold text-dark group-hover:text-primary">{p.name}</h3>
                      </Link>
                      <p className="text-xs text-gray-500 mb-3">{p.brand}</p>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-lg font-bold text-dark">Br {Number(p.selling_price).toLocaleString()}</span>
                        {p.discount_price && <span className="text-sm text-gray-400 line-through">Br {Number(p.discount_price).toLocaleString()}</span>}
                      </div>
                      <button onClick={() => addToCart(p)} disabled={p.available_quantity <= 0} className="w-full btn-primary disabled:cursor-not-allowed disabled:opacity-50">Add to Cart</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <h2 className="text-2xl font-bold text-dark mb-10">Our Services</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  "Computer Maintenance", "Laptop Repair", "Desktop Computer Repair",
                  "Computer Troubleshooting", "Computer Upgrades", "Technical Support"
                ].map((service, i) => (
                  <div key={i} className="card p-6">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-3">
                      <RefreshCw size={20} />
                    </div>
                    <h3 className="font-semibold text-dark">{service}</h3>
                  </div>
                ))}
              </div>
              <div className="mt-10 flex justify-center">
                <Link to="/contact" className="btn-primary">Contact for Service</Link>
              </div>
            </div>
          </section>

          <section className="py-16 bg-light">
            <div className="max-w-3xl mx-auto px-4 text-center">
              <h2 className="text-3xl font-bold text-dark mb-6">Why Choose MicroTech Computers?</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  { title: "Quality Products", icon: <ShieldCheck size={24} />, desc: "Genuine computers and accessories from trusted brands." },
                  { title: "Professional Support", icon: <Headphones size={24} />, desc: "Expert technical support and maintenance services." },
                  { title: "Affordable Prices", icon: <Medal size={24} />, desc: "Competitive pricing with great value for money." },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary shrink-0">{item.icon}</div>
                    <div>
                      <h3 className="font-semibold text-dark">{item.title}</h3>
                      <p className="text-sm text-gray-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="py-20 bg-primary">
            <div className="max-w-4xl mx-auto px-4 text-center">
              <h2 className="text-3xl font-bold text-white mb-4">Looking for the Right Computer or Accessories?</h2>
              <p className="text-blue-100 mb-8">Visit us in Addis Ababa or contact us today.</p>
              <Link to="/contact" className="btn-outline px-8 py-3 text-lg">Contact MicroTech Computers</Link>
            </div>
          </section>
          <Footer />
        </>
      )}
    </div>
  );
};

export default Home;
