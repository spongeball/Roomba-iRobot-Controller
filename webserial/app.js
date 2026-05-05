let port = null;
let writer = null;
let reader = null;
let motorState = 0;
let driveInterval = null;
let rxBuffer = [];

// ── Logging ──

function log(msg) {
  const el = document.getElementById('log');
  el.textContent += msg + '\n';
  el.scrollTop = el.scrollHeight;
}

function clearLog() {
  document.getElementById('log').textContent = '';
}

// ── Serial send ──

async function send(bytes) {
  if (!writer) { log('Non connesso!'); return; }
  try {
    await writer.write(new Uint8Array(bytes));
    log('TX: [' + bytes.join(', ') + ']');
  } catch(e) {
    log('Errore TX: ' + e.message);
  }
}

// ── Serial read loop ──

async function startReadLoop() {
  while (reader) {
    try {
      const { value, done } = await reader.read();
      if (done) break;
      if (value && value.length > 0) {
        const arr = Array.from(value);
        rxBuffer.push(...arr);
        log('RX: [' + arr.join(', ') + ']');
      }
    } catch(e) {
      if (e.name !== 'AbortError') log('RX errore: ' + e.message);
      break;
    }
  }
}

// ── Init sequence ──

async function initSequence() {
  log('--- INIT: Start [128] ...');
  await send([128]);
  await new Promise(r => setTimeout(r, 500));
  log('--- INIT: Control [130] ...');
  await send([130]);
  await new Promise(r => setTimeout(r, 100));
  log('--- INIT: pronto.');
}

// ── Drive ──

function int16Bytes(v) {
  if (v < 0) v = 65536 + v;
  return [v >> 8, v & 0xFF];
}

function drive(velocity, radius) {
  const vb = int16Bytes(velocity);
  const rb = int16Bytes(radius);
  send([137, vb[0], vb[1], rb[0], rb[1]]);
}

function driveStop() { send([137, 0, 0, 0, 0]); }

function startDrive(dir) {
  if (driveInterval) return;
  const vel = parseInt(document.getElementById('velocity').value);
  const actions = {
    forward:  () => drive(vel, 32768),
    backward: () => drive(-vel, 32768),
    left:     () => drive(vel, 500),
    right:    () => drive(vel, -500),
  };
  actions[dir]();
  driveInterval = setInterval(actions[dir], 200);
}

function stopDrive() {
  if (driveInterval) { clearInterval(driveInterval); driveInterval = null; }
  driveStop();
}

// ── Motors ──

function toggleMotor(type) {
  const bits  = { side: 1, vacuum: 2, main: 4 };
  const ids   = { side: 'btnSideBrush', vacuum: 'btnVacuum', main: 'btnMainBrush' };
  const names = { side: 'Side Brush', vacuum: 'Vacuum', main: 'Main Brush' };
  motorState ^= bits[type];
  const on = !!(motorState & bits[type]);
  const btn = document.getElementById(ids[type]);
  btn.textContent = names[type] + (on ? ' ON' : ' OFF');
  btn.className = on ? 'active' : '';
  send([138, motorState]);
}

// ── LEDs ──

function updateLeds() {
  let ledBits = 0;
  if (document.getElementById('ledDirt').checked)  ledBits |= 1;
  if (document.getElementById('ledMax').checked)   ledBits |= 2;
  if (document.getElementById('ledClean').checked) ledBits |= 4;
  if (document.getElementById('ledSpot').checked)  ledBits |= 8;
  ledBits |= (parseInt(document.getElementById('ledStatus').value) << 4);
  const color = parseInt(document.getElementById('pwrColor').value);
  const intensity = parseInt(document.getElementById('pwrInt').value);
  document.getElementById('pwrColorVal').textContent = color;
  document.getElementById('pwrIntVal').textContent = intensity;
  send([139, ledBits, color, intensity]);
}

// ── Sensors ──

async function readSensors(packet) {
  rxBuffer = [];
  await send([142, packet]);
  await new Promise(r => setTimeout(r, 400));
  if (rxBuffer.length > 0) {
    log('Sensors p' + packet + ' (' + rxBuffer.length + 'B): [' + rxBuffer.join(', ') + ']');
  } else {
    log('Nessuna risposta per packet ' + packet);
  }
  return rxBuffer.slice();
}

async function readAndDisplaySensors() {
  const b = await readSensors(0);
  if (b.length < 26) { log('Packet 0 incompleto (' + b.length + '/26 bytes)'); return; }

  const chgStates = ['Not Charging','Chg Recovery','Charging','Trickle Chg','Waiting','Chg Error'];
  const signed16 = (hi, lo) => { const v = (hi << 8) | lo; return v > 32767 ? v - 65536 : v; };
  const yesno = v => v ? 'SI' : 'no';

  const bumps       = b[0];
  const bumpR       = !!(bumps & 0x01);
  const bumpL       = !!(bumps & 0x02);
  const wall        = !!(b[1] & 0x01);
  const cliffL      = !!(b[2] & 0x01);
  const cliffFL     = !!(b[3] & 0x01);
  const cliffFR     = !!(b[4] & 0x01);
  const cliffR      = !!(b[5] & 0x01);
  const vwall       = !!(b[6] & 0x01);
  const dirtL       = b[8];
  const dirtR       = b[9];
  const distance    = signed16(b[12], b[13]);
  const angle       = signed16(b[14], b[15]);
  const chgState    = b[16] <= 5 ? chgStates[b[16]] : '?';
  const voltage     = ((b[17] << 8) | b[18]);
  const current     = signed16(b[19], b[20]);
  const temp        = b[21] > 127 ? b[21] - 256 : b[21];
  const charge      = (b[22] << 8) | b[23];
  const capacity    = (b[24] << 8) | b[25];

  const sv = (id, val) => { document.getElementById(id).textContent = val; };

  sv('s-charging', chgState);
  sv('s-voltage',  voltage + ' mV');
  sv('s-current',  current + ' mA');
  sv('s-temp',     temp + ' °C');
  sv('s-charge',   charge + '/' + capacity + ' mAh');
  sv('s-bump-l',   yesno(bumpL));
  sv('s-bump-r',   yesno(bumpR));
  sv('s-wall',     yesno(wall));
  sv('s-vwall',    yesno(vwall));
  sv('s-cliff-l',  yesno(cliffL));
  sv('s-cliff-fl', yesno(cliffFL));
  sv('s-cliff-fr', yesno(cliffFR));
  sv('s-cliff-r',  yesno(cliffR));
  sv('s-distance', distance + ' mm');
  sv('s-angle',    angle + ' mm');
  sv('s-dirt-l',   dirtL);
  sv('s-dirt-r',   dirtR);

  // evidenzia valori attivi
  ['s-bump-l','s-bump-r','s-wall','s-vwall','s-cliff-l','s-cliff-fl','s-cliff-fr','s-cliff-r']
    .forEach(id => {
      document.getElementById(id).className = 'sv' + (document.getElementById(id).textContent === 'SI' ? ' sv-alert' : '');
    });
}

// ── Connection ──

function setConnected(connected) {
  document.getElementById('btnConnect').disabled = connected;
  document.getElementById('btnDisconnect').disabled = !connected;
  const controls = document.getElementById('controls');
  controls.style.opacity = connected ? '1' : '0.4';
  controls.style.pointerEvents = connected ? 'auto' : 'none';
  const status = document.getElementById('status');
  status.textContent = connected ? 'Connesso' : 'Non connesso';
  status.className = connected ? 'connected' : '';
}

document.getElementById('btnConnect').addEventListener('click', async () => {
  try {
    port = await navigator.serial.requestPort();
    await port.open({ baudRate: 57600, dataBits: 8, parity: 'none', stopBits: 1 });
    writer = port.writable.getWriter();
    reader = port.readable.getReader();
    startReadLoop();
    setConnected(true);
    log('Connesso. Invia Start [128] poi Control [130] per iniziare.');
  } catch(e) {
    log('Errore connessione: ' + e.message);
  }
});

document.getElementById('btnDisconnect').addEventListener('click', async () => {
  try {
    if (driveInterval) { clearInterval(driveInterval); driveInterval = null; }
    if (reader) { await reader.cancel(); reader.releaseLock(); reader = null; }
    if (writer) { writer.releaseLock(); writer = null; }
    if (port) { await port.close(); port = null; }
    setConnected(false);
    log('Disconnesso.');
  } catch(e) {
    log('Errore disconnessione: ' + e.message);
  }
});
