import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Image, Plus, Trash2, Search, FileText } from "lucide-react";
import { getImageUrl } from "../utils/imageUrl";

const AdminHomepageMedia = () => {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [altText, setAltText] = useState("");

  const loadMedia = async () => {
    try {
      const res = await API.get("/homepage/media");
      const list = res.data.data?.data || res.data.data || [];
      setMedia(list);
    } catch (e) {
      console.error("Failed to load media", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadMedia(); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("alt_text", altText);
      await API.post("/homepage/media", formData, { headers: { "Content-Type": "multipart/form-data" } });
      setFile(null);
      setAltText("");
      loadMedia();
    } catch (err) {
      alert("Failed to upload media");
    } finally {
      setUploading(false);
    }
  };

  const deleteMedia = async (id) => {
    if (!confirm("Delete this image?")) return;
    try {
      await API.delete(`/homepage/media/${id}`);
      loadMedia();
    } catch (e) {
      alert("Cannot delete - image is in use or delete failed");
    }
  };

  const filtered = media.filter((m) => m.file_name.toLowerCase().includes(search.toLowerCase()));

  if (loading) {
    return (
      <div className="p-6 flex flex-col gap-4">
        {[1,2,3,4,5].map((i) => (
          <div key={i} className="bg-[#102536] rounded-xl border border-[#19384B] h-32 animate-pulse"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white"><LocalizedText>Media Library</LocalizedText></h1>
      </div>

      <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-6 mb-6">
        <form onSubmit={handleUpload} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Upload Image</label>
            <input type="file" accept="image/*" className="block w-full text-sm text-[#A9B9C7] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#079FE8]/20 file:text-[#32B9FF] hover:file:bg-[#079FE8]/40 cursor-pointer" onChange={(e) => { setFile(e.target.files[0]); }} required />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Alt Text</label>
            <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={altText} onChange={(e) => setAltText(e.target.value)} placeholder="Describe the image" />
          </div>
          <button type="submit" disabled={uploading} className="px-6 py-2.5 bg-[#079FE8] text-white rounded-xl font-medium hover:bg-[#32B9FF] transition-all disabled:opacity-50">
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </form>
      </div>

      <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-6">
        <div className="flex items-center gap-2 mb-4">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full sm:w-96 px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" placeholder="Search images..." />
          <span className="text-xs text-[#A9B9C7]">{media.length} images</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filtered.length === 0 ? (
            <div className="col-span-full text-center py-12 text-[#A9B9C7]">No images in media library</div>
          ) : (
            filtered.map((m) => (
              <div key={m.id} className="relative group">
                <img src={getImageUrl(m.file_url)} alt={m.alt_text || m.file_name} className="w-full h-32 object-cover rounded-xl border border-[#19384B] hover:border-[#079FE8]/50 transition-colors" />
                <div className="absolute inset-0 bg-black/50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                  <span className="text-white text-xs font-medium mb-1">{m.file_name}</span>
                  <button onClick={() => deleteMedia(m.id)} className="text-red-400 hover:text-red-300"><Trash2 size={16} /></button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminHomepageMedia;
