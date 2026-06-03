const { parentPort } = require('worker_threads');

let isDay = true;

/*
| CICLO DIA / NOCHE
*/

setInterval(() => {

    isDay = !isDay;

    parentPort.postMessage({
        type: 'DAY_NIGHT',
        payload: isDay ? 'DAY' : 'NIGHT'
    });

}, 30000);

/*
| GENERACION DE RECURSOS
*/

setInterval(() => {

    const resource = {
        id: Date.now(),
        type: 'WOOD',
        x: Math.floor(Math.random() * 800),
        y: Math.floor(Math.random() * 600)
    };

    parentPort.postMessage({
        type: 'RESOURCE_CREATED',
        payload: resource
    });

}, 10000);