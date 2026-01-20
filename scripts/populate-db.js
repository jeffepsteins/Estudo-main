// ================================
// SCRIPT DE POPULAÇÃO DO BANCO NBA
// scripts/populate-db.js
// ================================

const { Pool } = require('pg');
const axios = require('axios');
const cron = require('node-cron');
require('dotenv').config();

// ================================
// CONFIGURAÇÕES
// ================================

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'nba_simulator',
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
});

// APIs gratuitas da NBA
const NBA_APIS = {
    // API gratuita 1 - NBA API
    teams: 'https://www.balldontlie.io/api/v1/teams',
    players: 'https://www.balldontlie.io/api/v1/players',
    
    // API gratuita 2 - ESPN (sem key necessária)
    espn_teams: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams',
    espn_players: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/athletes',
};

// ================================
// FUNÇÕES PRINCIPAIS
// ================================

async function populateDatabase() {
    console.log('🏀 Iniciando população do banco NBA...');
    console.log('⏰', new Date().toLocaleString());
    
    try {
        // 1. Popular times
        console.log('\n📋 Buscando times da NBA...');
        const teams = await fetchAndSaveTeams();
        console.log(`✅ ${teams.length} times salvos no banco`);
        
        // 2. Popular jogadores
        console.log('\n🏃‍♂️ Buscando jogadores...');
        const players = await fetchAndSavePlayers();
        console.log(`✅ ${players.length} jogadores salvos no banco`);
        
        // 3. Atualizar estatísticas dos times
        console.log('\n📊 Atualizando ratings dos times...');
        await updateTeamRatings();
        
        console.log('\n🎉 População do banco concluída com sucesso!');
        
    } catch (error) {
        console.error('❌ Erro durante a população:', error.message);
        throw error;
    }
}

// ================================
// BUSCAR E SALVAR TIMES
// ================================

async function fetchAndSaveTeams() {
    try {
        // Buscar da API gratuita
        const response = await axios.get(NBA_APIS.teams, {
            timeout: 10000
        });
        
        const apiTeams = response.data.data || [];
        const teams = [];
        
        for (const apiTeam of apiTeams) {
            const team = {
                full_name: apiTeam.full_name,
                name: apiTeam.name,
                abbreviation: apiTeam.abbreviation,
                city: apiTeam.city,
                conference: apiTeam.conference,
                division: apiTeam.division,
                overall_rating: generateTeamRating(apiTeam.name)
            };
            
            await saveTeamToDatabase(team);
            teams.push(team);
        }
        
        return teams;
        
    } catch (error) {
        console.error('❌ Erro ao buscar times da API:', error.message);
        
        // Fallback: usar dados hardcoded se API falhar
        console.log('🔄 Usando dados locais como fallback...');
        return await createDefaultTeams();
    }
}

async function saveTeamToDatabase(team) {
    const query = `
        INSERT INTO teams (
            full_name, name, abbreviation, city, 
            conference_id, division_id, overall_rating,
            arena_name, primary_color, secondary_color
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (abbreviation) 
        DO UPDATE SET 
            full_name = EXCLUDED.full_name,
            name = EXCLUDED.name,
            city = EXCLUDED.city,
            overall_rating = EXCLUDED.overall_rating,
            updated_at = CURRENT_TIMESTAMP
        RETURNING id
    `;
    
    const values = [
        team.full_name,
        team.name,
        team.abbreviation,
        team.city,
        getConferenceId(team.conference),
        getDivisionId(team.division, team.conference),
        team.overall_rating,
        `${team.city} Arena`, // Arena genérica
        getTeamColor(team.abbreviation, 'primary'),
        getTeamColor(team.abbreviation, 'secondary')
    ];
    
    try {
        await pool.query(query, values);
    } catch (error) {
        console.error(`❌ Erro ao salvar time ${team.name}:`, error.message);
    }
}

// ================================
// BUSCAR E SALVAR JOGADORES
// ================================

async function fetchAndSavePlayers() {
    try {
        let allPlayers = [];
        let page = 1;
        let hasMorePages = true;
        
        // Buscar jogadores com paginação
        while (hasMorePages && page <= 20) { // Limitar a 20 páginas para não demorar muito
            console.log(`   📄 Buscando página ${page}...`);
            
            const response = await axios.get(`${NBA_APIS.players}?page=${page}`, {
                timeout: 10000
            });
            
            const data = response.data;
            const players = data.data || [];
            
            if (players.length === 0) {
                hasMorePages = false;
                break;
            }
            
            // Processar jogadores desta página
            for (const apiPlayer of players) {
                if (apiPlayer.team && apiPlayer.team.id) {
                    const player = await processPlayer(apiPlayer);
                    if (player) {
                        await savePlayerToDatabase(player);
                        allPlayers.push(player);
                    }
                }
            }
            
            page++;
            
            // Rate limiting - aguardar um pouco entre requests
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        return allPlayers;
        
    } catch (error) {
        console.error('❌ Erro ao buscar jogadores da API:', error.message);
        
        // Fallback: gerar jogadores fictícios
        console.log('🔄 Gerando jogadores fictícios...');
        return await generateDefaultPlayers();
    }
}

async function processPlayer(apiPlayer) {
    try {
        // Buscar o team_id no nosso banco
        const teamResult = await pool.query(
            'SELECT id FROM teams WHERE abbreviation = $1',
            [apiPlayer.team.abbreviation]
        );
        
        if (teamResult.rows.length === 0) {
            return null; // Team não encontrado
        }
        
        const teamId = teamResult.rows[0].id;
        
        return {
            first_name: apiPlayer.first_name,
            last_name: apiPlayer.last_name,
            full_name: `${apiPlayer.first_name} ${apiPlayer.last_name}`,
            team_id: teamId,
            position: apiPlayer.position || 'F',
            height_feet: Math.floor((apiPlayer.height_feet || 6)),
            height_inches: apiPlayer.height_inches || 6,
            weight_lbs: apiPlayer.weight_pounds || 200,
            // Gerar stats baseadas na posição
            ...generatePlayerStats(apiPlayer.position || 'F')
        };
        
    } catch (error) {
        console.error(`❌ Erro ao processar jogador ${apiPlayer.first_name} ${apiPlayer.last_name}:`, error.message);
        return null;
    }
}

async function savePlayerToDatabase(player) {
    const query = `
        INSERT INTO players (
            first_name, last_name, full_name, team_id, 
            primary_position_id, height_feet, height_inches, weight_lbs,
            overall_rating, inside_scoring, mid_range, three_point_shot,
            free_throw, pass_accuracy, ball_handle, speed, strength,
            interior_defense, perimeter_defense, steal, block,
            offensive_rebound, defensive_rebound, salary_current
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
        ON CONFLICT (full_name, team_id) 
        DO UPDATE SET 
            overall_rating = EXCLUDED.overall_rating,
            updated_at = CURRENT_TIMESTAMP
    `;
    
    const values = [
        player.first_name,
        player.last_name,
        player.full_name,
        player.team_id,
        getPositionId(player.position),
        player.height_feet,
        player.height_inches,
        player.weight_lbs,
        player.overall_rating,
        player.inside_scoring,
        player.mid_range,
        player.three_point_shot,
        player.free_throw,
        player.pass_accuracy,
        player.ball_handle,
        player.speed,
        player.strength,
        player.interior_defense,
        player.perimeter_defense,
        player.steal,
        player.block,
        player.offensive_rebound,
        player.defensive_rebound,
        player.salary_current
    ];
    
    try {
        await pool.query(query, values);
    } catch (error) {
        console.error(`❌ Erro ao salvar jogador ${player.full_name}:`, error.message);
    }
}

// ================================
// FUNÇÕES AUXILIARES
// ================================

function generateTeamRating(teamName) {
    // Ratings baseados na qualidade histórica dos times
    const teamRatings = {
        'Lakers': 89, 'Celtics': 92, 'Warriors': 94, 'Heat': 86,
        'Bucks': 90, 'Nets': 85, '76ers': 88, 'Nuggets': 91,
        'Suns': 86, 'Clippers': 87, 'Mavericks': 84, 'Grizzlies': 82
    };
    
    // Rating padrão se não estiver na lista
    const baseRating = teamRatings[teamName] || (70 + Math.floor(Math.random() * 20));
    return Math.min(99, Math.max(60, baseRating));
}

function generatePlayerStats(position) {
    const baseRating = 65 + Math.floor(Math.random() * 25); // 65-90
    
    // Stats baseadas na posição
    const positionModifiers = {
        'G': { // Guard
            pass_accuracy: 10, ball_handle: 10, three_point_shot: 8,
            interior_defense: -8, block: -10, offensive_rebound: -5
        },
        'F': { // Forward
            // Stats balanceadas
        },
        'C': { // Center
            inside_scoring: 10, block: 12, offensive_rebound: 10,
            three_point_shot: -10, speed: -8, ball_handle: -8
        }
    };
    
    const modifiers = positionModifiers[position] || positionModifiers['F'];
    
    return {
        overall_rating: baseRating,
        inside_scoring: Math.max(30, Math.min(99, baseRating + (modifiers.inside_scoring || 0) + Math.floor(Math.random() * 10) - 5)),
        mid_range: Math.max(30, Math.min(99, baseRating + Math.floor(Math.random() * 10) - 5)),
        three_point_shot: Math.max(30, Math.min(99, baseRating + (modifiers.three_point_shot || 0) + Math.floor(Math.random() * 10) - 5)),
        free_throw: Math.max(50, Math.min(99, baseRating + Math.floor(Math.random() * 8) - 4)),
        pass_accuracy: Math.max(40, Math.min(99, baseRating + (modifiers.pass_accuracy || 0) + Math.floor(Math.random() * 8) - 4)),
        ball_handle: Math.max(40, Math.min(99, baseRating + (modifiers.ball_handle || 0) + Math.floor(Math.random() * 8) - 4)),
        speed: Math.max(40, Math.min(99, baseRating + (modifiers.speed || 0) + Math.floor(Math.random() * 8) - 4)),
        strength: Math.max(50, Math.min(99, baseRating + Math.floor(Math.random() * 8) - 4)),
        interior_defense: Math.max(40, Math.min(99, baseRating + (modifiers.interior_defense || 0) + Math.floor(Math.random() * 8) - 4)),
        perimeter_defense: Math.max(40, Math.min(99, baseRating + Math.floor(Math.random() * 8) - 4)),
        steal: Math.max(40, Math.min(99, baseRating + Math.floor(Math.random() * 8) - 4)),
        block: Math.max(30, Math.min(99, baseRating + (modifiers.block || 0) + Math.floor(Math.random() * 8) - 4)),
        offensive_rebound: Math.max(40, Math.min(99, baseRating + (modifiers.offensive_rebound || 0) + Math.floor(Math.random() * 8) - 4)),
        defensive_rebound: Math.max(50, Math.min(99, baseRating + Math.floor(Math.random() * 8) - 4)),
        salary_current: Math.floor(baseRating * 150000) // $150k por ponto de overall
    };
}

function getConferenceId(conference) {
    return conference === 'East' ? 1 : 2;
}

function getDivisionId(division, conference) {
    const divisions = {
        'Atlantic': 1, 'Central': 2, 'Southeast': 3,
        'Northwest': 4, 'Pacific': 5, 'Southwest': 6
    };
    return divisions[division] || (conference === 'East' ? 1 : 4);
}

function getPositionId(position) {
    const positions = { 'G': 1, 'F': 3, 'C': 5 };
    return positions[position] || 3;
}

function getTeamColor(abbreviation, type) {
    const colors = {
        'LAL': { primary: '#552583', secondary: '#FDB927' },
        'BOS': { primary: '#007A33', secondary: '#BA9653' },
        'GSW': { primary: '#1D428A', secondary: '#FFC72C' },
        'MIA': { primary: '#98002E', secondary: '#F9A01B' }
    };
    
    return colors[abbreviation] ? colors[abbreviation][type] : '#000000';
}

// ================================
// FALLBACK DATA
// ================================

async function createDefaultTeams() {
    const defaultTeams = [
        { full_name: 'Los Angeles Lakers', name: 'Lakers', abbreviation: 'LAL', city: 'Los Angeles', conference: 'West', division: 'Pacific', overall_rating: 89 },
        { full_name: 'Boston Celtics', name: 'Celtics', abbreviation: 'BOS', city: 'Boston', conference: 'East', division: 'Atlantic', overall_rating: 92 },
        { full_name: 'Golden State Warriors', name: 'Warriors', abbreviation: 'GSW', city: 'Golden State', conference: 'West', division: 'Pacific', overall_rating: 94 },
        { full_name: 'Miami Heat', name: 'Heat', abbreviation: 'MIA', city: 'Miami', conference: 'East', division: 'Southeast', overall_rating: 86 },
        // Adicione mais times conforme necessário...
    ];
    
    for (const team of defaultTeams) {
        await saveTeamToDatabase(team);
    }
    
    return defaultTeams;
}

async function generateDefaultPlayers() {
    // Buscar todos os times do banco
    const teamsResult = await pool.query('SELECT id, name FROM teams');
    const teams = teamsResult.rows;
    
    const players = [];
    
    for (const team of teams) {
        // Gerar 15 jogadores por time
        for (let i = 0; i < 15; i++) {
            const player = {
                first_name: generateRandomName('first'),
                last_name: generateRandomName('last'),
                team_id: team.id,
                position: ['G', 'G', 'F', 'F', 'C'][i % 5],
                height_feet: 6,
                height_inches: Math.floor(Math.random() * 12),
                weight_lbs: 180 + Math.floor(Math.random() * 80),
                ...generatePlayerStats(['G', 'G', 'F', 'F', 'C'][i % 5])
            };
            
            player.full_name = `${player.first_name} ${player.last_name}`;
            
            await savePlayerToDatabase(player);
            players.push(player);
        }
    }
    
    return players;
}

function generateRandomName(type) {
    const firstNames = ['LeBron', 'Stephen', 'Kevin', 'Giannis', 'Luka', 'Jayson', 'Jimmy', 'Joel', 'Nikola', 'Kawhi'];
    const lastNames = ['James', 'Curry', 'Durant', 'Antetokounmpo', 'Dončić', 'Tatum', 'Butler', 'Embiid', 'Jokić', 'Leonard'];
    
    const names = type === 'first' ? firstNames : lastNames;
    return names[Math.floor(Math.random() * names.length)];
}

async function updateTeamRatings() {
    // Atualizar rating dos times baseado na média dos jogadores
    const query = `
        UPDATE teams 
        SET overall_rating = COALESCE(
            (SELECT AVG(overall_rating)::integer 
             FROM players 
             WHERE team_id = teams.id), 
            teams.overall_rating
        )
    `;
    
    await pool.query(query);
}

// ================================
// SCHEDULER AUTOMÁTICO
// ================================

function startScheduler() {
    // Executar todos os dias às 3:00 AM
    cron.schedule('0 3 * * *', async () => {
        console.log('🔄 Executando atualização automática...');
        try {
            await populateDatabase();
        } catch (error) {
            console.error('❌ Erro na atualização automática:', error.message);
        }
    });
    
    console.log('⏰ Scheduler configurado para executar diariamente às 3:00 AM');
}

// ================================
// EXECUÇÃO
// ================================

async function main() {
    const args = process.argv.slice(2);
    
    if (args.includes('--schedule')) {
        console.log('🕐 Iniciando modo scheduler...');
        startScheduler();
    } else {
        // Execução única
        try {
            await populateDatabase();
            process.exit(0);
        } catch (error) {
            console.error('❌ Erro fatal:', error.message);
            process.exit(1);
        }
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    main();
}

module.exports = { populateDatabase };