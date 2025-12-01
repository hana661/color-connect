// ===== GAME STATE =====
const GameState = {
    currentLevel: 0,
    completedLevels: new Set(),
    musicEnabled: true,
    sfxEnabled: true,
    currentScreen: 'loadingScreen',
    currentMusic: null
};

// ===== AUDIO MANAGER =====
class AudioManager {
    constructor() {
        this.audioContext = null;
        this.musicTracks = {};
        this.currentTrack = null;
        this.musicVolume = 0.3;
        this.sfxVolume = 0.5;
        
        // Initialize Web Audio API
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API not supported');
        }
    }

    // Load music track
    async loadMusic(levelId, url) {
        return new Promise((resolve, reject) => {
            const audio = new Audio(url);
            audio.loop = true;
            audio.volume = this.musicVolume;
            audio.addEventListener('canplaythrough', () => {
                this.musicTracks[levelId] = audio;
                resolve();
            });
            audio.addEventListener('error', () => {
                console.warn(`Could not load music: ${url}`);
                resolve(); // Resolve anyway to not block game
            });
            audio.load();
        });
    }

    // Play music for level
    playMusic(levelId) {
        if (!GameState.musicEnabled) return;
        
        // Stop current track
        if (this.currentTrack) {
            this.currentTrack.pause();
            this.currentTrack.currentTime = 0;
        }

        // Play new track
        const track = this.musicTracks[levelId];
        if (track) {
            track.volume = this.musicVolume;
            track.play().catch(e => console.warn('Music play failed:', e));
            this.currentTrack = track;
        }
    }

    // Stop music
    stopMusic() {
        if (this.currentTrack) {
            this.currentTrack.pause();
            this.currentTrack.currentTime = 0;
        }
    }

    // Toggle music
    toggleMusic(enabled) {
        GameState.musicEnabled = enabled;
        if (enabled && this.currentTrack) {
            this.currentTrack.play().catch(e => console.warn('Music play failed:', e));
        } else if (this.currentTrack) {
            this.currentTrack.pause();
        }
    }

    // Play sound effect
    playSound(type) {
        if (!GameState.sfxEnabled || !this.audioContext) return;
        
        const sounds = {
            connect: { freq: 523.25, duration: 0.15, type: 'sine' },
            complete: { freq: 659.25, duration: 0.4, type: 'sine' },
            click: { freq: 440, duration: 0.08, type: 'sine' },
            error: { freq: 200, duration: 0.2, type: 'square' },
            victory: { freq: 784, duration: 0.5, type: 'sine' }
        };

        const sound = sounds[type];
        if (!sound) return;

        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.value = sound.freq;
            oscillator.type = sound.type;
            
            gainNode.gain.setValueAtTime(this.sfxVolume, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + sound.duration);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + sound.duration);
        } catch (e) {
            console.warn('Sound play failed:', e);
        }
    }
}

// ===== PARTICLE SYSTEM =====
class ParticleSystem {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.particles = [];
    }

    // Create particles at position
    createParticles(x, y, color, count = 20) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                life: 1,
                color,
                size: Math.random() * 4 + 2
            });
        }
    }

    // Update and draw particles
    update() {
        this.particles = this.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.2; // Gravity
            p.life -= 0.02;
            
            if (p.life > 0) {
                this.ctx.globalAlpha = p.life;
                this.ctx.fillStyle = p.color;
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                this.ctx.fill();
                return true;
            }
            return false;
        });
        this.ctx.globalAlpha = 1;
    }
}

// ===== MAIN GAME CLASS =====
class ColorConnectGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.level = null;
        this.cellSize = 0;
        this.padding = 20;
        this.dots = [];
        this.lines = [];
        this.currentLine = null;
        this.isDrawing = false;
        this.grid = [];
        this.backgroundImage = null;
        
        // Game stats
        this.moveCount = 0;
        this.startTime = 0;
        this.elapsedTime = 0;
        this.timerInterval = null;
        this.history = []; // For undo functionality
        
        this.audioManager = new AudioManager();
        this.particleSystem = new ParticleSystem(this.canvas, this.ctx);
        
        this.loadProgress();
        this.setupCanvas();
        this.setupEventListeners();
    }

    // Setup canvas size
    setupCanvas() {
        const maxSize = Math.min(window.innerWidth - 40, window.innerHeight - 250, 600);
        this.canvas.width = maxSize;
        this.canvas.height = maxSize;
    }

    // Load all assets
    async loadAssets() {
        const promises = [];
        
        // Load music for all levels
        LEVELS.forEach(level => {
            promises.push(this.audioManager.loadMusic(level.id, level.music));
        });

        // Load background images
        LEVELS.forEach(level => {
            promises.push(this.loadImage(level.background));
        });

        try {
            await Promise.all(promises);
        } catch (e) {
            console.warn('Some assets failed to load:', e);
        }
    }

    // Load image
    loadImage(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => {
                console.warn(`Could not load image: ${url}`);
                resolve(null);
            };
            img.src = url;
        });
    }

    // Load level
    async loadLevel(levelIndex) {
        this.level = LEVELS[levelIndex];
        GameState.currentLevel = levelIndex;
        
        // Reset stats
        this.moveCount = 0;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.history = [];
        
        // Start timer
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
            this.updateStats();
        }, 1000);
        
        // Update background gradient
        document.body.style.background = this.level.theme.gradient;
        document.getElementById('levelTitle').textContent = this.level.name;
        document.getElementById('levelDescription').textContent = this.level.description;
        
        // Load background image
        if (this.level.background) {
            this.backgroundImage = await this.loadImage(this.level.background);
        }
        
        // Play level music
        this.audioManager.playMusic(this.level.id);
        
        // Calculate cell size
        this.cellSize = (this.canvas.width - this.padding * 2) / this.level.size;
        
        // Initialize grid
        this.grid = Array(this.level.size).fill(null).map(() => 
            Array(this.level.size).fill(null)
        );
        
        // Mark obstacles
        this.level.obstacles.forEach(([row, col]) => {
            this.grid[row][col] = 'obstacle';
        });
        
        // Setup dots
        this.dots = [];
        this.level.dots.forEach((dotPair, index) => {
            dotPair.positions.forEach(([row, col]) => {
                this.dots.push({
                    row, col,
                    color: dotPair.color,
                    pairId: index,
                    x: this.padding + col * this.cellSize + this.cellSize / 2,
                    y: this.padding + row * this.cellSize + this.cellSize / 2
                });
                this.grid[row][col] = 'dot';
            });
        });
        
        this.lines = [];
        this.currentLine = null;
        this.particleSystem.particles = [];
        
        this.updateStats();
        this.startGameLoop();
    }

    // Update stats display
    updateStats() {
        document.getElementById('moveCount').textContent = this.moveCount;
        document.getElementById('connectedCount').textContent = 
            `${this.lines.filter(l => l.completed).length}/${this.level.dots.length}`;
        
        const minutes = Math.floor(this.elapsedTime / 60);
        const seconds = this.elapsedTime % 60;
        document.getElementById('timeCount').textContent = 
            `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    // Game loop for animations
    startGameLoop() {
        const animate = () => {
            this.draw();
            this.particleSystem.update();
            
            if (GameState.currentScreen === 'gameScreen') {
                requestAnimationFrame(animate);
            }
        };
        animate();
    }

    // Main draw function
    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background image if available
        if (this.backgroundImage) {
            this.ctx.globalAlpha = 0.15;
            this.ctx.drawImage(this.backgroundImage, 0, 0, this.canvas.width, this.canvas.height);
            this.ctx.globalAlpha = 1;
        }
        
        // Draw grid
        this.drawGrid();
        
        // Draw obstacles
        this.drawObstacles();
        
        // Draw completed lines with glow
        this.lines.forEach(line => this.drawLine(line));
        
        // Draw current line being drawn
        if (this.currentLine) {
            this.drawLine(this.currentLine, true);
        }
        
        // Draw dots
        this.drawDots();
    }

    // Draw grid
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= this.level.size; i++) {
            // Vertical lines
            const x = this.padding + i * this.cellSize;
            this.ctx.beginPath();
            this.ctx.moveTo(x, this.padding);
            this.ctx.lineTo(x, this.canvas.height - this.padding);
            this.ctx.stroke();
            
            // Horizontal lines
            const y = this.padding + i * this.cellSize;
            this.ctx.beginPath();
            this.ctx.moveTo(this.padding, y);
            this.ctx.lineTo(this.canvas.width - this.padding, y);
            this.ctx.stroke();
        }
    }

    // Draw obstacles
    drawObstacles() {
        this.level.obstacles.forEach(([row, col]) => {
            const x = this.padding + col * this.cellSize;
            const y = this.padding + row * this.cellSize;
            
            // Shadow
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            this.ctx.fillRect(x + 4, y + 4, this.cellSize - 4, this.cellSize - 4);
            
            // Obstacle
            this.ctx.fillStyle = '#555';
            this.ctx.fillRect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 4);
            
            // Highlight
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            this.ctx.fillRect(x + 2, y + 2, this.cellSize - 4, this.cellSize / 3);
        });
    }

    // Draw line with smooth curves
    drawLine(line, isCurrent = false) {
        if (line.path.length < 2) return;
        
        this.ctx.strokeStyle = line.color;
        this.ctx.lineWidth = this.cellSize * 0.3;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        // Add glow effect for completed lines
        if (line.completed && !isCurrent) {
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = line.color;
        }
        
        this.ctx.beginPath();
        this.ctx.moveTo(line.path[0].x, line.path[0].y);
        
        // Draw smooth curved path using quadratic curves
        if (line.path.length === 2) {
            this.ctx.lineTo(line.path[1].x, line.path[1].y);
        } else {
            for (let i = 1; i < line.path.length - 1; i++) {
                const xc = (line.path[i].x + line.path[i + 1].x) / 2;
                const yc = (line.path[i].y + line.path[i + 1].y) / 2;
                this.ctx.quadraticCurveTo(line.path[i].x, line.path[i].y, xc, yc);
            }
            // Draw last segment
            const lastPoint = line.path[line.path.length - 1];
            const secondLast = line.path[line.path.length - 2];
            this.ctx.quadraticCurveTo(secondLast.x, secondLast.y, lastPoint.x, lastPoint.y);
        }
        
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
        
        // Draw semi-transparent overlay for current line
        if (isCurrent) {
            this.ctx.globalAlpha = 0.5;
            this.ctx.lineWidth = this.cellSize * 0.4;
            this.ctx.beginPath();
            this.ctx.moveTo(line.path[0].x, line.path[0].y);
            
            if (line.path.length === 2) {
                this.ctx.lineTo(line.path[1].x, line.path[1].y);
            } else {
                for (let i = 1; i < line.path.length - 1; i++) {
                    const xc = (line.path[i].x + line.path[i + 1].x) / 2;
                    const yc = (line.path[i].y + line.path[i + 1].y) / 2;
                    this.ctx.quadraticCurveTo(line.path[i].x, line.path[i].y, xc, yc);
                }
                const lastPoint = line.path[line.path.length - 1];
                const secondLast = line.path[line.path.length - 2];
                this.ctx.quadraticCurveTo(secondLast.x, secondLast.y, lastPoint.x, lastPoint.y);
            }
            
            this.ctx.stroke();
            this.ctx.globalAlpha = 1;
        }
    }

    // Draw dots with pulsing animation
    drawDots() {
        const time = Date.now() / 1000;
        
        this.dots.forEach(dot => {
            const pulse = Math.sin(time * 2 + dot.pairId) * 0.1 + 1;
            const radius = this.cellSize * 0.25 * pulse;
            
            // Outer glow
            const gradient = this.ctx.createRadialGradient(
                dot.x, dot.y, 0,
                dot.x, dot.y, radius * 1.5
            );
            gradient.addColorStop(0, dot.color);
            gradient.addColorStop(0.5, dot.color + '80');
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(dot.x, dot.y, radius * 1.5, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Main dot
            this.ctx.fillStyle = dot.color;
            this.ctx.beginPath();
            this.ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Inner highlight
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            this.ctx.beginPath();
            this.ctx.arc(dot.x - radius * 0.3, dot.y - radius * 0.3, radius * 0.4, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    // Get cell from coordinates
    getCellFromCoords(x, y) {
        const rect = this.canvas.getBoundingClientRect();
        const canvasX = x - rect.left;
        const canvasY = y - rect.top;
        
        const col = Math.floor((canvasX - this.padding) / this.cellSize);
        const row = Math.floor((canvasY - this.padding) / this.cellSize);
        
        if (row >= 0 && row < this.level.size && col >= 0 && col < this.level.size) {
            return { row, col, x: canvasX, y: canvasY };
        }
        return null;
    }

    // Get dot at position
    getDotAt(row, col) {
        return this.dots.find(dot => dot.row === row && dot.col === col);
    }

    // Check if cell is occupied
    isCellOccupied(row, col, excludeLine = null) {
        if (this.grid[row][col] === 'obstacle') return true;
        
        // Check if there's a dot at this position (that's not part of current line's pair)
        const dotAtCell = this.getDotAt(row, col);
        if (dotAtCell && (!excludeLine || dotAtCell.pairId !== excludeLine.pairId)) {
            return true;
        }
        
        // Check if any other line passes through this cell
        for (const line of this.lines) {
            if (line === excludeLine) continue;
            
            for (let i = 0; i < line.path.length; i++) {
                const cell = line.path[i];
                if (cell.row === row && cell.col === col) {
                    return true;
                }
            }
        }
        
        return false;
    }

    // Start drawing
    startDrawing(x, y) {
        const cell = this.getCellFromCoords(x, y);
        if (!cell) return;
        
        const dot = this.getDotAt(cell.row, cell.col);
        if (!dot) return;
        
        // Save state for undo
        this.history.push(JSON.parse(JSON.stringify(this.lines)));
        
        // Remove existing line for this pair
        const removedLine = this.lines.find(line => line.pairId === dot.pairId);
        this.lines = this.lines.filter(line => line.pairId !== dot.pairId);
        
        // Increment move count only if starting a new line (not redrawing)
        if (!removedLine) {
            this.moveCount++;
            this.updateStats();
        }
        
        this.isDrawing = true;
        this.currentLine = {
            color: dot.color,
            pairId: dot.pairId,
            path: [{ row: dot.row, col: dot.col, x: dot.x, y: dot.y }],
            completed: false
        };
        
        this.audioManager.playSound('click');
    }

    // Continue drawing
    continueDrawing(x, y) {
        if (!this.isDrawing || !this.currentLine) return;
        
        const cell = this.getCellFromCoords(x, y);
        if (!cell) return;
        
        const lastCell = this.currentLine.path[this.currentLine.path.length - 1];
        
        // Allow movement to same cell (for smooth drawing)
        if (cell.row === lastCell.row && cell.col === lastCell.col) return;
        
        // Check if moved to adjacent cell (including diagonals for smoother paths)
        const rowDiff = Math.abs(cell.row - lastCell.row);
        const colDiff = Math.abs(cell.col - lastCell.col);
        
        if (rowDiff <= 1 && colDiff <= 1) {
            // Check if backtracking
            const existingIndex = this.currentLine.path.findIndex(
                p => p.row === cell.row && p.col === cell.col
            );
            
            if (existingIndex !== -1 && existingIndex < this.currentLine.path.length - 1) {
                // Backtrack
                this.currentLine.path = this.currentLine.path.slice(0, existingIndex + 1);
                this.audioManager.playSound('click');
            } else if (existingIndex === -1) {
                // Check if target dot
                const targetDot = this.getDotAt(cell.row, cell.col);
                if (targetDot && targetDot.pairId === this.currentLine.pairId) {
                    // Complete the line
                    this.currentLine.path.push({
                        row: cell.row, col: cell.col,
                        x: targetDot.x, y: targetDot.y
                    });
                    this.currentLine.completed = true;
                    this.lines.push(this.currentLine);
                    
                    // Create particles
                    this.particleSystem.createParticles(targetDot.x, targetDot.y, targetDot.color, 30);
                    
                    this.currentLine = null;
                    this.isDrawing = false;
                    
                    this.audioManager.playSound('connect');
                    this.updateStats();
                    this.checkLevelComplete();
                    return;
                }
                
                // Check if cell is occupied
                if (this.isCellOccupied(cell.row, cell.col, this.currentLine)) {
                    this.audioManager.playSound('error');
                    return;
                }
                
                // Add to path with actual mouse position for smooth curves
                const centerX = this.padding + cell.col * this.cellSize + this.cellSize / 2;
                const centerY = this.padding + cell.row * this.cellSize + this.cellSize / 2;
                this.currentLine.path.push({
                    row: cell.row, col: cell.col,
                    x: centerX, y: centerY
                });
            }
        }
    }

    // Stop drawing
    stopDrawing() {
        if (this.currentLine && !this.currentLine.completed) {
            this.currentLine = null;
        }
        this.isDrawing = false;
    }

    // Check if level complete
    checkLevelComplete() {
        const totalPairs = this.level.dots.length;
        const completedPairs = this.lines.filter(line => line.completed).length;
        
        if (completedPairs === totalPairs) {
            setTimeout(() => {
                this.levelComplete();
            }, 800);
        }
    }

    // Level complete
    levelComplete() {
        // Stop timer
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        this.audioManager.playSound('victory');
        GameState.completedLevels.add(GameState.currentLevel);
        
        // Save best score
        const levelKey = `level_${GameState.currentLevel}`;
        const savedData = JSON.parse(localStorage.getItem('colorConnectProgress') || '{}');
        const bestMoves = savedData[levelKey]?.moves || Infinity;
        const bestTime = savedData[levelKey]?.time || Infinity;
        
        if (this.moveCount < bestMoves || this.elapsedTime < bestTime) {
            savedData[levelKey] = {
                moves: Math.min(this.moveCount, bestMoves),
                time: Math.min(this.elapsedTime, bestTime)
            };
        }
        
        savedData.completedLevels = Array.from(GameState.completedLevels);
        savedData.musicEnabled = GameState.musicEnabled;
        savedData.sfxEnabled = GameState.sfxEnabled;
        localStorage.setItem('colorConnectProgress', JSON.stringify(savedData));
        
        // Calculate rating (3 stars system)
        const optimalMoves = this.level.dots.length * 8; // Rough estimate
        let stars = 3;
        if (this.moveCount > optimalMoves * 1.5) stars = 2;
        if (this.moveCount > optimalMoves * 2) stars = 1;
        
        // Create celebration particles
        for (let i = 0; i < 100; i++) {
            setTimeout(() => {
                const x = Math.random() * this.canvas.width;
                const y = Math.random() * this.canvas.height;
                const colors = ['#ff6b6b', '#4ecdc4', '#ffe66d', '#95e1d3', '#f38181'];
                const color = colors[Math.floor(Math.random() * colors.length)];
                this.particleSystem.createParticles(x, y, color, 5);
            }, i * 20);
        }
        
        setTimeout(() => {
            showScreen('victoryScreen');
            
            // Update victory stats
            document.getElementById('victoryMoves').textContent = this.moveCount;
            const minutes = Math.floor(this.elapsedTime / 60);
            const seconds = this.elapsedTime % 60;
            document.getElementById('victoryTime').textContent = 
                `${minutes}:${seconds.toString().padStart(2, '0')}`;
            document.getElementById('victoryRating').textContent = '⭐'.repeat(stars);
            
            if (GameState.currentLevel === LEVELS.length - 1) {
                document.getElementById('victoryTitle').textContent = '🎉 All Levels Complete! 🎉';
                document.getElementById('nextLevelBtn').style.display = 'none';
            } else {
                document.getElementById('victoryTitle').textContent = `🎉 ${this.level.name} Complete! 🎉`;
                document.getElementById('nextLevelBtn').style.display = 'block';
            }
        }, 2000);
    }

    // Undo last move
    undo() {
        if (this.history.length > 0) {
            this.lines = this.history.pop();
            this.updateStats();
            this.audioManager.playSound('click');
        }
    }

    // Reset level
    reset() {
        this.lines = [];
        this.currentLine = null;
        this.isDrawing = false;
        this.history = [];
        this.moveCount = 0;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.updateStats();
        this.audioManager.playSound('click');
    }
    
    // Show hint
    showHint() {
        // Find first incomplete pair
        const incompletePair = this.level.dots.find((pair, index) => {
            return !this.lines.some(line => line.pairId === index && line.completed);
        });
        
        if (incompletePair) {
            // Flash the dots
            const pairDots = this.dots.filter(d => d.pairId === this.level.dots.indexOf(incompletePair));
            let flashCount = 0;
            const flashInterval = setInterval(() => {
                pairDots.forEach(dot => {
                    this.particleSystem.createParticles(dot.x, dot.y, dot.color, 3);
                });
                flashCount++;
                if (flashCount >= 3) clearInterval(flashInterval);
            }, 300);
            
            this.audioManager.playSound('click');
        }
    }

    // Save progress
    saveProgress() {
        localStorage.setItem('colorConnectProgress', JSON.stringify({
            completedLevels: Array.from(GameState.completedLevels),
            musicEnabled: GameState.musicEnabled,
            sfxEnabled: GameState.sfxEnabled
        }));
    }

    // Load progress
    loadProgress() {
        const saved = localStorage.getItem('colorConnectProgress');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                GameState.completedLevels = new Set(data.completedLevels || []);
                GameState.musicEnabled = data.musicEnabled !== false;
                GameState.sfxEnabled = data.sfxEnabled !== false;
            } catch (e) {
                console.warn('Failed to load progress:', e);
            }
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', (e) => {
            this.startDrawing(e.clientX, e.clientY);
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            this.continueDrawing(e.clientX, e.clientY);
        });
        
        this.canvas.addEventListener('mouseup', () => {
            this.stopDrawing();
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            this.stopDrawing();
        });
        
        // Touch events
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.startDrawing(touch.clientX, touch.clientY);
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.continueDrawing(touch.clientX, touch.clientY);
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.stopDrawing();
        });
    }
}

// ===== UI MANAGEMENT =====
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
    GameState.currentScreen = screenId;
}

function initLevelSelect() {
    const grid = document.getElementById('levelsGrid');
    grid.innerHTML = '';
    
    LEVELS.forEach((level, index) => {
        const card = document.createElement('div');
        card.className = 'level-card';
        
        const isLocked = index > 0 && !GameState.completedLevels.has(index - 1);
        const isCompleted = GameState.completedLevels.has(index);
        
        if (isLocked) {
            card.classList.add('locked');
        }
        if (isCompleted) {
            card.classList.add('completed');
        }
        
        card.style.background = level.theme.gradient;
        
        card.innerHTML = `
            <div class="level-number">Level ${index + 1}</div>
            <div class="level-name">${level.name}</div>
            <div class="level-difficulty">${level.difficulty}</div>
        `;
        
        if (!isLocked) {
            card.addEventListener('click', () => {
                game.loadLevel(index);
                showScreen('gameScreen');
            });
        }
        
        grid.appendChild(card);
    });
}

function updateSettingsUI() {
    const musicBtn = document.getElementById('musicToggle');
    const sfxBtn = document.getElementById('sfxToggle');
    
    musicBtn.textContent = GameState.musicEnabled ? 'ON' : 'OFF';
    musicBtn.classList.toggle('off', !GameState.musicEnabled);
    
    sfxBtn.textContent = GameState.sfxEnabled ? 'ON' : 'OFF';
    sfxBtn.classList.toggle('off', !GameState.sfxEnabled);
}

// ===== INITIALIZATION =====
let game;

window.addEventListener('load', async () => {
    // Show loading screen
    showScreen('loadingScreen');
    
    // Initialize game
    game = new ColorConnectGame();
    
    // Load all assets
    await game.loadAssets();
    
    // Hide loading screen
    setTimeout(() => {
        showScreen('mainMenu');
    }, 1500);
    
    // Main menu buttons
    document.getElementById('startBtn').addEventListener('click', () => {
        game.loadLevel(0);
        showScreen('gameScreen');
    });
    
    document.getElementById('levelSelectBtn').addEventListener('click', () => {
        initLevelSelect();
        showScreen('levelSelect');
    });
    
    document.getElementById('settingsBtn').addEventListener('click', () => {
        showScreen('settings');
        updateSettingsUI();
    });
    
    // Level select
    document.getElementById('backToMenuBtn').addEventListener('click', () => {
        showScreen('mainMenu');
    });
    
    // Settings
    document.getElementById('musicToggle').addEventListener('click', function() {
        GameState.musicEnabled = !GameState.musicEnabled;
        game.audioManager.toggleMusic(GameState.musicEnabled);
        updateSettingsUI();
        game.saveProgress();
    });
    
    document.getElementById('sfxToggle').addEventListener('click', function() {
        GameState.sfxEnabled = !GameState.sfxEnabled;
        updateSettingsUI();
        game.saveProgress();
    });
    
    document.getElementById('backFromSettingsBtn').addEventListener('click', () => {
        showScreen('mainMenu');
    });
    
    // Game controls
    document.getElementById('undoBtn').addEventListener('click', () => {
        game.undo();
    });
    
    document.getElementById('resetBtn').addEventListener('click', () => {
        game.reset();
    });
    
    document.getElementById('hintBtn').addEventListener('click', () => {
        game.showHint();
    });
    
    document.getElementById('menuBtn').addEventListener('click', () => {
        game.audioManager.stopMusic();
        showScreen('mainMenu');
    });
    
    // Victory screen
    document.getElementById('nextLevelBtn').addEventListener('click', () => {
        const nextLevel = GameState.currentLevel + 1;
        if (nextLevel < LEVELS.length) {
            game.loadLevel(nextLevel);
            showScreen('gameScreen');
        } else {
            showScreen('mainMenu');
        }
    });
    
    document.getElementById('backToLevelsBtn').addEventListener('click', () => {
        initLevelSelect();
        showScreen('levelSelect');
    });
    
    // Window resize
    window.addEventListener('resize', () => {
        game.setupCanvas();
        if (game.level) {
            game.loadLevel(GameState.currentLevel);
        }
    });
});
