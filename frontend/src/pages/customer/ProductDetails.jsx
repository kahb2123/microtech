import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import API from "../../services/api";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import { ShoppingCart, Mail, Phone, Clock, ShieldCheck, Truck, HardDrive, Cpu, Monitor, Barcode, Layout } from "lucide-react";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";
import ProductImage from "../../components/ProductImage";

const ProductDetails = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const { add } = useCart();

  useEffect(() => {
    API.get(`/products/${id}`).then((r) => {
      setProduct(r.data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-light">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-20 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
      <Footer />
    </div>
  );
  if (!product) return (
    <div className="min-h-screen bg-light">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-dark">Product not found</h2>
        <Link to="/products" className="btn-primary mt-4">Back to Products</Link>
      </div>
      <Footer />
    </div>
  );

  const images = product.images || [];
  const specs = product.specifications || [];

  return (
    <div className="min-h-screen bg-light">
      <Navbar />
      <Hero
        title="Product Details"
        subtitle="View complete product specifications, pricing, and place your order."
        buttons={[
          { label: "Back to Products", to: "/products", primary: false },
          { label: "Contact Us", to: "/contact", primary: false },
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <nav className="mb-6 text-sm text-gray-500">
            <Link to="/products" className="text-primary hover:underline">Products</Link> <span className="mx-1 text-gray-300">&gt;</span> <span className="text-dark">{product.name}</span>
        </nav>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="relative group">
              {images[0] ? (
                <ProductImage src={images[0].image_url} alt={product.name} className="w-full h-64 object-cover rounded-xl bg-gray-100" />
              ) : (
                <div className="w-full h-64 bg-gray-100 rounded-xl flex items-center justify-center text-gray-400">No Image</div>
              )}
              {images.length > 1 && (
                <div className="absolute bottom-2 left-2 flex gap-2">
                  {images.slice(0, 4).map((img, i) => (
                    <ProductImage key={i} src={img.image_url} alt="" className="w-10 h-10 rounded object-cover border-2 border-transparent hover:border-primary cursor-pointer opacity-60 group-hover:opacity-100" />
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {images.map((img, i) => (
                <ProductImage key={i} src={img.image_url} alt="" className="w-full h-20 object-cover rounded-lg border border-gray-200 hover:border-primary cursor-pointer opacity-60 hover:opacity-100" />
              ))}
            </div>
          </div>
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-start gap-3 mb-2">
              <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded uppercase">{product.condition}</span>
              <span className={`text-xs font-medium ${product.available_quantity > 0 ? "text-green-600" : "text-red-600"}`}>{product.available_quantity > 0 ? "In Stock" : "Out of Stock"}</span>
            </div>
            <h1 className="text-3xl font-bold text-dark">{product.name}</h1>
            <p className="text-gray-600 text-sm">{product.short_description || product.description}</p>
            <div className="flex items-baseline gap-4 mb-2">
              <span className="text-2xl font-bold text-dark">Br {Number(product.selling_price).toLocaleString()}</span>
              {product.discount_price && <span className="text-lg text-gray-400 line-through">Br {Number(product.discount_price).toLocaleString()}</span>}
              <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">SKU: {product.sku}</span>
            </div>
            <div className="space-y-3">
              <p className="text-sm text-gray-600"><strong>Brand:</strong> {product.brand}</p>
              <p className="text-sm text-gray-600"><strong>Model:</strong> {product.model}</p>
              <p className="text-sm text-gray-600"><strong>Category:</strong> {product.category_name}</p>
              <p className="text-sm text-gray-600"><strong>Warranty:</strong> {product.warranty_period || "N/A"}</p>
              <p className="text-sm text-gray-600"><strong>Available:</strong> {product.available_quantity} units</p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-100">
              <h3 className="font-semibold text-dark mb-4">Technical Specifications</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {specs.length ? specs.map((s) => (
                  <div key={s.id} className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-500 uppercase">{s.spec_key}</p>
                    <p className="text-sm text-dark">{s.spec_value}</p>
                  </div>
                )) : (
                  <p className="text-gray-500 text-sm">No specifications available.</p>
                )}
              </div>
            </div>

            {product.available_quantity > 0 ? (
              <div className="bg-white p-6 rounded-xl border border-gray-100">
                <h3 className="font-semibold text-dark mb-4">Order</h3>
                <div className="flex items-center gap-4 mb-4">
                  <label className="label w-24">Quantity</label>
                  <div className="flex items-center gap-2 border border-gray-200 rounded-lg overflow-hidden">
                    <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-10 h-10 bg-gray-50 flex items-center justify-center hover:bg-gray-100">-</button>
                    <input type="number" value={qty} onChange={(e) => setQty(Math.max(1, Math.min(parseInt(e.target.value) || 1, product.available_quantity)))} className="w-16 text-center border-x border-gray-200 focus:outline-none" readOnly />
                    <button onClick={() => setQty((q) => Math.min(product.available_quantity, q + 1))} className="w-10 h-10 bg-gray-50 flex items-center justify-center hover:bg-gray-100">+</button>
                  </div>
                  <span className="text-xs text-gray-500">Max: {product.available_quantity}</span>
                </div>
                <button onClick={() => { add({ ...product, quantity: qty }); toast.success("Added to cart"); }} className="w-full btn-primary py-3">
                  <ShoppingCart size={18} className="mr-2" /> Add to Cart
                </button>
                <Link to="/checkout" className="w-full btn-outline py-3 text-center mt-3 block">Order Now</Link>
              </div>
            ) : (
              <div className="bg-red-50 p-6 rounded-xl border border-red-100">
                <h3 className="font-semibold text-red-800 mb-2">Out of Stock</h3>
                <p className="text-red-600 text-sm">This product is currently unavailable.</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-16">
          <h2 className="text-2xl font-bold text-dark mb-6">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { name: "Related Product 1", price: 45000 },
              { name: "Related Product 2", price: 32000 },
              { name: "Related Product 3", price: 28000 },
              { name: "Related Product 4", price: 51000 },
            ].map((p, i) => (
              <div key={i} className="card p-5">
                <div className="h-32 bg-gray-100 rounded-lg mb-3 flex items-center justify-center text-gray-400">Related</div>
                <h3 className="font-semibold text-dark">{p.name}</h3>
                <p className="text-lg font-bold text-dark mt-2">Br {p.price.toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
        <Footer />
      </div>
    </div>
  );
};

export default ProductDetails;

