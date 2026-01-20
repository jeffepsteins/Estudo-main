// src/App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Players from "./pages/Players";
import Teams from "./pages/Teams";
import Navbar from "./componets/Navbar";
function App() {
  return (
    <Router>
      <div className="font-sans">
        <Navbar /> {}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/players" element={<Players />} />
          <Route path="/teams" element={<Teams />} />
        </Routes>
      </div>
    </Router>
  );
}


export default App;
