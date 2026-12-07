const $ = id => document.getElementById(id), read = (k, d) => {
    try {
        return JSON.parse(localStorage.getItem(k)) ?? d;
    }
    catch {
        return d;
    }
}, save = (k, v) => {
    try {
        localStorage.setItem(k, JSON.stringify(v));
    }
    catch {
        toast('No se pudo guardar en este dispositivo');
    }
};
let game = read('df-game', null), records = read('df-history', []), sound = read('df-sound', true), timer, audio;
const node = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text !== undefined)
        e.textContent = text;
    if (cls)
        e.className = cls;
    return e;
};
function toast(t) {
    $('toast').textContent = t;
    clearTimeout(timer);
    timer = setTimeout(() => $('toast').textContent = '', 2400);
}
function play(win = false) {
    if (!sound)
        return;
    try {
        audio ??= new (window.AudioContext || window.webkitAudioContext)();
        audio.resume();
        (win ? [392, 523, 659, 784] : [180, 110]).forEach((f, i) => {
            const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * (win ? .12 : .045);
            o.type = win ? 'sine' : 'triangle';
            o.frequency.value = f;
            g.gain.setValueAtTime(.13, t);
            g.gain.exponentialRampToValueAtTime(.001, t + .12);
            o.connect(g).connect(audio.destination);
            o.start(t);
            o.stop(t + .13);
        });
    }
    catch { }
}
function names() {
    const old = [...$('names').querySelectorAll('input')].map(x => x.value);
    $('names').replaceChildren();
    for (let i = 0; i < Number($('mode').value); i++) {
        const l = node('label', Number($('mode').value) === 2 ? `Equipo ${i + 1}` : `Jugador ${i + 1}`), input = node('input');
        input.maxLength = 40;
        input.placeholder = Number($('mode').value) === 2 ? ['Los Duros', 'Los Tigres'][i] : `Jugador ${i + 1}`;
        input.value = old[i] || '';
        l.append(input);
        $('names').append(l);
    }
}
function view(v) {
    if (v === 'game' && !game) {
        toast('Primero arma tu partida');
        v = 'home';
    }
    for (const id of ['home', 'game', 'history'])
        $(id).hidden = id !== v;
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
    $('resume').hidden = !game;
    if (v === 'game')
        render();
    if (v === 'history')
        history();
    window.scrollTo(0, 0);
}
function totals() {
    const t = game.names.map(() => 0);
    game.rounds.forEach(r => t[r.team] += r.points);
    return t;
}
function winner() {
    return totals().findIndex(x => x >= game.target);
}
function persist() {
    save('df-game', game);
    save('df-history', records);
}
function render() {
    const t = totals(), w = winner();
    $('goal').textContent = `A ${game.target} puntos · ${game.rounds.length} manos`;
    $('scores').replaceChildren();
    $('team').replaceChildren();
    game.names.forEach((n, i) => {
        const c = node('article', undefined, 'score'), track = node('div', undefined, 'track'), bar = node('i');
        bar.style.width = Math.min(100, t[i] / game.target * 100) + '%';
        track.append(bar);
        c.append(node('b', n), node('strong', t[i]), node('small', `${Math.max(0, game.target - t[i])} para ganar`), track);
        $('scores').append(c);
        const opt = node('option', n);
        opt.value = i;
        $('team').append(opt);
    });
    $('entry').hidden = w >= 0;
    $('winner').hidden = w < 0;
    $('winner').replaceChildren();
    if (w >= 0) {
        const img = node('img');
        img.src = 'assets/logo.webp';
        img.alt = '';
        $('winner').append(img, node('h2', `¡Se acabó el abuso, ${game.names[w]}!`), node('p', `Ganaron con ${t[w]} puntos.`));
        if (t.some((x, i) => i !== w && x === 0))
            $('winner').append(node('p', '¡Hubo zapatero!'));
    }
    $('undo').disabled = !game.rounds.length;
    $('rounds').replaceChildren();
    if (!game.rounds.length)
        $('rounds').append(node('p', 'Todavía no se ha jugado la primera mano.'));
    [...game.rounds].reverse().forEach((r, i) => {
        const row = node('div', undefined, 'item'), a = node('div', game.names[r.team]);
        a.append(node('small', `Mano ${game.rounds.length - i} · ${r.kind}`));
        row.append(a, node('b', `+${r.points}`));
        $('rounds').append(row);
    });
}
function history() {
    $('records').replaceChildren();
    if (!records.length)
        $('records').append(node('p', 'Todavía no hay partidas terminadas.'));
    [...records].reverse().forEach(r => {
        const c = node('article', undefined, 'panel');
        c.append(node('h2', `🏆 ${r.names[r.winner]}`), node('p', r.names.map((n, i) => `${n}: ${r.totals[i]}`).join(' · ')), node('small', new Date(r.date).toLocaleString('es-DO')));
        $('records').append(c);
    });
}
$('mode').onchange = names;
$('target').onchange = () => {
    $('customWrap').hidden = $('target').value !== 'custom';
    $('custom').disabled = $('customWrap').hidden;
};
$('target').onchange();
names();
$('setup').onsubmit = e => {
    e.preventDefault();
    if (game && winner() < 0 && !confirm('¿Reemplazar la partida actual?'))
        return;
    const target = Number($('target').value === 'custom' ? $('custom').value : $('target').value);
    if (!Number.isInteger(target) || target < 1 || target > 99999)
        return;
    game = { id: Date.now(), names: [...$('names').querySelectorAll('input')].map(x => x.value.trim() || x.placeholder), target, rounds: [] };
    persist();
    view('game');
    play();
};
$('round').onsubmit = e => {
    e.preventDefault();
    if (!game || winner() >= 0)
        return;
    const points = Number($('points').value), team = Number($('team').value);
    if (!Number.isInteger(points) || points < 0 || points > 9999 || !$('points').value)
        return;
    game.rounds.push({ team, points, kind: $('kind').value });
    const w = winner();
    if (w >= 0)
        records.push({ id: game.id, names: [...game.names], totals: totals(), winner: w, date: Date.now() });
    persist();
    $('round').reset();
    render();
    play(w >= 0);
    toast(w >= 0 ? '¡Tenemos ganador!' : '¡Eso va pa’ la libreta!');
};
$('undo').onclick = () => {
    if (!game.rounds.length)
        return;
    records = records.filter(r => r.id !== game.id);
    game.rounds.pop();
    persist();
    render();
    toast('Mano eliminada');
};
$('resume').onclick = () => view('game');
$('leave').onclick = $('restart').onclick = () => view('home');
$('clear').onclick = () => {
    if (confirm('¿Borrar todas las partidas del historial?')) {
        records = [];
        persist();
        history();
    }
};
document.querySelectorAll('nav button').forEach(b => b.onclick = () => view(b.dataset.view));
function theme() {
    document.body.classList.toggle('light', read('df-light', false));
    $('theme').textContent = document.body.classList.contains('light') ? '☾' : '☀';
}
$('theme').onclick = () => {
    save('df-light', !document.body.classList.contains('light'));
    theme();
};
function soundLabel() {
    $('sound').textContent = sound ? '♪' : '×♪';
    $('sound').setAttribute('aria-pressed', String(sound));
}
$('sound').onclick = () => {
    sound = !sound;
    save('df-sound', sound);
    soundLabel();
    play();
};
theme();
soundLabel();
view(game ? 'game' : 'home');
setTimeout(() => {
    $('splash').classList.add('out');
    setTimeout(() => $('splash').remove(), 400);
}, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1200);
if ('serviceWorker' in navigator && location.protocol.startsWith('http'))
    navigator.serviceWorker.register('./sw.js').catch(() => { });
function welcomeKnock() {
    if (!sound)
        return;
    try {
        audio ??= new (window.AudioContext || window.webkitAudioContext)();
        const hit = () => {
            if (audio.state !== 'running')
                return false;
            const t = audio.currentTime;
            const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * .13), audio.sampleRate);
            const samples = buffer.getChannelData(0);
            for (let i = 0; i < samples.length; i++) {
                const x = i / audio.sampleRate;
                samples[i] = .55 * (Math.random() * 2 - 1) * Math.exp(-x * 155) + .32 * Math.sin(2 * Math.PI * 185 * x) * Math.exp(-x * 55) + .17 * Math.sin(2 * Math.PI * 760 * x) * Math.exp(-x * 100);
            }
            const source = audio.createBufferSource();
            source.buffer = buffer;
            source.connect(audio.destination);
            source.start(t);
            return true;
        };
        let played = false;
        const cleanup = () => {
            document.removeEventListener('pointerup', unlock, true);
            document.removeEventListener('keydown', unlock, true);
        };
        const attempt = () => {
            if (!played && sound && hit()) {
                played = true;
                cleanup();
            }
        };
        const unlock = () => {
            if (!sound) {
                cleanup();
                return;
            }
            audio.resume().then(attempt).catch(() => { });
        };
        document.addEventListener('pointerup', unlock, true);
        document.addEventListener('keydown', unlock, true);
        audio.resume().then(attempt).catch(() => { });
    }
    catch { }
}
welcomeKnock();
