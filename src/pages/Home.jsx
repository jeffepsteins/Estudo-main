// src/pages/Home.jsx
import React from "react";

export default function Home() {
  return (
    <div className="font-sans text-gray-800">
      {/* HERO SECTION */}
      <section className="relative bg-orange-400 text-white overflow-hidden">
        <div className="max-w-6x1 mx-auto px-10 py-4max-w-6xl pt-28 text-center0 pb-8 text-center">
          <h1 className="text-5xl font-bold mb-5 animate-fade-in">
            Bem-vindo ao ORANGEBALL
          </h1>
          <p className="text-xl mb-5">
            Estatísticas da NBA com estilo, simplicidade e impacto visual.
          </p>
        </div>

        
      </section>

      {/* DESTAQUES */}
      <section className="bg-white py-16">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-semibold text-center mb-10">
            Jogadores em destaque
          </h2>

          {/*Cards*/}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            <div className="bg-orange-100 rounded-2xl shadow-md p-6 hover:scale-105 transition">
              <h3 className="text-xl font-bold mb-2">LeBron James</h3>
              <p>PTS: 28.3 • REB: 8.9 • AST: 7.5</p>
            </div>
            <div className="bg-orange-100 rounded-2xl shadow-md p-6 hover:scale-105 transition">
              <h3 className="text-xl font-bold mb-2">Stephen Curry</h3>
              <p>PTS: 30.1 • REB: 5.4 • AST: 6.2</p>
            </div>
            <div className="bg-orange-100 rounded-2xl shadow-md p-6 hover:scale-105 transition">
              <h3 className="text-xl font-bold mb-2">Giannis Antetokounmpo</h3>
              <p id="gianis">PTS: 31.2 • REB: 11.8 • AST: 5.6</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
