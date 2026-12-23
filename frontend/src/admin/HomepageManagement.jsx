import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import { Link } from "react-router-dom";
import API from "../services/api";
import { Layout, Image, FileText, Eye, Monitor, Settings, Clock, Package } from "lucide-react";
import AdminHomepageHero from "./HomepageHero";
import AdminHomepageSections from "./HomepageSections";
import AdminHomepageBanners from "./HomepageBanners";
import AdminHomepageMedia from "./HomepageMedia";
import AdminHomepagePreview from "./HomepagePreview";

const AdminHomepage = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState({ sections: 0, active: 0, hidden: 0, banners: 0, featured: 0, lastUpdate: "-" });
  const [sections, setSections] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [sRes, bRes] = await Promise.all([
        API.get("/homepage/sections"),
        API.get("/homepage/banners"),
      ]);
      const sList = sRes.data.data?.data || sRes.data.data || [];
      const bList = bRes.data.data?.data || bRes.data.data || [];
      setSections(sList);
      setBanners(bList);
      setStats({
        sections: sList.length,
        active: sList.filter((s) => s.is_visible && s.is_enabled).length,
        hidden: sList.filter((s) => !s.is_visible || !s.is_enabled).length,
        banners: bList.filter((b) => b.is_active).length,
        featured: sList.filter((s) => s.section_key === "featured").length > 0 ? 1 : 0,
        lastUpdate: sList.length ? new Date(sList[0].updated_at).toLocaleDateString() : "-",
      });
    } catch (e) {
      console.error("Failed to load homepage CMS data", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const statCards = [
    { title: "Total Sections", value: stats.sections, icon: Layout, color: "text-[#079FE8]", bg: "bg-[#079FE8]/10" },
    { title: "Active Sections", value: stats.active, icon: Monitor, color: "text-[#32B9FF]", bg: "bg-[#32B9FF]/10" },
    { title: "Hidden Sections", value: stats.hidden, icon: Eye, color: "text-[#A9B9C7]", bg: "bg-[#A9B9C7]/10" },
    { title: "Active Banners", value: stats.banners, icon: Image, color: "text-[#079FE8]", bg: "bg-[#079FE8]/10" },
    { title: "Featured Section", value: stats.featured, icon: Package, color: "text-[#32B9FF]", bg: "bg-[#32B9FF]/10" },
    { title: "Last Update", value: stats.lastUpdate, icon: Clock, color: "text-[#A9B9C7]", bg: "bg-[#A9B9C7]/10", noNumber: true },
  ];

  const tabs = [
    { id: "overview", label: "Overview", icon: Layout },
    { id: "hero", label: "Hero", icon: Settings },
    { id: "sections", label: "Sections", icon: Monitor },
    { id: "banners", label: "Banners", icon: Image },
    { id: "media", label: "Media", icon: FileText },
    { id: "preview", label: "Preview", icon: Eye },
  ];

  if (loading) {
    return (
      <div className="p-6 flex flex-col gap-6">
        {[1,2,3,4,5,6].map((i) => (
          <div key={i} className="bg-[#102536] rounded-2xl border border-[#19384B] shadow-sm p-6 animate-pulse">
            <div className="h-8 bg-[#19384B] rounded w-full mb-2"></div>
            <div className="h-16 bg-[#19384B] rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-[#19384B] rounded w-1/3"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 p-3 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-white"><LocalizedText>Homepage Management</LocalizedText></h1>
        {activeTab === "overview" && (
          <button onClick={() => setActiveTab("sections")} className="px-6 py-2.5 bg-[#079FE8] text-white rounded-xl font-medium hover:bg-[#32B9FF] transition-colors">Manage Sections</button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-[#19384B] pb-2 category-scroll">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${activeTab === tab.id ? "bg-[#079FE8] text-white" : "text-[#A9B9C7] hover:bg-[#102536] hover:text-white"}`}
            >
              <Icon size={17} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "hero" && <AdminHomepageHero />}
      {activeTab === "sections" && <AdminHomepageSections />}
      {activeTab === "banners" && <AdminHomepageBanners />}
      {activeTab === "media" && <AdminHomepageMedia />}
      {activeTab === "preview" && <AdminHomepagePreview />}
      {activeTab === "overview" && (
        <>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((s, i) => (
          <div key={i} className="bg-[#102536] rounded-2xl border border-[#19384B] p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl ${s.bg} flex items-center justify-center`}>
                <s.icon size={24} className={s.color} />
              </div>
              <span className="text-xs text-[#A9B9C7] font-medium">{s.noNumber ? "" : s.title.toLowerCase().includes("last") ? "" : ""}</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-white">{s.value}</span>
              <span className="text-sm text-[#A9B9C7]">{s.noNumber ? s.title : s.title}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#102536] rounded-2xl border border-[#19384B] p-6">
          <h2 className="text-lg font-bold text-white mb-6">Section Overview</h2>
          <div className="space-y-3">
            {sections.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-4 bg-[#0B1D2B] rounded-xl border border-[#19384B]/50">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${s.is_visible && s.is_enabled ? "bg-[#079FE8]/20 text-[#32B9FF]" : "bg-[#19384B] text-[#A9B9C7]"}`}>
                    {s.is_visible && s.is_enabled ? <Monitor size={16} /> : <Eye size={16} className="opacity-50" />}
                  </div>
                  <div>
                    <span className="font-medium text-white">{s.section_name}</span>
                    <p className="text-xs text-[#A9B9C7]">{s.section_title || "-"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium px-2 py-1 rounded ${s.is_visible && s.is_enabled ? "bg-[#079FE8]/20 text-[#32B9FF]" : "bg-[#19384B] text-[#A9B9C7]"}`}>
                    {s.is_visible && s.is_enabled ? "Active" : "Hidden"}
                  </span>
                  <button type="button" onClick={() => setActiveTab("sections")} className="text-xs text-[#079FE8] hover:text-[#32B9FF] underline">Edit</button>
                </div>
              </div>
            ))}
            {sections.length === 0 && (
              <div className="text-center py-8 text-[#A9B9C7]">No sections configured</div>
            )}
          </div>
        </div>
        <div className="lg:col-span-1 bg-[#102536] rounded-2xl border border-[#19384B] p-6">
          <h2 className="text-lg font-bold text-white mb-6">Quick Actions</h2>
          <div className="space-y-3">
            <button type="button" onClick={() => setActiveTab("hero")} className="w-full py-3 rounded-xl border border-[#079FE8]/30 bg-[#079FE8]/10 text-[#32B9FF] text-center font-medium hover:bg-[#079FE8]/20 transition-colors flex items-center justify-center gap-2">
              <Settings size={16} /> Edit Hero Section
            </button>
            <button type="button" onClick={() => setActiveTab("banners")} className="w-full py-3 rounded-xl border border-[#079FE8]/30 bg-[#079FE8]/10 text-[#32B9FF] text-center font-medium hover:bg-[#079FE8]/20 transition-colors flex items-center justify-center gap-2">
              <Image size={16} /> Manage Banners
            </button>
            <button type="button" onClick={() => setActiveTab("media")} className="w-full py-3 rounded-xl border border-[#079FE8]/30 bg-[#079FE8]/10 text-[#32B9FF] text-center font-medium hover:bg-[#079FE8]/20 transition-colors flex items-center justify-center gap-2">
              <FileText size={16} /> Media Library
            </button>
            <button type="button" onClick={() => setActiveTab("preview")} className="w-full py-3 rounded-xl border border-[#079FE8]/30 bg-[#079FE8]/10 text-[#32B9FF] text-center font-medium hover:bg-[#079FE8]/20 transition-colors flex items-center justify-center gap-2">
              <Monitor size={16} /> Website Preview
            </button>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default AdminHomepage;
