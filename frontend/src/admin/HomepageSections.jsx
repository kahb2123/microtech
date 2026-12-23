import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import { Link } from "react-router-dom";
import API from "../services/api";
import { Layout, Monitor, Eye, ArrowUp, ArrowDown, Save } from "lucide-react";

const AdminHomepageSections = () => {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSections = async () => {
    try {
      const res = await API.get("/homepage/sections");
      const list = res.data.data?.data || res.data.data || [];
      setSections(list);
    } catch (e) {
      console.error("Failed to load sections", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSections(); }, []);

  const toggleVisibility = async (id, current) => {
    try {
      await API.put(`/homepage/sections/${id}`, { is_visible: !current });
      loadSections();
    } catch (e) {
      alert("Failed to update visibility");
    }
  };

  const toggleEnabled = async (id, current) => {
    try {
      await API.put(`/homepage/sections/${id}`, { is_enabled: !current });
      loadSections();
    } catch (e) {
      alert("Failed to update status");
    }
  };

  const saveOrder = async () => {
    setSaving(true);
    try {
      const order = sections.map((s, i) => ({ id: s.id, sort_order: i + 1 }));
      await API.put("/homepage/sections/reorder", { order });
      alert("Section order saved");
    } catch (e) {
      alert("Failed to save order");
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    setSections((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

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
        <h1 className="text-2xl font-bold text-white"><LocalizedText>Homepage Sections</LocalizedText></h1>
        <button onClick={saveOrder} disabled={saving} className="px-6 py-2.5 bg-[#079FE8] text-white rounded-xl font-medium hover:bg-[#32B9FF] transition-all disabled:opacity-50 flex items-center gap-2">
          <Save size={18} className="mr-2" /> Save Order
        </button>
      </div>

      <div className="bg-[#102536] rounded-2xl border border-[#19384B] p-6">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#19384B] text-[#A9B9C7] text-sm uppercase">
              <th className="pb-3 w-10">#</th>
              <th className="pb-3">Section</th>
              <th className="pb-3 text-center">Visibility</th>
              <th className="pb-3 text-center">Enabled</th>
              <th className="pb-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#19384B]">
            {sections.map((s, i) => (
              <tr key={s.id} className="hover:bg-[#0B1D2B]/50 transition-colors group">
                <td className="py-4 text-sm text-[#A9B9C7]">{i + 1}</td>
                <td className="py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF] flex-shrink-0">
                      <Layout size={20} />
                    </div>
                    <div>
                      <span className="font-medium text-white">{s.section_name}</span>
                      <p className="text-xs text-[#A9B9C7]">{s.section_key}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 text-center">
                  <button onClick={() => toggleVisibility(s.id, s.is_visible)} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${s.is_visible ? "bg-[#079FE8]/20 text-[#32B9FF] border border-[#079FE8]/30" : "bg-[#19384B] text-[#A9B9C7] border border-[#19384B]"}`}>
                    {s.is_visible ? <Eye size={14} className="mr-1" /> : <Eye size={14} className="mr-1 opacity-50" />}
                    {s.is_visible ? "Visible" : "Hidden"}
                  </button>
                </td>
                <td className="py-4 text-center">
                  <button onClick={() => toggleEnabled(s.id, s.is_enabled)} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${s.is_enabled ? "bg-[#079FE8]/20 text-[#32B9FF] border border-[#079FE8]/30" : "bg-[#19384B] text-[#A9B9C7] border border-[#19384B]"}`}>
                    {s.is_enabled ? <Monitor size={14} className="mr-1" /> : <Monitor size={14} className="mr-1 opacity-50" />}
                    {s.is_enabled ? "Enabled" : "Disabled"}
                  </button>
                </td>
                <td className="py-4 text-right">
                  <div className="flex items-center gap-1">
                    <button onClick={() => moveSection(i, -1)} disabled={i === 0} className="w-8 h-8 rounded bg-[#19384B] flex items-center justify-center text-[#A9B9C7] hover:bg-[#079FE8]/50 hover:text-[#32B9FF] transition-colors disabled:opacity-40" title="Move up">
                      <ArrowUp size={14} />
                    </button>
                    <button onClick={() => moveSection(i, 1)} disabled={i === sections.length - 1} className="w-8 h-8 rounded bg-[#19384B] flex items-center justify-center text-[#A9B9C7] hover:bg-[#079FE8]/50 hover:text-[#32B9FF] transition-colors disabled:opacity-40" title="Move down">
                      <ArrowDown size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {sections.length === 0 && (
              <tr><td colSpan="5" className="py-12 text-center text-[#A9B9C7]">No sections configured</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 text-sm text-[#A9B9C7]">
        <p>Use the arrows to reorder sections, then click "Save Order" to apply. The public homepage will display sections in the order you set.</p>
      </div>
    </div>
  );
};

export default AdminHomepageSections;
