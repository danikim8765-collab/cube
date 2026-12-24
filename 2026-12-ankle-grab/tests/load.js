for (const f of ['config', 'engine', 'builder', 'levels']) require('../js/' + f + '.js');
module.exports = globalThis.Game;
