import React, { useEffect, useState } from 'react';

function PlayerCard() {
  const [wemby, setWemby] = useState(null);

  useEffect(() => {
    fetch('http://localhost:3001/api/wemby') // Chama sua API
      .then((res) => res.json())
      .then((data) => {
        if (data && data.length > 0) {
          setWemby(data[0]); // Pega o primeiro resultado
        }
      })
      .catch((err) => {
        console.error('Erro ao buscar dados do Wemby:', err);
      });
  }, []);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
      {wemby ? (
        <div className="bg-orange-100 rounded-2xl shadow-md p-6 hover:scale-105 transition">
          <h3 className="text-xl font-bold mb-2">
            {wemby.first_name} {wemby.last_name}
          </h3>
          <p>
            Time: {wemby.team.full_name} • Posição: {wemby.position || 'N/A'}
          </p>
        </div>
      ) : (
        <p>Carregando dados do Wemby...</p>
      )}
    </div>
  );
}

export default PlayerCard;
