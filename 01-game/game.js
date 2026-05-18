(function() {
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const canvasWrapper = document.getElementById('canvas-wrapper');

    const startScreen = document.getElementById('start-screen');
    const gameScreen = document.getElementById('game-screen');
    const gameOverScreen = document.getElementById('game-over-screen');
    const scoreDisplay = document.getElementById('score');
    const finalScoreDisplay = document.getElementById('final-score');
    const menuBestScore = document.getElementById('menu-best-score');
    const newBestDisplay = document.getElementById('new-best');
    const soundOn = document.getElementById('sound-on');
    const soundOff = document.getElementById('sound-off');
    const musicOn = document.getElementById('music-on');
    const musicOff = document.getElementById('music-off');

    let audioCtx = null;
    let soundEnabled = true;
    let musicEnabled = true;
    let musicOsc = null;
    let musicGain = null;
    let musicIndex = 0;
    let musicInterval = null;
    
    const NOTES = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784];
    const MELODY = [0, 2, 4, 5, 4, 2, 0, 2, 4, 7, 5, 4, 2, 0, 4, 2];

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        startMusic();
    }
    
    function startMusic() {
        if (!musicEnabled || !audioCtx || musicInterval) return;
        
        musicGain = audioCtx.createGain();
        musicGain.gain.value = 0.08;
        musicGain.connect(audioCtx.destination);
        
        musicInterval = setInterval(() => {
            if (!musicEnabled || gameState !== 'playing') return;
            
            const osc = audioCtx.createOscillator();
            osc.type = 'square';
            osc.frequency.value = NOTES[MELODY[musicIndex % MELODY.length]];
            osc.connect(musicGain);
            
            const now = audioCtx.currentTime;
            osc.start(now);
            osc.stop(now + 0.12);
            
            musicIndex++;
        }, 150);
    }
    
    function stopMusic() {
        if (musicInterval) {
            clearInterval(musicInterval);
            musicInterval = null;
        }
    }

    function playSound(type) {
        if (!soundEnabled || !audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        const now = audioCtx.currentTime;

        switch(type) {
            case 'jump':
                osc.type = 'square';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
                osc.start(now);
                osc.stop(now + 0.15);
                break;
            case 'score':
                osc.type = 'sine';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
                osc.start(now);
                osc.stop(now + 0.2);
                break;
            case 'hit':
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(200, now);
                osc.frequency.exponentialRampToValueAtTime(50, now + 0.3);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
                osc.start(now);
                osc.stop(now + 0.3);
                break;
            case 'powerup':
                osc.type = 'sine';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.setValueAtTime(600, now + 0.1);
                osc.frequency.setValueAtTime(800, now + 0.2);
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
                osc.start(now);
                osc.stop(now + 0.3);
                break;
        }
    }

    const GROUND_HEIGHT = 60;
    let gameState = 'menu';
    let score = 0;
    let bestScore = parseInt(localStorage.getItem('neonDashBest')) || 0;
    let difficulty = 1;
    let gameSpeed = 5;
    let frameCount = 0;

    let player = {
        x: 0,
        y: 0,
        width: 40,
        height: 40,
        velocityY: 0,
        isJumping: false,
        jumpPower: -14,
        gravity: 0.65,
        hitboxShrink: 5,
        jumpsLeft: 2,
        maxJumps: 2,
        hasShield: false,
        shieldTimer: 0
    };

    let obstacles = [];
    let particles = [];
    let groundLines = [];
    let graceActive = true;
    let powerups = [];
    let slowActive = false;
    let slowTimer = 0;

    menuBestScore.textContent = bestScore;

    function resizeCanvas() {
        const container = canvas.parentElement.parentElement;
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;

        player.x = canvas.width * 0.15;
        player.y = canvas.height - GROUND_HEIGHT - player.height;

        groundLines = [];
        for (let i = 0; i < Math.ceil(canvas.width / 100) + 2; i++) {
            groundLines.push({ x: i * 100, speed: gameSpeed });
        }
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    function showScreen(screen) {
        [startScreen, gameScreen, gameOverScreen].forEach(s => s.classList.remove('active'));
        screen.classList.add('active');
        
        if (screen === gameScreen) {
            resizeCanvas();
        }
    }

    function spawnObstacle() {
        const types = ['small', 'tall', 'wide'];
        const type = types[Math.floor(Math.random() * types.length)];

        let width, height, points, speed;
        switch(type) {
            case 'small':
                width = 25 + Math.random() * 15;
                height = 30 + Math.random() * 20;
                points = 1;
                speed = 1;
                break;
            case 'tall':
                width = 25 + Math.random() * 10;
                height = 60 + Math.random() * 40;
                points = 2;
                speed = 1.2;
                break;
            case 'wide':
                width = 50 + Math.random() * 30;
                height = 25 + Math.random() * 15;
                points = 3;
                speed = 0.8;
                break;
        }

        obstacles.push({
            x: canvas.width + 50,
            y: canvas.height - GROUND_HEIGHT - height,
            width,
            height,
            passed: false,
            color: Math.random() > 0.5 ? '#ff00ff' : '#00ffff',
            points,
            speedMod: speed
        });
    }
    
    function spawnPowerup() {
        const types = ['shield', 'slow', 'bonus'];
        const weights = [0.4, 0.3, 0.3];
        let rand = Math.random();
        let type = types[0];
        let cumWeight = 0;
        for (let i = 0; i < weights.length; i++) {
            cumWeight += weights[i];
            if (rand <= cumWeight) {
                type = types[i];
                break;
            }
        }
        
        let color, label;
        switch(type) {
            case 'shield':
                color = '#00ff00';
                label = 'S';
                break;
            case 'slow':
                color = '#ffff00';
                label = 'T';
                break;
            case 'bonus':
                color = '#ff00ff';
                label = 'X';
                break;
        }
        
        powerups.push({
            x: canvas.width + 50,
            y: canvas.height - GROUND_HEIGHT - 80 - Math.random() * 100,
            size: 30,
            type,
            color,
            label,
            active: true
        });
    }

    function spawnParticles(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            particles.push({
                x,
                y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10 - 5,
                size: Math.random() * 6 + 2,
                color,
                life: 1,
                decay: 0.02 + Math.random() * 0.02
            });
        }
    }

    function triggerScreenShake() {
        canvasWrapper.classList.add('shake');
        setTimeout(() => canvasWrapper.classList.remove('shake'), 300);
    }

    function jump() {
        if (player.jumpsLeft > 0) {
            player.jumpsLeft--;
            player.isJumping = true;
            player.velocityY = player.jumpPower;
            playSound('jump');
            spawnParticles(player.x + player.width / 2, player.y + player.height, '#00ffff', player.jumpsLeft === 0 ? 12 : 8);
        }
    }

    function updatePlayer() {
        player.velocityY += player.gravity;
        player.y += player.velocityY;

        const groundY = canvas.height - GROUND_HEIGHT - player.height;
        if (player.y >= groundY) {
            player.y = groundY;
            player.velocityY = 0;
            player.isJumping = false;
            player.jumpsLeft = player.maxJumps;
        }
        
        if (player.hasShield && player.shieldTimer > 0) {
            player.shieldTimer--;
            if (player.shieldTimer <= 0) {
                player.hasShield = false;
            }
        }
    }

    function updateObstacles() {
        const minGap = Math.max(80, 250 - difficulty * 8);
        const shouldSpawn = !graceActive && (frameCount % Math.floor(minGap) === 0 || obstacles.length === 0);
        
        if (shouldSpawn) {
            spawnObstacle();
        }
        
        if (!graceActive && frameCount % 300 === 0) {
            spawnPowerup();
        }
        
        const currentSpeed = slowActive ? gameSpeed * 0.5 : gameSpeed;

        for (let i = obstacles.length - 1; i >= 0; i--) {
            const obs = obstacles[i];
            obs.x -= currentSpeed * obs.speedMod;

            if (obs.x + obs.width < 0) {
                obstacles.splice(i, 1);
                continue;
            }

            if (!obs.passed && obs.x + obs.width < player.x) {
                obs.passed = true;
                score += obs.points;
                scoreDisplay.textContent = score;
                playSound('score');

                if (score % 5 === 0) {
                    difficulty += 0.8;
                    gameSpeed = 3 + difficulty;
                    spawnParticles(canvas.width / 2, canvas.height / 2, '#ffff00', 30);
                } else {
                    spawnParticles(canvas.width - 50, player.y + player.height / 2, '#00ff88', 5);
                }
            }

            if (checkCollision(player, obs)) {
                if (player.hasShield) {
                    player.hasShield = false;
                    spawnParticles(obs.x + obs.width / 2, obs.y + obs.height / 2, '#00ff00', 20);
                    playSound('powerup');
                    obstacles.splice(i, 1);
                } else {
                    gameOver();
                    return;
                }
            }
        }
        
        for (let i = powerups.length - 1; i >= 0; i--) {
            const pu = powerups[i];
            pu.x -= currentSpeed;
            
            if (pu.x + pu.size < 0) {
                powerups.splice(i, 1);
                continue;
            }
            
            if (checkCollision(player, pu)) {
                activatePowerup(pu.type);
                powerups.splice(i, 1);
            }
        }
        
        if (slowActive && slowTimer > 0) {
            slowTimer--;
            if (slowTimer <= 0) {
                slowActive = false;
            }
        }
    }
    
    function activatePowerup(type) {
        playSound('powerup');
        switch(type) {
            case 'shield':
                player.hasShield = true;
                player.shieldTimer = 600;
                spawnParticles(player.x + player.width / 2, player.y + player.height / 2, '#00ff00', 25);
                break;
            case 'slow':
                slowActive = true;
                slowTimer = 180;
                spawnParticles(canvas.width / 2, canvas.height / 2, '#ffff00', 30);
                break;
            case 'bonus':
                score += 10;
                scoreDisplay.textContent = score;
                spawnParticles(canvas.width / 2, canvas.height / 2, '#ff00ff', 40);
                break;
        }
    }
    
    function checkCollision(p, o) {
        const shrink = p.hitboxShrink;
        const px = p.x + shrink;
        const py = p.y + shrink;
        const pw = p.width - shrink * 2;
        const ph = p.height - shrink * 2;
        
        const ox = o.x;
        const oy = o.y;
        const ow = o.width || o.size;
        const oh = o.height || o.size;
        
        return px < ox + ow &&
               px + pw > ox &&
               py < oy + oh &&
               py + ph > oy;
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.3;
            p.life -= p.decay;

            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    function updateGround() {
        for (let line of groundLines) {
            line.x -= gameSpeed;
            if (line.x + 100 < 0) {
                line.x = canvas.width + 100;
            }
        }
    }

    function drawGround() {
        const groundY = canvas.height - GROUND_HEIGHT;

        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, groundY, canvas.width, GROUND_HEIGHT);

        ctx.strokeStyle = '#00ffff';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(canvas.width, groundY);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#ffffff15';
        ctx.lineWidth = 1;
        for (let line of groundLines) {
            ctx.beginPath();
            ctx.moveTo(line.x, groundY + 5);
            ctx.lineTo(line.x, canvas.height);
            ctx.stroke();
        }
    }

    function drawPlayer() {
        ctx.save();

        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#00ffff';
        ctx.fillRect(player.x, player.y, player.width, player.height);

        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(player.x, player.y, player.width, player.height);

        ctx.restore();
    }

function drawObstacles() {
        for (let obs of obstacles) {
            ctx.save();
            ctx.shadowColor = obs.color;
            ctx.shadowBlur = 15;
            ctx.fillStyle = obs.color;
            ctx.fillRect(obs.x, obs.y, obs.width, obs.height);

            ctx.shadowBlur = 5;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
            ctx.restore();
        }
    }
    
    function drawPowerups() {
        for (let pu of powerups) {
            ctx.save();
            ctx.shadowColor = pu.color;
            ctx.shadowBlur = 15;
            ctx.fillStyle = pu.color;
            ctx.fillRect(pu.x, pu.y, pu.size, pu.size);
            
            ctx.fillStyle = '#000';
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pu.label, pu.x + pu.size / 2, pu.y + pu.size / 2);
            ctx.restore();
        }
    }
    
    function drawPlayer() {
        ctx.save();

        if (player.hasShield) {
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#00ff00';
            ctx.shadowBlur = 20;
            ctx.strokeRect(player.x - 5, player.y - 5, player.width + 10, player.height + 10);
        }

        ctx.shadowColor = slowActive ? '#ffff00' : '#00ffff';
        ctx.shadowBlur = 20;
        ctx.fillStyle = slowActive ? '#ffff00' : '#00ffff';
        ctx.fillRect(player.x, player.y, player.width, player.height);

        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(player.x, player.y, player.width, player.height);

        ctx.restore();
    }

    function drawParticles() {
        for (let p of particles) {
            ctx.save();
            ctx.globalAlpha = p.life;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        drawGround();
        drawParticles();
        drawPowerups();
        drawObstacles();
        drawPlayer();
    }

    function gameLoop() {
        if (gameState !== 'playing') return;

        frameCount++;

        updatePlayer();
        
        if (!graceActive) {
            updateObstacles();
        } else if (frameCount > 120) {
            graceActive = false;
        }
        
        updateParticles();
        updateGround();
        draw();

        requestAnimationFrame(gameLoop);
    }

    function startGame() {
        initAudio();
        gameState = 'playing';
        score = 0;
        difficulty = 0;
        gameSpeed = 3;
        frameCount = 0;
        obstacles = [];
        particles = [];
        powerups = [];
        graceActive = true;
        slowActive = false;
        slowTimer = 0;
        player.hasShield = false;
        player.shieldTimer = 0;
        player.jumpsLeft = player.maxJumps;

        player.y = canvas.height - GROUND_HEIGHT - player.height;
        player.velocityY = 0;
        player.isJumping = false;

        scoreDisplay.textContent = '0';
        showScreen(gameScreen);

        gameLoop();
    }

    function gameOver() {
        gameState = 'gameover';
        stopMusic();
        playSound('hit');
        triggerScreenShake();

        spawnParticles(player.x + player.width / 2, player.y + player.height / 2, '#ff00ff', 40);

        draw();

        const isNewBest = score > bestScore;
        if (isNewBest) {
            bestScore = score;
            localStorage.setItem('neonDashBest', bestScore);
            menuBestScore.textContent = bestScore;
        }

        finalScoreDisplay.textContent = score;
        newBestDisplay.style.display = isNewBest ? 'block' : 'none';

        setTimeout(() => {
            showScreen(gameOverScreen);
        }, 300);
    }

    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('restart-btn').addEventListener('click', startGame);

    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault();
            if (gameState === 'menu') {
                startGame();
            } else if (gameState === 'playing') {
                jump();
            } else if (gameState === 'gameover') {
                startGame();
            }
        }
    });

    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (gameState === 'playing') {
            jump();
        }
    });

    canvas.addEventListener('click', () => {
        if (gameState === 'playing') {
            jump();
        }
    });

    let lastTap = 0;
    document.addEventListener('touchend', (e) => {
        const now = Date.now();
        if (now - lastTap < 300) {
            e.preventDefault();
        }
        lastTap = now;
    });

    soundOn.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        soundOn.style.display = soundEnabled ? 'block' : 'none';
        soundOff.style.display = soundEnabled ? 'none' : 'block';
    });

    soundOff.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        soundOn.style.display = soundEnabled ? 'block' : 'none';
        soundOff.style.display = soundEnabled ? 'none' : 'block';
    });
    
    musicOn.addEventListener('click', () => {
        musicEnabled = !musicEnabled;
        musicOn.style.display = musicEnabled ? 'block' : 'none';
        musicOff.style.display = musicEnabled ? 'none' : 'block';
        if (musicEnabled && gameState === 'playing') {
            startMusic();
        } else {
            stopMusic();
        }
    });

    musicOff.addEventListener('click', () => {
        musicEnabled = !musicEnabled;
        musicOn.style.display = musicEnabled ? 'block' : 'none';
        musicOff.style.display = musicEnabled ? 'none' : 'block';
        if (musicEnabled && gameState === 'playing') {
            startMusic();
        } else {
            stopMusic();
        }
    });

    showScreen(startScreen);
})();