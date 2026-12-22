import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

const PublicPage = ({ children }) => (
  <div className="public-site min-h-screen bg-[#071521] text-white">
    <Navbar />
    <main className="pt-16">{children}</main>
    <Footer />
  </div>
);

export default PublicPage;
