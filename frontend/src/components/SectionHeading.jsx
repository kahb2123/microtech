const SectionHeading = ({ title, subtitle, center = true }) => (
  <div className={`mb-12 ${center ? "text-center" : "text-left"}`}>
    <h2 className="text-3xl font-bold text-white mb-3">{title}</h2>
    {subtitle && <p className="text-[#A9B9C7] text-lg">{subtitle}</p>}
  </div>
);

export default SectionHeading;
