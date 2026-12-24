import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import API from "../../services/api";
import ProductImage from "../../components/ProductImage";
import ProductGrid from "../../components/ProductGrid";
import PageHero from "../../components/PageHero";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";
import { Mail, Phone, Clock, ShieldCheck, Truck } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const { add } = useCart();
  const { t } = useLanguage();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setProduct(null);
    setRelatedProducts([]);
    setLoadingRelated(false);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });

    const getProducts = (response) => {
      const data = response.data?.data;
      if (Array.isArray(data?.data)) return data.data;
      if (Array.isArray(data)) return data;
      return [];
    };

    const loadProduct = async () => {
      let currentProduct = null;
      try {
        const response = await API.get(`/products/${id}`);
        if (!active) return;

        currentProduct = response.data?.data || null;
        setProduct(currentProduct);
        setSelectedImage(0);
      } catch (error) {
        if (active) {
          console.error("Failed to load product details", error);
        }
      } finally {
        if (active) setLoading(false);
      }

      if (!active || !currentProduct) return;

      setLoadingRelated(true);
      try {
        let related = [];
        if (currentProduct.category_id) {
          try {
            const relatedResponse = await API.get(
              `/products/public?category=${encodeURIComponent(currentProduct.category_id)}&limit=12&sort=created_at&order=DESC`
            );
            related = getProducts(relatedResponse);
          } catch (error) {
            console.error("Failed to load related products by category", error);
          }
        }

        related = related.filter((item) => String(item.id) !== String(currentProduct.id));
        if (related.length === 0) {
          try {
            const fallbackResponse = await API.get("/products/public?limit=12&sort=created_at&order=DESC");
            related = getProducts(fallbackResponse).filter(
              (item) => String(item.id) !== String(currentProduct.id)
            );
          } catch (error) {
            console.error("Failed to load recommended products", error);
          }
        }

        if (active) setRelatedProducts(related.slice(0, 4));
      } catch (error) {
        if (active) console.error("Failed to load recommended products", error);
      } finally {
        if (active) setLoadingRelated(false);
      }
    };

    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <>
        <div className="max-w-7xl mx-auto px-4 py-20 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#079FE8]"></div>
        </div>
      </>
    );
  }
  if (!product) {
    return (
      <>
        <div className="max-w-7xl mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold text-white">{t("Product not found")}</h2>
          <Link to="/products" className="mt-4 inline-block px-6 py-2.5 bg-[#079FE8] text-white rounded-xl font-medium hover:bg-[#32B9FF] transition-colors">{t("Back to Products")}</Link>
        </div>
      </>
    );
  }

  const images = product.images || [];
  const specs = product.specifications || [];
  const isInStock = (product.available_quantity ?? product.stock_quantity ?? 0) > 0;
  const rating = product.rating || 0;
  const hasRating = (product.rating_count ?? 0) > 0;
  const mainImage = images[selectedImage]?.image_url || images[0]?.image_url || null;

  const addToCart = () => {
    add({ ...product, quantity: qty });
    toast.success("Added to cart");
  };

  const buyNow = () => {
    add({ ...product, quantity: qty });
    navigate("/checkout");
  };

  return (
    <>
      <PageHero
        title={product.name}
        subtitle={product.short_description || product.description}
      />
      <section className="bg-[#071521] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="mb-6 text-sm text-[#A9B9C7]">
            <Link to="/products" className="text-[#32B9FF] hover:text-[#079FE8]">{t("Products")}</Link> <span className="mx-1">/</span> <span className="text-white">{product.name}</span>
          </nav>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-4">
              <div className="relative group">
                {mainImage ? (
                  <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#0B1D2B] border border-[#19384B]">
                    <ProductImage src={mainImage} alt={product.name} className="w-full h-full object-contain transition-transform duration-700 ease-out group-hover:scale-105" fit="contain" loading="eager" />
                  </div>
                ) : (
                  <div className="aspect-video bg-[#0B1D2B] rounded-2xl border border-[#19384B] flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="5" r="1"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><line x1="12" y1="7" x2="12" y2="12"/><line x1="12" y1="17" x2="12" y2="12"/></svg>
                  </div>
                )}
                {images.length > 1 && (
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-2 snap-x snap-mandatory">
                    {images.map((img, i) => (
                      <button
                        type="button"
                        key={i}
                        aria-label={`Show product image ${i + 1}`}
                        aria-pressed={selectedImage === i}
                        className={`aspect-square w-20 shrink-0 snap-start rounded-xl overflow-hidden border-2 ${selectedImage === i ? "border-[#079FE8]" : "border-transparent"} cursor-pointer hover:border-[#079FE8] transition-all`}
                        onClick={() => setSelectedImage(i)}
                      >
                        <ProductImage src={img.image_url} alt="" className="w-full h-full object-cover" fit="cover" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-start gap-3 mb-2">
                <span className="text-xs font-medium text-[#32B9FF] bg-[#079FE8]/10 px-2 py-0.5 rounded uppercase">{product.condition}</span>
                <span className={`text-xs font-medium ${isInStock ? "text-green-600" : "text-red-500"}`}>{isInStock ? "In Stock" : "Out of Stock"}</span>
              </div>
              <p className="text-[#A9B9C7] text-sm">{product.short_description || product.description}</p>
              <div className="flex items-baseline gap-4 mb-2">
                <span className="text-3xl font-bold text-[#079FE8]">Br {Number(product.selling_price).toLocaleString()}</span>
                {product.discount_price && <span className="text-xl text-[#A9B9C7] line-through">Br {Number(product.discount_price).toLocaleString()}</span>}
                <span className="text-xs font-medium text-gray-500 bg-[#102536] px-2 py-0.5 rounded border border-[#19384B]">SKU: {product.sku}</span>
              </div>
              <div className="space-y-3">
                <p className="text-sm text-[#A9B9C7]"><strong>{t("Brand:")}</strong> {product.brand}</p>
                <p className="text-sm text-[#A9B9C7]"><strong>{t("Model:")}</strong> {product.model}</p>
                <p className="text-sm text-[#A9B9C7]"><strong>{t("Category:")}</strong> {product.category_name}</p>
                <p className="text-sm text-[#A9B9C7]"><strong>{t("Warranty:")}</strong> {product.warranty_period || "N/A"}</p>
                <p className="text-sm text-[#A9B9C7]"><strong>{t("Available:")}</strong> {product.available_quantity ?? product.stock_quantity ?? 0} {t("units")}</p>
              </div>

              {specs.length ? (
                <div className="bg-[#102536] p-6 rounded-xl border border-[#19384B]">
                  <h3 className="font-semibold text-white mb-4">{t("Technical Specifications")}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {specs.map((s) => (
                      <div key={s.id} className="bg-[#0B1D2B] p-3 rounded-lg border border-[#19384B]/50">
                        <p className="text-xs text-[#A9B9C7] uppercase">{s.spec_key}</p>
                        <p className="text-sm text-white">{s.spec_value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="bg-[#102536] p-6 rounded-xl border border-[#19384B]">
                <h3 className="font-semibold text-white mb-4">{t("Order")}</h3>
                <div className="flex items-center gap-4 mb-4">
                  <label className="label w-24 text-sm text-[#A9B9C7]">{t("Quantity")}</label>
                  <div className="flex items-center gap-2 border border-[#19384B] rounded-lg overflow-hidden">
                    <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-10 h-10 bg-[#0B1D2B] flex items-center justify-center hover:bg-[#102536]/50 text-white">-</button>
                    <input type="number" value={qty} onChange={(e) => setQty(Math.max(1, Math.min(parseInt(e.target.value) || 1, isInStock ? (product.available_quantity ?? product.stock_quantity ?? 0) : 1)))} className="w-16 text-center border-x border-[#19384B] focus:outline-none text-white bg-transparent" readOnly />
                    <button onClick={() => setQty((q) => Math.min(isInStock ? (product.available_quantity ?? product.stock_quantity ?? 0) : 1, q + 1))} className="w-10 h-10 bg-[#0B1D2B] flex items-center justify-center hover:bg-[#102536]/50 text-white">+</button>
                  </div>
                  <span className="text-xs text-[#A9B9C7]">{t("Max")}: {product.available_quantity ?? product.stock_quantity ?? 0}</span>
                </div>
                <button
                  onClick={addToCart}
                  disabled={!isInStock}
                  className="w-full py-3 rounded-xl font-semibold text-white bg-[#079FE8] hover:bg-[#32B9FF] hover:shadow-[0_0_20px_rgba(7,159,232,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="5" r="1"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><line x1="12" y1="7" x2="12" y2="12"/><line x1="12" y1="17" x2="12" y2="12"/></svg>
                  {t("Add to Cart")}
                </button>
                <button type="button" onClick={buyNow} disabled={!isInStock} className="w-full py-3 rounded-xl font-semibold text-center block border border-[#079FE8] text-[#079FE8] hover:bg-[#079FE8] hover:text-white transition-colors mt-3 disabled:opacity-50 disabled:cursor-not-allowed">{t("Buy Now")}</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#0B1D2B] py-16 border-t border-[#19384B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-white mb-8 text-center">{t("Related Products")}</h2>
          {relatedProducts.length > 0 ? (
            <ProductGrid products={relatedProducts} />
          ) : loadingRelated ? (
            <p className="text-center text-[#A9B9C7]">Loading related products...</p>
          ) : (
            <p className="text-center text-[#A9B9C7]">{t("No related products available.")}</p>
          )}
        </div>
      </section>
    </>
  );
};

export default ProductDetails;
