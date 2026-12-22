const TrustSectionRenderer = ({ section, settings }) => {
  const items = section.items || [];
  const trustItems = items.length ? items : [];

  if (trustItems.length === 0) return null;

  return (
    <section className="py-20 bg-[#071521]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-12 items-center">
          {trustItems.map((item, i) => (
            <div key={item.id || i} className="flex flex-col items-center gap-3 text-center">
              <div className="w-12 h-12 rounded-full bg-[#079FE8]/10 border border-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]">
                <span className="text-2xl">✓</span>
              </div>
              <div className="text-sm font-semibold text-white">{item.title || item.custom_title || "Quality"}</div>
              <div className="text-xs text-[#A9B9C7] leading-tight">{item.description || item.custom_description || "Guaranteed satisfaction"}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrustSectionRenderer;
