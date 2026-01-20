const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configuração do banco
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve arquivos da pasta public

// Rotas da API
app.get('/api/teams', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM teams ORDER BY full_name');
        res.json({ success: true, teams: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🏀 Servidor NBA rodando na porta ${PORT}`);
    console.log(`🌐 Acesse: http://localhost:${PORT}`);
});