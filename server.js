const express = require('express');
const http = require('http');
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

let rooms = {};

io.on('connection', (socket) => {
    console.log('Игрок подключился:', socket.id);

    socket.on('create_room', () => {
        const code = Math.floor(1000 + Math.random() * 9000).toString();
        rooms[code] = { host: socket.id, players: [socket.id] };
        socket.join(code);
        socket.emit('room_created', { code: code });
        console.log('Создана комната:', code);
    });

    socket.on('join_room', (data) => {
        const code = data.code;
        if (rooms[code]) {
            if (rooms[code].players.length >= 4) {
                socket.emit('room_joined', { success: false, msg: 'Комната заполнена' });
                return;
            }
            rooms[code].players.push(socket.id);
            socket.join(code);
            socket.emit('room_joined', { success: true, code: code });
            io.to(code).emit('player_joined', { id: socket.id });
        } else {
            socket.emit('room_joined', { success: false, msg: 'Комната не найдена' });
        }
    });

    socket.on('move', (data) => {
        if (data.room) {
            socket.to(data.room).emit('player_moved', { id: socket.id, x: data.x, y: data.y, z: data.z });
        }
    });

    socket.on('disconnect', () => {
        for (let code in rooms) {
            if (rooms[code].players.includes(socket.id)) {
                io.to(code).emit('player_left', { id: socket.id });
                rooms[code].players = rooms[code].players.filter(id => id !== socket.id);
                if (rooms[code].players.length === 0) delete rooms[code];
            }
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Сервер на порту ' + PORT));
