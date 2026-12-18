const $ = id => document.getElementById(id);
const video = $('video'), canvas = $('overlay'), ctx = canvas.getContext('2d');
const status = $('status');
let images = [1, 2, 3, 4].map(n => ({src: `sample-${n}.svg`, name: `風景 ${n}`}));
let mode = 'hand', faceReady = false;
let index = 0, stream = null, detector = null, running = false, starting = false, frame = 0;
let lastVideoTime = -1, history = [], lastAction = 0, heldGesture = '', heldSince = 0, firedGesture = '';
function show() { $('image').src = images[index].src; $('image').alt = images[index].name; $('caption').textContent = images[index].name; $('counter').textContent = `${String(index + 1).padStart(2, '0')} / ${String(images.length).padStart(2, '0')}`; }
function go(i) { index = ((i % images.length) + images.length) % images.length; show(); }
$('first').onclick = () => go(0); $('last').onclick = () => go(images.length - 1);
$('prev').onclick = () => go(index - 1); $('next').onclick = () => go(index + 1);
$('files').onchange = e => { const files = [...e.target.files].filter(f => f.type.startsWith('image/')); if (!files.length) return; images.forEach(i => { if (i.src.startsWith('blob:')) URL.revokeObjectURL(i.src); }); images = files.map(f => ({src: URL.createObjectURL(f), name: f.name})); index = 0; show(); e.target.value = ''; };
function stop() { $('image').classList.remove('faded', 'flipped'); running = false; cancelAnimationFrame(frame); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; ctx.clearRect(0, 0, canvas.width, canvas.height); $('camera-placeholder').hidden = false; $('start').disabled = false; $('stop').disabled = true; status.textContent = '攝影機已關閉'; history = []; heldGesture = ''; firedGesture = ''; lastVideoTime = -1; }
$('stop').onclick = stop;
async function setMode(next) {
  if (starting || next === mode) return;
  const wasRunning = running;
  if (running) stop();
  mode = next;
  for (const [id, value] of [['hand-mode', 'hand'], ['face-mode', 'face']]) {
    $(id).classList.toggle('primary', value === mode);
    $(id).setAttribute('aria-pressed', String(value === mode));
  }
  status.textContent = mode === 'hand' ? '手勢模式' : '表情模式';
  if (wasRunning) $('start').click();
}
$('hand-mode').onclick = () => setMode('hand');
$('face-mode').onclick = () => setMode('face');
async function loadFace() {
  if (faceReady) return;
  if (!window.faceapi) await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js';
    script.onload = resolve; script.onerror = () => { script.remove(); reject(new Error('表情辨識套件載入失敗，請檢查網路')); };
    document.head.appendChild(script);
  });
  const url = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights';
  await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(url), faceapi.nets.faceExpressionNet.loadFromUri(url)]);
  faceReady = true;
}
async function faceLoop() {
  if (!running || mode !== 'face') return;
  try {
    const result = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions()).withFaceExpressions();
    if (!running || mode !== 'face') return;
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!result) status.textContent = '未偵測到臉部';
    else {
      const box = result.detection.box;
      ctx.strokeStyle = '#c9f5bb'; ctx.lineWidth = 3; ctx.strokeRect(box.x, box.y, box.width, box.height);
      const [label, score] = Object.entries(result.expressions).reduce((best, entry) => entry[1] > best[1] ? entry : best);
      const names = {happy: '開心', sad: '難過', angry: '生氣'};
      status.textContent = names[label] && score >= 0.4 ? `表情：${names[label]}（${Math.round(score * 100)}%）` : '表情：未明確辨識';
    }
    frame = requestAnimationFrame(faceLoop);
  } catch (err) { stop(); status.textContent = `表情辨識中斷：${err.message}`; }
}
$('start').onclick = async () => {
  if (starting || running) return;
  starting = true; $('start').disabled = true; $('hand-mode').disabled = true; $('face-mode').disabled = true; status.textContent = '正在載入辨識模型…';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('請使用 HTTPS 或 localhost 開啟，並確認瀏覽器支援攝影機。');
    if (mode === 'face') await loadFace();
    if (mode === 'hand' && !detector) {
      const {HandLandmarker, FilesetResolver} = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm');
      const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm');
      detector = await HandLandmarker.createFromOptions(vision, {baseOptions: {modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'}, runningMode: 'VIDEO', numHands: 1});
    }
    status.textContent = '等待攝影機權限…';
    stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'user'}, audio: false});
    video.srcObject = stream; await video.play(); running = true; $('stop').disabled = false; $('camera-placeholder').hidden = true; status.textContent = '偵測中'; frame = requestAnimationFrame(mode === 'hand' ? loop : faceLoop);
  } catch (err) { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; $('start').disabled = false; status.textContent = `啟動失敗：${err.message || '請檢查網路與攝影機權限'}`; }
  finally { starting = false; $('hand-mode').disabled = false; $('face-mode').disabled = false; }
};
function extended(p, tip, pip, mcp) { return Math.hypot(p[tip].x-p[0].x,p[tip].y-p[0].y) > Math.hypot(p[pip].x-p[0].x,p[pip].y-p[0].y) * 1.12 && Math.hypot(p[tip].x-p[mcp].x,p[tip].y-p[mcp].y) > Math.hypot(p[pip].x-p[mcp].x,p[pip].y-p[mcp].y) * 1.3; }
function loop(now) {
  if (!running) return;
  try {
    if (video.currentTime !== lastVideoTime && video.readyState >= 2) {
      lastVideoTime = video.currentTime; const result = detector.detectForVideo(video, now); canvas.width = video.videoWidth; canvas.height = video.videoHeight; ctx.clearRect(0, 0, canvas.width, canvas.height);
      const p = result.landmarks[0];
      if (p) {
        for (const point of p) { ctx.beginPath(); ctx.arc(point.x * canvas.width, point.y * canvas.height, 4, 0, 2 * Math.PI); ctx.fillStyle = '#c9f5bb'; ctx.fill(); }
        const fingers = [[8,6,5],[12,10,9],[16,14,13],[20,18,17]].map(a => extended(p, ...a));
        const palmSize = Math.hypot(p[5].x - p[17].x, p[5].y - p[17].y);
        const ok = palmSize > 0 && Math.hypot(p[4].x - p[8].x, p[4].y - p[8].y) < palmSize * 0.4 && fingers[1] && fingers[2] && fingers[3];
        $('image').classList.toggle('flipped', ok);
        $('image').classList.toggle('faded', !ok && fingers.every(finger => !finger));
        const gesture = fingers[0] && !fingers[1] && !fingers[2] && !fingers[3] ? 'first' : !fingers[0] && !fingers[1] && !fingers[2] && fingers[3] ? 'last' : '';
        if (gesture !== heldGesture) { heldGesture = gesture; heldSince = now; firedGesture = ''; }
        if (gesture && gesture !== firedGesture && now - heldSince > 500 && now - lastAction > 900) { go(gesture === 'first' ? 0 : images.length - 1); firedGesture = gesture; lastAction = now; status.textContent = gesture === 'first' ? '食指：第一張' : '小指：最後一張'; }
        if (!gesture && fingers.every(Boolean)) {
          const x = 1 - (p[0].x + p[5].x + p[9].x + p[13].x + p[17].x) / 5;
          history.push({x, time: now}); history = history.filter(v => now - v.time < 650);
          if (history.length > 1 && now - lastAction > 1000) { const dx = x - history[0].x; if (Math.abs(dx) > .20) { go(index + (dx > 0 ? 1 : -1)); status.textContent = dx > 0 ? '手掌向右：下一張' : '手掌向左：上一張'; lastAction = now; history = []; } }
        } else history = [];
      } else { $('image').classList.remove('faded', 'flipped'); history = []; heldGesture = ''; firedGesture = ''; }
    }
    frame = requestAnimationFrame(loop);
  } catch (err) { stop(); status.textContent = `辨識中斷：${err.message}`; }
}
window.addEventListener('pagehide', stop); show();
