const TestimonialSectionRenderer = ({ section, settings }) => {
  const items = section.items || [];
  const testimonials = items.length ? items : [];

  if (testimonials.length === 0) return null;

  return (
    <section className="py-20 bg-[#0B1D2B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-white mb-4">{section.section_title || settings?.testimonials_section_title?.setting_value || "What Our Customers Say"}</h2>
          <p className="text-[#A9B9C7] max-w-2xl mx-auto">{section.section_subtitle || "Real reviews from real customers"}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((t, i) => (
            <div key={t.id || i} className="bg-[#102536] rounded-3xl border border-[#19384B] p-8 relative">
              <div className="flex items-center gap-1 text-[#FBBF24] mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <span key={star} className="text-xs">★</span>
                ))}
              </div>
              <p className="text-[#A9B9C7] italic mb-6 leading-relaxed">
                "{t.custom_description || t.testimonial || t.description || "Great service and quality products!"}"
              </p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]">
                  <span className="text-xs font-bold">{t.customer_name?.charAt(0) || "C"}</span>
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{t.customer_name || "Customer"}</div>
                  <div className="text-xs text-[#A9B9C7]">{t.customer_title || "Satisfied Customer"}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialSectionRenderer;
