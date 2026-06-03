const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { Worker } = require('worker_threads');

const app = express();

app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: '*'
    }
});

const PORT = 3000;

/*
| UTILIDADES
*/

function generateResourceId() {
    return `resource_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/*
| ESTADO GLOBAL
*/

const players = {};

const worldState = {
    dayNight: 'DAY',
    resources: []
};

/*
| WORKER THREAD
*/

const entornoWorker = new Worker('./entorno-worker.js');

entornoWorker.on('message', (message) => {

    switch (message.type) {

        case 'DAY_NIGHT':

            worldState.dayNight = message.payload;

            io.emit('dayNightChanged', worldState.dayNight);

            break;

        case 'RESOURCE_CREATED':

            const resource = {
                id: generateResourceId(),
                ...message.payload
            };

            worldState.resources.push(resource);

            io.emit('resourceCreated', resource);

            break;
    }
});

/*
| SOCKETS
*/

io.on('connection', (socket) => {

    console.log(`Jugador conectado: ${socket.id}`);

    players[socket.id] = {
        id: socket.id,
        x: 100,
        y: 100
    };
    // Inicializar contador de recursos recolectados por el jugador
    players[socket.id].collected = 0;

    socket.emit('initialWorldState', {
        players,
        resources: worldState.resources,
        dayNight: worldState.dayNight
    });

    io.emit('playersUpdated', players);

    socket.on('playerMove', (position) => {

        if (!players[socket.id]) return;

        players[socket.id].x = position.x;
        players[socket.id].y = position.y;

        io.emit('playersUpdated', players);
    });

    socket.on('resourceCollected', (data) => {

        if (!data.resourceId) return;

        // Remover el recurso del estado global
        worldState.resources = worldState.resources.filter(
            r => r.id !== data.resourceId
        );

        // Emitir a todos que se recolectó un recurso
        // Actualizar contador en el estado de jugadores
        if (players[socket.id]) {
            players[socket.id].collected = (players[socket.id].collected || 0) + 1;
        }

        io.emit('resourceCollected', {
            playerId: socket.id,
            resourceId: data.resourceId
        });

        // Informar a todos sobre la actualización de jugadores (incluye contadores)
        io.emit('playersUpdated', players);

        console.log(`Jugador ${socket.id} recolectó un recurso`);
    });

    socket.on('disconnect', () => {

        console.log(`Jugador desconectado: ${socket.id}`);

        delete players[socket.id];

        io.emit('playersUpdated', players);
    });
});

server.listen(PORT, () => {
    console.log(`Servidor iniciado en puerto ${PORT}`);
});