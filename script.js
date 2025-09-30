(() => {
    const pads = Array.from(document.querySelectorAll('.pad'));
    const startBtn = document.getElementById('startBtn');
    const strictBtn = document.getElementById('strictBtn');
    const statusEl = document.getElementById('status');
    const levelDisplay = document.getElementById('levelDisplay');
    const highScoreDisplay = document.getElementById('highScoreDisplay');
  
    let sequence = [];
    let playerIdx = 0;
    let playing = false;
    let strict = false;
    let inputEnabled = false;
    let level = 0;
    let speed = 650; 
    let audioCtx = null;
  
    // High score lưu bằng localStorage
    let highScore = parseInt(localStorage.getItem("simonHighScore")) || 0;
    highScoreDisplay.textContent = highScore;
  
    const freqs = [329.63, 261.63, 196.00, 146.83];
  
    function logStatus(t){ statusEl.textContent = t; }
    function ensureAudio(){
      if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    function playTone(i, duration=300){
      ensureAudio();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.frequency.value = freqs[i];
      o.type = 'sine';
      g.gain.value = 0.0001;
      o.connect(g); g.connect(audioCtx.destination);
      const now = audioCtx.currentTime;
      g.gain.linearRampToValueAtTime(0.12, now + 0.01);
      o.start(now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration/1000);
      o.stop(now + duration/1000 + 0.02);
    }
    function flashPad(i, ms=300){
      const el = pads[i];
      return new Promise(res=>{
        el.classList.remove('dim');
        playTone(i, ms);
        setTimeout(()=>{
          el.classList.add('dim');
          setTimeout(res, 80);
        }, ms);
      });
    }
    function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
  
    async function playSequence(){
      inputEnabled = false;
      logStatus('Watching');
      await sleep(400);
      const effective = Math.max(200, 600 - level*20); // tốc độ hiển thị giảm dần theo level
      for(let i=0;i<sequence.length;i++){
        await flashPad(sequence[i], effective);
        await sleep(200); // khoảng nghỉ giữa 2 lần nháy
      }
      logStatus('Your turn');
      inputEnabled = true;
      playerIdx = 0;
    }
  
    function randomChoice(){ return Math.floor(Math.random()*4); }
  
    function nextRound(){
      sequence.push(randomChoice());
      level = sequence.length;
      levelDisplay.textContent = 'Level: ' + level;
  
      // cập nhật high score
      if(level > highScore){
        highScore = level;
        localStorage.setItem("simonHighScore", highScore);
        highScoreDisplay.textContent = highScore;
      }
  
      playSequence();
    }
  
    function startGame(){
      sequence = [];
      level = 0;
      levelDisplay.textContent = 'Level: 0';
      playing = true;
      logStatus('Get ready');
      setTimeout(()=> nextRound(), 600);
    }
  
    // Hiện overlay khi thua
    function wrongAnswer(){
      inputEnabled = false;
      logStatus('Wrong!');
      document.getElementById("loseOverlay").style.display = "flex";
  
      Promise.all(pads.map((p,i)=>flashPad(i,120))).then(async ()=>{
        if(strict){
          await sleep(500);
          startGame();
        } else {
          await sleep(700);
          playSequence();
        }
      });
    }
  
    function win(){
      inputEnabled = false;
      logStatus('You win!');
      (async ()=>{
        for(let i=0;i<5;i++){
          await Promise.all(pads.map((p,j)=>flashPad(j,90)));
          await sleep(80);
        }
        await sleep(400);
        startGame();
      })();
    }
  
    pads.forEach((pad, idx)=>{
      pad.classList.add('dim');
      pad.addEventListener('click', async ()=>{
        if(!inputEnabled) return;
        if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        await flashPad(idx, 180);
        if(sequence[playerIdx] === idx){
          playerIdx++;
          if(playerIdx === sequence.length){
            inputEnabled = false;
            if(sequence.length >= 20){ win(); return; }
            await sleep(500);
            nextRound();
          }
        } else {
          wrongAnswer();
        }
      });
    });
  
    startBtn.addEventListener('click', ()=>{
      if(!playing){
        startGame();
        startBtn.textContent = 'Restart';
      } else {
        startGame();
      }
    });
  
    strictBtn.addEventListener('click', ()=>{
      strict = !strict;
      strictBtn.textContent = 'Strict: ' + (strict ? 'On' : 'Off');
    });
  
    // Đóng overlay khi nhấn nút Close
    document.getElementById("closeOverlay").addEventListener("click", () => {
      document.getElementById("loseOverlay").style.display = "none";
    });
  })();
  