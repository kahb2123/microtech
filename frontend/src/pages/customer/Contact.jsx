import { useState } from "react";
import { Link } from "react-router-dom";
import API from "../../services/api";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import { TelegramIcon, TikTokIcon } from "../../components/SocialIcons";

const Contact = () => {
  const address = "Megenagna, Metebaber Building, 2nd Floor, Addis Ababa, Ethiopia";
  const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const [form, setForm] = useState({ name: "", phone: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await API.post("/contacts", form);
      setSent(true);
    } catch (err) {
      alert("Failed to send message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light">
      <Navbar />
      <Hero
        title="Contact Us"
        subtitle="Have a question or need technical support? Reach out to MicroTech Computers today."
        buttons={[
          { label: "Shop Products", to: "/products", primary: false },
          { label: "Send Message", to: "/contact", primary: true },
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <h2 className="text-2xl font-bold text-dark mb-2">Contact MicroTech Computers</h2>
              <p className="text-gray-600 text-sm">Have a question or need technical support? Reach out to us.</p>
            </div>
            <div className="space-y-5">
              {[
                { icon: <MapPin size={22} className="text-[#00A8E8]" />, title: "Address", text: address, href: mapsSearchUrl },
                { icon: <Phone size={22} className="text-[#00A8E8]" />, title: "Phone", text: <a href="tel:0921778272" className="text-[#00A8E8] hover:underline">0921778272</a>, href: null },
                { icon: <TikTokIcon size={22} />, title: "TikTok", href: "https://www.tiktok.com/@micro_tech_computers" },
                { icon: <TelegramIcon size={22} />, title: "Telegram", href: "https://t.me/microtech22" },
              ].map((item, i) => {
                const Card = item.href ? "a" : "div";
                const cardProps = item.href
                  ? { href: item.href, target: "_blank", rel: "noopener noreferrer" }
                  : {};
                return (
                  <Card key={i} {...cardProps} className="flex items-start gap-3 bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:bg-[#EBF7FD] transition-colors block">
                    <div className="w-12 h-12 bg-[#EBF7FD] rounded-xl flex items-center justify-center shrink-0">{item.icon}</div>
                    <div>
                      <div className="font-semibold text-dark text-sm">{item.title}</div>
                      {item.text && <div className={`text-[#00A8E8] text-sm ${item.href ? "hover:underline" : ""}`}>{item.text}</div>}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <iframe
                title="Google Maps: Megenagna, Metebaber Building, Addis Ababa"
                src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
                className="w-full h-64 border-b border-gray-100"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="p-6">
                {sent ? (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 mx-auto mb-4"><Send size={28} /></div>
                    <h3 className="text-lg font-bold text-dark">Message Sent!</h3>
                    <p className="text-gray-600 mt-2">Thank you for contacting MicroTech Computers. We will get back to you shortly.</p>
                    <Link to="/" className="mt-4 inline-block text-primary font-medium hover:underline">Return to Home</Link>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <h3 className="text-lg font-bold text-dark mb-2">Send us a message</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="label">Full Name</label>
                        <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" required />
                      </div>
                      <div>
                        <label className="label">Phone Number</label>
                        <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="09xx xxx xxx" required />
                      </div>
                    </div>
                    <div>
                      <label className="label">Email</label>
                      <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@example.com" />
                    </div>
                    <div>
                      <label className="label">Subject</label>
                      <input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Product inquiry" required />
                    </div>
                    <div>
                      <label className="label">Message</label>
                      <textarea className="input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows="4" placeholder="How can we help you?" required />
                    </div>
                    <button type="submit" disabled={submitting} className="w-auto btn-primary py-2.5 px-8">
                      {submitting ? "Sending..." : <><Send size={18} className="mr-2" /> Send Message</>}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Contact;

