import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Image, Plus, Trash2, Save, Clock, Eye, X } from "lucide-react";

const BannerImageField = ({ id, label, file, imageUrl, onChange }) => {
  const [previewUrl, setPreviewUrl] = useState(imageUrl);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(imageUrl);
      return undefined;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file, imageUrl]);

  return (
    <div className="min-w-0">
      <label className="block text-sm font-medium text-[#A9B9C7] mb-1" htmlFor={id}>{label}</label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="block w-full min-w-0 max-w-full cursor-pointer overflow-hidden rounded-lg border border-[#19384B] bg-[#0B1D2B] text-xs text-[#A9B9C7] file:mr-2 file:rounded-full file:border-0 file:bg-[#079FE8]/20 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#32B9FF] hover:file:bg-[#079FE8]/40"
        onChange={onChange}
      />
      {imageUrl && !file && <p className="mt-1 truncate text-xs text-[#A9B9C7]">Current image</p>}
      {previewUrl && (
        <img
          src={previewUrl}
          alt={`${label} preview`}
          className="mt-3 h-20 w-full rounded-lg border border-[#19384B] bg-[#0B1D2B] object-cover"
        />
      )}
    </div>
  );
};

const AdminHomepageBanners = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    banner_title: "", banner_subtitle: "", button_text: "", button_url: "",
    desktop_image_url: "", mobile_image_url: "", start_date: "", end_date: "", sort_order: 0, is_active: true
  });
  const [saving, setSaving] = useState(false);
  const [desktopFile, setDesktopFile] = useState(null);
  const [mobileFile, setMobileFile] = useState(null);

  const loadBanners = async () => {
    try {
      const res = await API.get("/homepage/banners");
      const list = res.data.data?.data || res.data.data || [];
      setBanners(list);
    } catch (e) {
      console.error("Failed to load banners", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadBanners(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ banner_title: "", banner_subtitle: "", button_text: "", button_url: "", desktop_image_url: "", mobile_image_url: "", start_date: "", end_date: "", sort_order: 0, is_active: true });
    setDesktopFile(null);
    setMobileFile(null);
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b.id);
    setDesktopFile(null);
    setMobileFile(null);
    const toLocal = (val) => {
      if (!val) return "";
      // DB returns "YYYY-MM-DD HH:MM:SS" -> convert to datetime-local "YYYY-MM-DDTHH:MM"
      return val.replace(" ", "T").slice(0, 16);
    };
    setForm({ ...b, start_date: toLocal(b.start_date), end_date: toLocal(b.end_date) });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
  };

  // Convert a datetime-local value (YYYY-MM-DDTHH:MM) to a MySQL DATETIME string (YYYY-MM-DD HH:MM:SS)
  const toMysqlDateTime = (value) => {
    if (!value) return null;
    // Append seconds if missing and replace T with space
    let v = value;
    if (v.includes("T")) v = v.replace("T", " ");
    if (!/:\d{2}$/.test(v)) v = `${v}:00`;
    return v;
  };

  const saveBanner = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let desktopImageUrl = form.desktop_image_url;
      let mobileImageUrl = form.mobile_image_url;

      if (desktopFile instanceof File) {
        const desktopData = new FormData();
        desktopData.append("image", desktopFile);
        const response = await API.post("/homepage/media", desktopData, { headers: { "Content-Type": "multipart/form-data" } });
        desktopImageUrl = response.data?.data?.file_url;
        if (!desktopImageUrl) throw new Error("Desktop image upload did not return a URL");
      }

      if (mobileFile instanceof File) {
        const mobileData = new FormData();
        mobileData.append("image", mobileFile);
        const response = await API.post("/homepage/media", mobileData, { headers: { "Content-Type": "multipart/form-data" } });
        mobileImageUrl = response.data?.data?.file_url;
        if (!mobileImageUrl) throw new Error("Mobile image upload did not return a URL");
      }

      const payload = {
        ...form,
        desktop_image_url: desktopImageUrl,
        mobile_image_url: mobileImageUrl,
        start_date: toMysqlDateTime(form.start_date),
        end_date: toMysqlDateTime(form.end_date),
        is_active: form.is_active ? 1 : 0
      };
      if (editing) {
        await API.put(`/homepage/banners/${editing}`, payload);
      } else {
        await API.post("/homepage/banners", payload);
      }
      closeModal();
      loadBanners();
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Failed to save banner");
    } finally {
      setSaving(false);
    }
  };

  const deleteBanner = async (id) => {
    if (!confirm("Delete this banner?")) return;
    try {
      await API.delete(`/homepage/banners/${id}`);
      loadBanners();
    } catch (e) {
      alert("Failed to delete banner");
    }
  };

  const toLocalDateTimeValue = (d = new Date()) => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const now = toLocalDateTimeValue();

  if (loading) {
    return (
      <div className="p-6 flex flex-col gap-4">
        {[1,2,3,4].map((i) => (
          <div key={i} className="bg-[#102536] rounded-xl border border-[#19384B] h-32 animate-pulse"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white"><LocalizedText>Banners &amp; Promotions</LocalizedText></h1>
        <button onClick={openCreate} className="px-6 py-2.5 bg-[#079FE8] text-white rounded-xl font-medium hover:bg-[#32B9FF] transition-colors flex items-center gap-2">
          <Plus size={18} className="mr-2" /> New Banner
        </button>
      </div>

      <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#19384B] text-[#A9B9C7] text-sm uppercase">
                <th className="pb-3">Banner</th>
                <th className="pb-3 text-center">Status</th>
                <th className="pb-3 text-center">Dates</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#19384B]">
              {banners.map((b) => {
                const now = new Date();
                const start = b.start_date ? new Date(b.start_date) : null;
                const end = b.end_date ? new Date(b.end_date) : null;
                const isScheduled = start && start > now;
                const isExpired = end && end < now;
                const active = b.is_active && !isScheduled && !isExpired;
                return (
                  <tr key={b.id} className="hover:bg-[#0B1D2B]/50 transition-colors">
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[#0B1D2B] border border-[#19384B] flex items-center justify-center flex-shrink-0">
                          <Image size={20} className="text-[#A9B9C7]" />
                        </div>
                        <div>
                          <div className="font-medium text-white">{b.banner_title}</div>
                          <div className="text-xs text-[#A9B9C7]">{b.button_text || "No CTA"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-middle ${active ? "bg-[#079FE8]/20 text-[#32B9FF]" : isScheduled ? "bg-[#19384B] text-[#A9B9C7]" : isExpired ? "bg-red-900/20 text-red-400" : "bg-[#19384B] text-[#A9B9C7]"}`}>
                        {active ? "Active" : isScheduled ? "Scheduled" : isExpired ? "Expired" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-4 text-center text-sm text-[#A9B9C7]">
                      {b.start_date ? <><Clock size={14} className="mr-1" /> {new Date(b.start_date).toLocaleDateString()}</> : <span>-</span>}
                      {b.end_date ? <><Eye size={14} className="ml-2 mr-1" /> {new Date(b.end_date).toLocaleDateString()}</> : <span>-</span>}
                    </td>
                    <td className="py-4 text-right">
                      <button onClick={() => openEdit(b)} className="text-[#079FE8] hover:text-[#32B9FF] text-sm mr-3">Edit</button>
                      <button onClick={() => deleteBanner(b.id)} className="text-red-500 hover:text-red-400 text-sm">Delete</button>
                    </td>
                  </tr>
                );
              })}
              {banners.length === 0 && (
                <tr><td colSpan="4" className="py-12 text-center text-[#A9B9C7]">No banners configured</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <div id="banner-modal" className={`fixed inset-0 z-50 bg-black/60 ${modalOpen ? "" : "hidden"}`}>
        <div className="absolute inset-y-0 right-0 flex h-full w-full flex-col border-l border-[#19384B] bg-[#102536] shadow-2xl sm:max-w-xl lg:w-[500px]">
          <div className="flex shrink-0 items-center justify-between border-b border-[#19384B] p-4">
            <h3 className="font-semibold text-white">{editing ? "Edit Banner" : "New Banner"}</h3>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close banner editor"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A9B9C7] transition-colors hover:bg-[#19384B] hover:text-white"
            >
              <X size={20} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            <form onSubmit={saveBanner} className="space-y-5 pb-2">
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Banner Title</label>
                <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.banner_title} onChange={(e) => setForm({ ...form, banner_title: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Subtitle</label>
                <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.banner_subtitle} onChange={(e) => setForm({ ...form, banner_subtitle: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Button Text</label>
                <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.button_text} onChange={(e) => setForm({ ...form, button_text: e.target.value })} placeholder="Shop Now" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Button URL</label>
                <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.button_url} onChange={(e) => setForm({ ...form, button_url: e.target.value })} placeholder="/products" />
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <BannerImageField
                  id="desktop-banner-image"
                  label="Desktop Image"
                  file={desktopFile}
                  imageUrl={form.desktop_image_url}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setDesktopFile(file);
                      setForm((current) => ({ ...current, desktop_image_url: "" }));
                    }
                  }}
                />
                <BannerImageField
                  id="mobile-banner-image"
                  label="Mobile Image"
                  file={mobileFile}
                  imageUrl={form.mobile_image_url}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setMobileFile(file);
                      setForm((current) => ({ ...current, mobile_image_url: "" }));
                    }
                  }}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Start Date</label>
                  <input type="datetime-local" className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-1">End Date</label>
                  <input type="datetime-local" className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Sort Order</label>
                <input type="number" className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="w-5 h-5 text-[#079FE8] bg-[#0B1D2B] border-[#19384B] rounded focus:ring-[#079FE8]" />
                <label className="text-sm font-medium text-white cursor-pointer">Active</label>
              </div>
              <div className="sticky bottom-0 bg-[#102536] pt-3">
                <button type="submit" disabled={saving} className="w-full py-3 rounded-xl font-semibold text-white bg-[#079FE8] hover:bg-[#32B9FF] transition-all disabled:opacity-50">
                  {saving ? "Saving..." : editing ? "Update Banner" : "Create Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminHomepageBanners;
