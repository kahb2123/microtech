import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import { Link } from "react-router-dom";
import API from "../services/api";
import { Monitor, Eye, Save, ExternalLink } from "lucide-react";

const AdminHomepagePreview = () => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pubStatus, setPubStatus] = useState({ status: "draft", published_at: null });

  const loadContent = async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        API.get("/homepage/public"),
        API.get("/homepage/publication"),
      ]);
      setContent(cRes.data.data || {});
      setPubStatus(pRes.data.data || { status: "draft" });
    } catch (e) {
      console.error("Failed to load preview", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadContent(); }, []);

  if (loading) {
    return (
      <div className="p-6 flex flex-col gap-4">
        {[1,2,3].map((i) => (
          <div key={i} className="bg-[#102536] rounded-xl border border-[#19384B] h-48 animate-pulse"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white"><LocalizedText>Website Preview</LocalizedText></h1>
          <p className="text-[#A9B9C7]">Preview how the public homepage will appear to visitors.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/" className="px-6 py-2.5 bg-[#079FE8] text-white rounded-xl font-medium hover:bg-[#32B9FF] transition-colors flex items-center gap-2">
            <ExternalLink size={16} className="mr-1" /> View Live Site
          </Link>
          <span className={`px-2.5 py-1 rounded text-xs font-medium ${pubStatus.status === "published" ? "bg-[#079FE8]/20 text-[#32B9FF] border border-[#079FE8]/30" : "bg-[#19384B] text-[#A9B9C7] border border-[#19384B]"}`}>
            {pubStatus.status === "published" ? "Published" : "Draft"}
          </span>
        </div>
      </div>

      <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-2">
        <iframe
          src="/"
          title="Homepage Preview"
          className="w-full h-[700px] rounded-xl border-0"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      {pubStatus.published_at && (
        <div className="mt-4 text-sm text-[#A9B9C7]">
          Last published: {new Date(pubStatus.published_at).toLocaleString()}
        </div>
      )}
    </div>
  );
};

export default AdminHomepagePreview;
