// src/components/Navbar.jsx
import { Link } from "react-router-dom";
import Logo from "../LogoOrangeBall.png"; // Ajuste o caminho se necessário


export default function Navbar() {
  return (
    <nav className="bg-white shadow-md fixed w-full top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* LOGO */}
        <div className="flex items-center">
          <img src={Logo} alt="OrangeBall Logo" className="h-10 mr-3" />
          <span className="text-2xl font-bold text-orange-500">ORANGEBALL</span>
        </div>

        {/* LINKS */}
        <div className="space-x-6">
          <a href="#" className="text-gray-700 hover:text-orange-500 font-medium">
            Home
          </a>
          <a href="#" className="text-gray-700 hover:text-orange-500 font-medium">
            Estatísticas
          </a>
          <a href="#" className="text-gray-700 hover:text-orange-500 font-medium">
            Jogadores
          </a>
        </div>
      </div>
    </nav>
  );
}