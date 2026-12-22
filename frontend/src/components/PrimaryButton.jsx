import { forwardRef } from "react";

const PrimaryButton = forwardRef(({ children, className = "", disabled = false, ...props }, ref) => (
  <button
    ref={ref}
    disabled={disabled}
    className={`w-full py-3 rounded-xl font-semibold text-white bg-[#079FE8] hover:bg-[#32B9FF] hover:shadow-[0_0_20px_rgba(7,159,232,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    {...props}
  >
    {children}
  </button>
));

PrimaryButton.displayName = "PrimaryButton";

export default PrimaryButton;
