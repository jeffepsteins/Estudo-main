import React from 'react';
import ReactDOM from 'react-dom';
import './index.css'; // Este arquivo é opcional, mas pode ser usado para adicionar estilos
import App from './App.jsx'; // O componente principal do seu aplicativo
//import reportWebVitals from './reportWebVitals'; // Relatórios de performance

// Renderiza o componente App dentro do elemento com id 'root' no HTML
ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root') // A referência ao "root" no HTML
);

// Função para medir o desempenho do aplicativo (opcional)
reportWebVitals();
