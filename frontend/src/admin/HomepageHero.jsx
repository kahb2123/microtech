import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import { Link } from "react-router-dom";
import API from "../services/api";
import { Monitor, Image, Eye, Trash2, Save, ArrowRight } from "lucide-react";
import { getImageUrl } from "../utils/imageUrl";

const AdminHomepageHero = () => {
  const [hero, setHero] = useState(null);
  const [heroSectionId, setHeroSectionId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [desktopImage, setDesktopImage] = useState("");
  const [mobileImage, setMobileImage] = useState("");
  const [desktopFile, setDesktopFile] = useState(null);
  const [mobileFile, setMobileFile] = useState(null);
  const [existingDesktopUrl, setExistingDesktopUrl] = useState("");
  const [existingMobileUrl, setExistingMobileUrl] = useState("");
  const [form, setForm] = useState({
    badge_text: "", main_heading: "", highlighted_text: "", subtitle: "",
    primary_button_text: "", primary_button_url: "",
    secondary_button_text: "", secondary_button_url: "",
    image_position: "right", image_size: "large", is_enabled: true
  });

  const loadHero = async () => {
    try {
      // Fetch sections to get the hero section ID (backend keys sections by id, not key)
      const secRes = await API.get("/homepage/sections");
      const sections = secRes.data?.data?.data || secRes.data?.data || [];
      const heroSection = sections.find((s) => s.section_key === "hero");
      setHeroSectionId(heroSection ? heroSection.id : null);

      // Fetch items for the hero section
      if (heroSection?.id) {
        const itemsRes = await API.get(`/homepage/sections/${heroSection.id}/items`);
        const items = itemsRes.data?.data?.data || itemsRes.data?.data || [];
        setHero(items);
      }

      // Fetch image/layout settings
      const setRes = await API.get("/homepage/settings");
      const settings = setRes.data?.data || setRes.data || [];
      const getSetting = (key) => settings.find((s) => s.setting_key === key)?.setting_value || "";

      if (heroSection) {
        setForm((prev) => ({
          ...prev,
          main_heading: heroSection.section_title || prev.main_heading,
          subtitle: heroSection.section_subtitle || prev.subtitle,
          is_enabled: !!heroSection.is_enabled,
          image_position: getSetting("hero_image_position") || "right",
          image_size: getSetting("hero_image_size") || "large",
        }));
      }
      setExistingDesktopUrl(getSetting("hero_image_url") || "");
      setExistingMobileUrl(getSetting("hero_mobile_image_url") || "");
      setLoading(false);
    } catch (e) {
      setLoading(false);
    }
  };

  useEffect(() => { loadHero(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!heroSectionId) {
      alert("Hero section not found. Please reload.");
      return;
    }
    setSaving(true);
    try {
      let desktopUrl = existingDesktopUrl;
      let mobileUrl = existingMobileUrl;

      // Upload new desktop image if selected
      if (desktopFile) {
        const fd = new FormData();
        fd.append("image", desktopFile);
        const upRes = await API.post("/homepage/media", fd, { headers: { "Content-Type": "multipart/form-data" } });
        const up = upRes.data?.data || upRes.data;
        desktopUrl = up?.file_url || up?.url || desktopUrl;
      }

      // Upload new mobile image if selected
      if (mobileFile) {
        const fd = new FormData();
        fd.append("image", mobileFile);
        const upRes = await API.post("/homepage/media", fd, { headers: { "Content-Type": "multipart/form-data" } });
        const up = upRes.data?.data || upRes.data;
        mobileUrl = up?.file_url || up?.url || mobileUrl;
      }

      // Save image/layout settings
      await API.put("/homepage/settings/hero_image_url", { setting_value: desktopUrl });
      await API.put("/homepage/settings/hero_mobile_image_url", { setting_value: mobileUrl });
      await API.put("/homepage/settings/hero_image_position", { setting_value: form.image_position });
      await API.put("/homepage/settings/hero_image_size", { setting_value: form.image_size });

      // Save hero text/enabled via section update
      await API.put(`/homepage/sections/${heroSectionId}`, {
        section_title: form.main_heading,
        section_subtitle: form.subtitle,
        is_enabled: form.is_enabled ? 1 : 0
      });

      setExistingDesktopUrl(desktopUrl);
      setExistingMobileUrl(mobileUrl);
      setDesktopFile(null);
      setMobileFile(null);
      alert("Hero section saved");
    } catch (err) {
      console.error(err);
      alert("Failed to save hero section");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white"><LocalizedText>Hero Section</LocalizedText></h1>
        <Link to="/admin/homepage" className="px-4 py-2 text-[#A9B9C7] hover:text-white flex items-center gap-1">
          <ArrowRight size={16} /> Back
        </Link>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {[1,2,3].map((i) => (
            <div key={i} className="bg-[#102536] rounded-xl border border-[#19384B] h-48 animate-pulse"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Preview */}
          <div className="bg-[#0B1D2B] rounded-2xl border border-[#19384B] p-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[1px] bg-[#079FE8]/30"></div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#079FE8]/10 border border-[#079FE8]/20 text-[#32B9FF] text-xs font-medium mb-6">
              <span className="w-2 h-2 rounded-full bg-[#32B9FF] animate-pulse"></span>
              {form.badge_text || "New Collection Arrived"}
            </div>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight">
              {form.main_heading || "Upgrade Your Tech"}
              <span className="text-[#32B9FF]">{form.highlighted_text || " Experience"}</span>
            </h2>
            <p className="text-[#A9B9C7] text-lg mb-8 max-w-md leading-relaxed">
              {form.subtitle || "Discover premium computers, accessories, and technology at MicroTech Computers."}
            </p>
            <div className="flex gap-3">
              <button className="px-6 py-3 bg-[#079FE8] text-white font-medium rounded-xl hover:bg-[#32B9FF] transition-colors">
                {form.primary_button_text || "Explore Products"}
              </button>
              <button className="px-6 py-3 border border-[#19384B] text-[#A9B9C7] font-medium rounded-xl hover:border-[#32B9FF] hover:text-[#32B9FF] transition-colors">
                {form.secondary_button_text || "Contact Us"}
              </button>
            </div>
            <div className="mt-12 flex justify-end">
              <div className="w-64 h-40 bg-[#071521] rounded-2xl border border-[#19384B] flex items-center justify-center overflow-hidden">
                {desktopFile ? (
                  <img src={getImageUrl(URL.createObjectURL(desktopFile))} alt="Hero preview" className="w-full h-full object-cover" />
                ) : existingDesktopUrl ? (
                  <img src={getImageUrl(existingDesktopUrl)} alt="Hero preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <Image size={48} className="mx-auto mb-2 text-[#19384B]" />
                    <span className="text-xs text-[#A9B9C7]">Hero Image</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSave} className="space-y-6">
            <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-6">
              <h3 className="font-semibold text-white mb-6">Content</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Announcement Badge</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.badge_text} onChange={(e) => setForm({ ...form, badge_text: e.target.value })} placeholder="New Collection Arrived" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Main Heading</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.main_heading} onChange={(e) => setForm({ ...form, main_heading: e.target.value })} placeholder="Upgrade Your Tech Experience" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Highlighted Text</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.highlighted_text} onChange={(e) => setForm({ ...form, highlighted_text: e.target.value })} placeholder="Experience" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Subtitle</label>
                  <textarea className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} rows="2" placeholder="Discover premium computers..." />
                </div>
              </div>
            </div>

            <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-6">
              <h3 className="font-semibold text-white mb-6">Buttons</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Primary Button Text</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.primary_button_text} onChange={(e) => setForm({ ...form, primary_button_text: e.target.value })} placeholder="Explore Products" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Primary Button URL</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.primary_button_url} onChange={(e) => setForm({ ...form, primary_button_url: e.target.value })} placeholder="/products" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Secondary Button Text</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.secondary_button_text} onChange={(e) => setForm({ ...form, secondary_button_text: e.target.value })} placeholder="Contact Us" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Secondary Button URL</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.secondary_button_url} onChange={(e) => setForm({ ...form, secondary_button_url: e.target.value })} placeholder="/contact" />
                </div>
              </div>
            </div>

            <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-6">
              <h3 className="font-semibold text-white mb-6">Image & Layout</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Desktop Hero Image</label>
                  <div className="flex items-center gap-3">
                    <input type="file" accept="image/*" className="block w-full text-sm text-[#A9B9C7] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#079FE8]/20 file:text-[#32B9FF] hover:file:bg-[#079FE8]/40 cursor-pointer" onChange={(e) => { if (e.target.files[0]) setDesktopFile(e.target.files[0]); }} />
                    <span className="text-xs text-[#A9B9C7]">{desktopFile ? "New image selected" : existingDesktopUrl ? "Using current image" : "No image selected"}</span>
                  </div>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Mobile Hero Image</label>
                  <div className="flex items-center gap-3">
                    <input type="file" accept="image/*" className="block w-full text-sm text-[#A9B9C7] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#079FE8]/20 file:text-[#32B9FF] hover:file:bg-[#079FE8]/40 cursor-pointer" onChange={(e) => { if (e.target.files[0]) setMobileFile(e.target.files[0]); }} />
                    <span className="text-xs text-[#A9B9C7]">{mobileFile ? "New image selected" : existingMobileUrl ? "Using current image" : "No image selected"}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Image Position</label>
                  <select className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.image_position} onChange={(e) => setForm({ ...form, image_position: e.target.value })}>
                    <option value="right">Right</option>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Image Size</label>
                  <select className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.image_size} onChange={(e) => setForm({ ...form, image_size: e.target.value })}>
                    <option value="large">Large</option>
                    <option value="medium">Medium</option>
                    <option value="small">Small</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-6">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={form.is_enabled} onChange={(e) => setForm({ ...form, is_enabled: e.target.checked })} className="w-5 h-5 text-[#079FE8] bg-[#0B1D2B] border-[#19384B] rounded focus:ring-[#079FE8]" />
                <label className="text-sm font-medium text-white cursor-pointer">Enable Hero Section</label>
              </div>
            </div>

            <button type="submit" disabled={saving} className="w-full py-3 rounded-xl font-semibold text-white bg-[#079FE8] hover:bg-[#32B9FF] hover:shadow-[0_0_20px_rgba(7,159,232,0.4)] transition-all disabled:opacity-50">
              {saving ? "Saving..." : "Save Hero Section"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminHomepageHero;
