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
        return new Promise((resolve) => {
            const audio = new Audio(url);
            audio.loop = true;
            audio.volume = this.musicVolume;
            
            const timeout = setTimeout(() => {
                console.warn(`Music loading timeout: ${url}`);
                resolve();
            }, 3000); // 3 second timeout
            
            audio.addEventListener('canplaythrough', () => {
                clearTimeout(timeout);
                this.musicTracks[levelId] = audio;
                resolve();
            });
            audio.addEventListener('error', () => {
                clearTimeout(timeout);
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
        this.padding = 80;
        this.dots = [];
        this.lines = [];
        this.currentLine = null;
        this.isDrawing = false;
        this.grid = [];
        this.backgroundImage = null;
        
        // Environment caching
        this.environmentCanvas = null;
        this.environmentCtx = null;
        this.lastWorldSaturation = -1;
        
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
        const maxSize = Math.min(window.innerWidth - 40, window.innerHeight - 200, 700);
        this.canvas.width = maxSize;
        this.canvas.height = maxSize;
        this.canvas.height = maxSize;
        
        // Create environment canvas for caching
        if (this.environmentCanvas) {
            this.environmentCanvas.width = maxSize;
            this.environmentCanvas.height = maxSize;
        } else {
            this.environmentCanvas = document.createElement('canvas');
            this.environmentCanvas.width = maxSize;
            this.environmentCanvas.height = maxSize;
            this.environmentCtx = this.environmentCanvas.getContext('2d');
        }
        
        // Reset cache when canvas size changes
        this.lastWorldSaturation = -1;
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
            
            const timeout = setTimeout(() => {
                console.warn(`Image loading timeout: ${url}`);
                resolve(null);
            }, 3000); // 3 second timeout
            
            img.onload = () => {
                clearTimeout(timeout);
                resolve(img);
            };
            img.onerror = () => {
                clearTimeout(timeout);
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
        
        // Start with dull, colorless background
        this.updateWorldColor(0);
        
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
        
        // Reset environment cache to force redraw with new level
        this.lastWorldSaturation = -1;
        if (this.environmentCtx) {
            this.environmentCtx.clearRect(0, 0, this.environmentCanvas.width, this.environmentCanvas.height);
        }
        
        // Force initial environment draw
        this.drawEnvironmentToCache(0);
        
        this.updateStats();
        this.startGameLoop();
    }

    // Update world color based on progress (affects page background landscape)
    updateWorldColor(progress) {
        const totalPairs = this.level.dots.length;
        const colorProgress = Math.min(progress / totalPairs, 1);
        
        // Get level-specific landscape colors
        const landscapes = {
            0: { // Crimson Garden
                sky: '#87CEEB',
                hills: '#9ACD32', 
                ground: '#90EE90',
                base: '#228B22',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347']
            },
            1: { // Azure Peaks  
                sky: '#87CEEB',
                hills: '#7CFC00',
                ground: '#90EE90', 
                base: '#228B22',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347']
            },
            2: { // Verdant Forest
                sky: '#98FB98',
                hills: '#9ACD32',
                ground: '#228B22',
                base: '#006400',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347']
            },
            3: { // Golden Plains
                sky: '#FFD700',
                hills: '#F0E68C',
                ground: '#DAA520',
                base: '#B8860B',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347']
            },
            4: { // Twilight Maze
                sky: '#4B0082',
                hills: '#8A2BE2',
                ground: '#9370DB',
                base: '#663399',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347']
            },
            5: { // Crystal Cavern
                sky: '#2F4F4F',
                hills: '#708090',
                ground: '#696969',
                base: '#2F4F4F',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347']
            },
            6: { // Prism Valley
                sky: '#FF69B4',
                hills: '#DDA0DD',
                ground: '#DA70D6',
                base: '#BA55D3',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347']
            }
        };
        
        const landscape = landscapes[this.level.id] || landscapes[0];
        
        // Mix colors from dull to vibrant
        const mixColor = (dull, vibrant, progress) => {
            const r1 = parseInt(dull.slice(1, 3), 16);
            const g1 = parseInt(dull.slice(3, 5), 16);
            const b1 = parseInt(dull.slice(5, 7), 16);
            
            const r2 = parseInt(vibrant.slice(1, 3), 16);
            const g2 = parseInt(vibrant.slice(3, 5), 16);
            const b2 = parseInt(vibrant.slice(5, 7), 16);
            
            const r = Math.round(r1 + (r2 - r1) * progress);
            const g = Math.round(g1 + (g2 - g1) * progress);
            const b = Math.round(b1 + (b2 - b1) * progress);
            
            return `%23${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
        };
        
        // Create dynamic landscape background with color progression
        if (colorProgress === 0) {
            // Completely dull world - all gray
            document.body.style.background = 'linear-gradient(to bottom, #E0E0E0 0%, #D3D3D3 40%, #C0C0C0 60%, #A9A9A9 100%)';
            this.updateLandscapeColors('#A9A9A9', '#808080', '#696969', '#A9A9A9', ['#808080', '#808080', '#808080']);
        } else {
            // Gradually restore color
            const sky = mixColor('#E0E0E0', landscape.sky, colorProgress);
            const hills = mixColor('#D3D3D3', landscape.hills, colorProgress);
            const ground = mixColor('#C0C0C0', landscape.ground, colorProgress);
            const base = mixColor('#A9A9A9', landscape.base, colorProgress);
            
            // Update page background
            document.body.style.background = `linear-gradient(to bottom, ${sky.replace('%23', '#')} 0%, ${hills.replace('%23', '#')} 40%, ${ground.replace('%23', '#')} 60%, ${base.replace('%23', '#')} 100%)`;
            
            // Update landscape elements
            const treeColor = mixColor('#808080', landscape.trees, colorProgress);
            const flowerColors = landscape.flowers.map(color => mixColor('#808080', color, colorProgress));
            
            this.updateLandscapeColors(hills, treeColor, ground, base, flowerColors);
        }
    }

    // Update the landscape colors dynamically using CSS custom properties
    updateLandscapeColors(hillColor, treeColor, groundColor, baseColor, flowerColors) {
        // Update CSS custom properties for dynamic colors
        document.documentElement.style.setProperty('--hill-color', hillColor.replace('%23', '#'));
        document.documentElement.style.setProperty('--tree-color', treeColor.replace('%23', '#'));
        document.documentElement.style.setProperty('--flower-color-1', flowerColors[0].replace('%23', '#'));
        document.documentElement.style.setProperty('--flower-color-2', flowerColors[1].replace('%23', '#'));
        document.documentElement.style.setProperty('--flower-color-3', flowerColors[2].replace('%23', '#'));
    }

    // Mix two colors based on progress (0 = color1, 1 = color2)
    mixColors(color1, color2, progress) {
        const r1 = parseInt(color1.slice(1, 3), 16);
        const g1 = parseInt(color1.slice(3, 5), 16);
        const b1 = parseInt(color1.slice(5, 7), 16);
        
        const r2 = parseInt(color2.slice(1, 3), 16);
        const g2 = parseInt(color2.slice(3, 5), 16);
        const b2 = parseInt(color2.slice(5, 7), 16);
        
        const r = Math.round(r1 + (r2 - r1) * progress);
        const g = Math.round(g1 + (g2 - g1) * progress);
        const b = Math.round(b1 + (b2 - b1) * progress);
        
        return `rgb(${r}, ${g}, ${b})`;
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
        
        // Calculate world saturation based on completed connections
        const completedPairs = this.lines.filter(line => line.completed).length;
        const totalPairs = this.level.dots.length;
        const worldSaturation = completedPairs / totalPairs;
        
        // Only redraw environment if saturation changed (prevents shaking)
        if (Math.abs(worldSaturation - this.lastWorldSaturation) > 0.001 || this.lastWorldSaturation === -1) {
            this.drawEnvironmentToCache(worldSaturation);
            this.lastWorldSaturation = worldSaturation;
        }
        
        // Draw cached environment as background (visible around the grid)
        if (this.environmentCanvas) {
            this.ctx.drawImage(this.environmentCanvas, 0, 0);
        }
        
        // Draw game area background (semi-transparent overlay over the landscape)
        this.drawGameAreaBackground();
        
        // Draw grid (always subtle and visible)
        this.drawGrid();
        
        // Draw obstacles
        this.drawObstacles();
        
        // Draw completed lines with glow
        this.lines.forEach(line => this.drawLine(line));
        
        // Draw current line being drawn
        if (this.currentLine) {
            this.drawLine(this.currentLine, true);
        }
        
        // Draw dots (always colorful so players can see what to connect!)
        this.drawDots();
    }

    // Draw semi-transparent background for the game area
    drawGameAreaBackground() {
        const gameAreaX = this.padding;
        const gameAreaY = this.padding;
        const gameAreaWidth = this.canvas.width - this.padding * 2;
        const gameAreaHeight = this.canvas.height - this.padding * 2;
        
        // Draw more transparent background so landscape shows through
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        this.ctx.fillRect(gameAreaX, gameAreaY, gameAreaWidth, gameAreaHeight);
        
        // Add subtle rounded border around the game area
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(gameAreaX, gameAreaY, gameAreaWidth, gameAreaHeight);
        
        // Add inner highlight for depth
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(gameAreaX + 1, gameAreaY + 1, gameAreaWidth - 2, gameAreaHeight - 2);
    }

    // Draw environment to cache canvas (only when saturation changes)
    drawEnvironmentToCache(worldSaturation) {
        if (!this.environmentCtx) return;
        
        // Clear cache canvas
        this.environmentCtx.clearRect(0, 0, this.environmentCanvas.width, this.environmentCanvas.height);
        
        // Draw environment on cache canvas
        this.drawEnvironment(this.environmentCtx, this.environmentCanvas.width, this.environmentCanvas.height, worldSaturation);
    }

    // Draw grid (subtle and doesn't interfere with gameplay)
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

    // Draw dots with pulsing animation - dots are always colorful!
    drawDots() {
        const time = Date.now() / 1000;
        
        this.dots.forEach(dot => {
            const pulse = Math.sin(time * 2 + dot.pairId) * 0.1 + 1;
            const radius = this.cellSize * 0.25 * pulse;
            
            // Check if this dot's pair is completed
            const isCompleted = this.lines.some(line => 
                line.pairId === dot.pairId && line.completed
            );
            
            // Dots are ALWAYS colorful - only glow intensity changes
            const glowIntensity = isCompleted ? 1.2 : 0.8;
            
            // Outer glow (stronger when completed)
            const gradient = this.ctx.createRadialGradient(
                dot.x, dot.y, 0,
                dot.x, dot.y, radius * (1.5 + (isCompleted ? 0.3 : 0))
            );
            
            gradient.addColorStop(0, dot.color);
            gradient.addColorStop(0.5, dot.color + Math.floor(128 * glowIntensity).toString(16).padStart(2, '0'));
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(dot.x, dot.y, radius * (1.5 + (isCompleted ? 0.3 : 0)), 0, Math.PI * 2);
            this.ctx.fill();
            
            // Main dot - always full color
            this.ctx.fillStyle = dot.color;
            this.ctx.beginPath();
            this.ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Inner highlight (brighter when completed)
            const highlightAlpha = isCompleted ? 0.9 : 0.6;
            this.ctx.fillStyle = `rgba(255, 255, 255, ${highlightAlpha})`;
            this.ctx.beginPath();
            this.ctx.arc(dot.x - radius * 0.3, dot.y - radius * 0.3, radius * 0.4, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    // Draw background environment based on level theme
    drawEnvironment(ctx, width, height, worldSaturation) {
        // Save context
        ctx.save();
        
        // Apply grayscale filter that gradually reduces as colors are connected
        const grayAmount = 1 - worldSaturation;
        if (grayAmount > 0.01) {
            const grayscalePercent = Math.round(grayAmount * 100);
            const brightnessPercent = Math.round(70 + worldSaturation * 30);
            ctx.filter = `grayscale(${grayscalePercent}%) brightness(${brightnessPercent}%)`;
        } else {
            ctx.filter = 'none';
        }
        
        // Draw landscape behind the grid that restores color progressively
        this.drawLandscapeBehindGrid(ctx, width, height, worldSaturation);
        
        // Update full screen background
        this.updateFullScreenBackground(worldSaturation);
        
        ctx.restore();
    }

    // Draw beautiful landscape behind the grid
    drawLandscapeBehindGrid(ctx, width, height, worldSaturation) {
        const levelThemes = {
            0: { // Crimson Garden
                sky: '#87CEEB',
                hills: '#32CD32',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347', '#9370DB', '#00CED1']
            },
            1: { // Azure Peaks
                sky: '#87CEEB',
                hills: '#4169E1',
                trees: '#228B22',
                flowers: ['#FF69B4', '#FFD700', '#FF6347', '#9370DB', '#00CED1']
            },
            2: { // Verdant Forest
                sky: '#98FB98',
                hills: '#228B22',
                trees: '#006400',
                flowers: ['#FF69B4', '#FFD700', '#FF6347', '#9370DB', '#00CED1']
            },
            3: { // Golden Plains
                sky: '#FFD700',
                hills: '#DAA520',
                trees: '#228B22',
                flowers: ['#FF8C00', '#FFD700', '#FF6347', '#9370DB', '#00CED1']
            },
            4: { // Twilight Maze
                sky: '#4B0082',
                hills: '#8B008B',
                trees: '#2F4F4F',
                flowers: ['#FF69B4', '#9370DB', '#00CED1', '#FFD700', '#FF6347']
            },
            5: { // Crystal Cavern
                sky: '#00CED1',
                hills: '#20B2AA',
                trees: '#008B8B',
                flowers: ['#00FFFF', '#FF69B4', '#9370DB', '#FFD700', '#FF6347']
            },
            6: { // Prism Valley
                sky: '#FF69B4',
                hills: '#DA70D6',
                trees: '#228B22',
                flowers: ['#FF1493', '#FFD700', '#00CED1', '#9370DB', '#32CD32']
            }
        };

        const theme = levelThemes[this.level.id] || levelThemes[0];
        
        // Sky gradient
        const skyGradient = ctx.createLinearGradient(0, 0, 0, height * 0.6);
        skyGradient.addColorStop(0, theme.sky);
        skyGradient.addColorStop(1, this.lightenColor(theme.hills, 0.3));
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, width, height);
        
        // Fluffy clouds
        ctx.fillStyle = '#FFFFFF';
        this.drawCloud(ctx, width * 0.15, height * 0.1, 20);
        this.drawCloud(ctx, width * 0.7, height * 0.15, 25);
        this.drawCloud(ctx, width * 0.9, height * 0.08, 18);
        
        // Rolling hills in background
        ctx.fillStyle = theme.hills;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.6);
        ctx.quadraticCurveTo(width * 0.25, height * 0.5, width * 0.5, height * 0.55);
        ctx.quadraticCurveTo(width * 0.75, height * 0.6, width, height * 0.5);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();
        
        // Closer hills
        ctx.fillStyle = this.darkenColor(theme.hills, 0.1);
        ctx.beginPath();
        ctx.moveTo(0, height * 0.75);
        ctx.quadraticCurveTo(width * 0.3, height * 0.65, width * 0.6, height * 0.7);
        ctx.quadraticCurveTo(width * 0.8, height * 0.75, width, height * 0.65);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();
        
        // Trees scattered around (avoiding the grid area)
        const gridLeft = this.padding;
        const gridRight = width - this.padding;
        const gridTop = this.padding;
        const gridBottom = height - this.padding;
        
        // Left side trees
        this.drawTree(ctx, width * 0.08, height * 0.7, 20, theme.trees);
        this.drawTree(ctx, width * 0.15, height * 0.65, 25, theme.trees);
        this.drawTree(ctx, width * 0.22, height * 0.72, 18, theme.trees);
        
        // Right side trees
        this.drawTree(ctx, width * 0.78, height * 0.68, 22, theme.trees);
        this.drawTree(ctx, width * 0.85, height * 0.63, 28, theme.trees);
        this.drawTree(ctx, width * 0.92, height * 0.75, 16, theme.trees);
        
        // Top area trees (above grid)
        if (gridTop > 50) {
            this.drawTree(ctx, width * 0.4, height * 0.15, 15, theme.trees);
            this.drawTree(ctx, width * 0.6, height * 0.12, 18, theme.trees);
        }
        
        // Bottom area trees (below grid)
        if (gridBottom < height - 50) {
            this.drawTree(ctx, width * 0.35, height * 0.88, 20, theme.trees);
            this.drawTree(ctx, width * 0.65, height * 0.85, 24, theme.trees);
        }
        
        // Colorful flowers scattered around (avoiding grid area)
        const flowerPositions = [
            { x: width * 0.05, y: height * 0.85, color: theme.flowers[0] },
            { x: width * 0.12, y: height * 0.9, color: theme.flowers[1] },
            { x: width * 0.18, y: height * 0.82, color: theme.flowers[2] },
            { x: width * 0.82, y: height * 0.87, color: theme.flowers[3] },
            { x: width * 0.88, y: height * 0.92, color: theme.flowers[4] },
            { x: width * 0.95, y: height * 0.8, color: theme.flowers[0] },
            // Top flowers (if space available)
            { x: width * 0.25, y: height * 0.25, color: theme.flowers[1] },
            { x: width * 0.75, y: height * 0.2, color: theme.flowers[2] },
            // Bottom flowers (if space available)
            { x: width * 0.3, y: height * 0.95, color: theme.flowers[3] },
            { x: width * 0.7, y: height * 0.93, color: theme.flowers[4] }
        ];
        
        flowerPositions.forEach(flower => {
            // Only draw flowers that don't overlap with grid area
            if ((flower.x < gridLeft - 20 || flower.x > gridRight + 20) ||
                (flower.y < gridTop - 20 || flower.y > gridBottom + 20)) {
                this.drawFlower(ctx, flower.x, flower.y, flower.color, 6);
            }
        });
    }

    // Helper method to draw a cloud
    drawCloud(ctx, x, y, size) {
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.arc(x + size * 0.6, y, size * 0.8, 0, Math.PI * 2);
        ctx.arc(x - size * 0.6, y, size * 0.8, 0, Math.PI * 2);
        ctx.arc(x + size * 0.3, y - size * 0.5, size * 0.6, 0, Math.PI * 2);
        ctx.arc(x - size * 0.3, y - size * 0.5, size * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    // Helper method to draw a tree
    drawTree(ctx, x, y, size, treeColor) {
        // Tree trunk
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x - size * 0.1, y, size * 0.2, size * 0.6);
        
        // Tree foliage
        ctx.fillStyle = treeColor;
        ctx.beginPath();
        ctx.arc(x, y - size * 0.2, size * 0.8, 0, Math.PI * 2);
        ctx.fill();
        
        // Lighter highlights
        ctx.fillStyle = this.lightenColor(treeColor, 0.2);
        ctx.beginPath();
        ctx.arc(x - size * 0.3, y - size * 0.1, size * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }

    // Helper method to draw a flower
    drawFlower(ctx, x, y, color, size) {
        // Flower petals
        ctx.fillStyle = color;
        for (let i = 0; i < 5; i++) {
            const angle = (i * Math.PI * 2) / 5;
            const petalX = x + Math.cos(angle) * size * 0.6;
            const petalY = y + Math.sin(angle) * size * 0.6;
            ctx.beginPath();
            ctx.arc(petalX, petalY, size * 0.4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Flower center
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(x, y, size * 0.3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Helper method to lighten a color
    lightenColor(color, amount) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * amount * 100);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    // Helper method to darken a color
    darkenColor(color, amount) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * amount * 100);
        const R = (num >> 16) - amt;
        const G = (num >> 8 & 0x00FF) - amt;
        const B = (num & 0x0000FF) - amt;
        return "#" + (0x1000000 + (R > 255 ? 255 : R < 0 ? 0 : R) * 0x10000 +
            (G > 255 ? 255 : G < 0 ? 0 : G) * 0x100 +
            (B > 255 ? 255 : B < 0 ? 0 : B)).toString(16).slice(1);
    }

    // Update the full screen background based on level and progress
    updateFullScreenBackground(worldSaturation) {
        const levelBackgrounds = {
            0: { // Crimson Garden
                sky: '#87CEEB',
                hills: '#32CD32',
                ground: '#228B22'
            },
            1: { // Azure Peaks
                sky: '#87CEEB',
                hills: '#4169E1',
                ground: '#32CD32'
            },
            2: { // Verdant Forest
                sky: '#98FB98',
                hills: '#228B22',
                ground: '#006400'
            },
            3: { // Golden Plains
                sky: '#FFD700',
                hills: '#DAA520',
                ground: '#9ACD32'
            },
            4: { // Twilight Maze
                sky: '#4B0082',
                hills: '#8B008B',
                ground: '#2F4F4F'
            },
            5: { // Crystal Cavern
                sky: '#00CED1',
                hills: '#20B2AA',
                ground: '#008B8B'
            },
            6: { // Prism Valley
                sky: '#FF69B4',
                hills: '#DA70D6',
                ground: '#BA55D3'
            }
        };

        const levelBg = levelBackgrounds[this.level.id] || levelBackgrounds[0];
        
        // Apply grayscale filter to landscape based on progress
        const grayAmount = 1 - worldSaturation;
        const grayscalePercent = Math.round(grayAmount * 100);
        const brightnessPercent = Math.round(70 + worldSaturation * 30);
        
        // Update main background gradient (no filter on body to keep dots colorful)
        document.body.style.background = `linear-gradient(to bottom, ${levelBg.sky} 0%, ${levelBg.hills} 60%, ${levelBg.ground} 100%)`;
        document.body.style.filter = 'none'; // Remove filter from body to keep game elements colorful
        
        // Apply color restoration filter only to landscape elements via CSS custom property
        document.documentElement.style.setProperty('--landscape-filter', 
            `grayscale(${grayscalePercent}%) brightness(${brightnessPercent}%)`);
    }

    // Draw garden environment exactly like the reference image
    drawGarden(ctx, width, height) {
        // Sky background - bright blue with gradient
        const skyGradient = ctx.createLinearGradient(0, 0, 0, height * 0.7);
        skyGradient.addColorStop(0, '#87CEEB');
        skyGradient.addColorStop(1, '#B0E0E6');
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, width, height * 0.7);
        
        // Fluffy white clouds
        ctx.fillStyle = '#FFFFFF';
        this.drawCloud(ctx, width * 0.2, height * 0.15, 30);
        this.drawCloud(ctx, width * 0.7, height * 0.25, 25);
        this.drawCloud(ctx, width * 0.5, height * 0.1, 20);
        
        // Background mountains - gray/blue silhouette
        ctx.fillStyle = '#B0C4DE';
        ctx.beginPath();
        ctx.moveTo(0, height * 0.7);
        ctx.lineTo(width * 0.2, height * 0.4);
        ctx.lineTo(width * 0.4, height * 0.5);
        ctx.lineTo(width * 0.6, height * 0.45);
        ctx.lineTo(width * 0.8, height * 0.5);
        ctx.lineTo(width, height * 0.4);
        ctx.lineTo(width, height * 0.7);
        ctx.closePath();
        ctx.fill();
        
        // Green rolling hills
        ctx.fillStyle = '#32CD32';
        ctx.beginPath();
        ctx.moveTo(0, height * 0.7);
        ctx.quadraticCurveTo(width * 0.25, height * 0.6, width * 0.5, height * 0.65);
        ctx.quadraticCurveTo(width * 0.75, height * 0.7, width, height * 0.6);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();
        
        // Grass ground
        ctx.fillStyle = '#228B22';
        ctx.fillRect(0, height * 0.85, width, height * 0.15);
        
        // Trees - vibrant green with proper tree shapes
        this.drawTree(ctx, width * 0.15, height * 0.7, 25);
        this.drawTree(ctx, width * 0.85, height * 0.65, 30);
        this.drawTree(ctx, width * 0.3, height * 0.75, 20);
        this.drawTree(ctx, width * 0.7, height * 0.72, 22);
        
        // Colorful flowers scattered around like in the reference
        const flowers = [
            { x: width * 0.1, y: height * 0.9, color: '#FF69B4', size: 8 },
            { x: width * 0.25, y: height * 0.88, color: '#FFD700', size: 6 },
            { x: width * 0.4, y: height * 0.92, color: '#FF6347', size: 7 },
            { x: width * 0.6, y: height * 0.89, color: '#FF69B4', size: 8 },
            { x: width * 0.75, y: height * 0.91, color: '#FFD700', size: 6 },
            { x: width * 0.9, y: height * 0.87, color: '#FF6347', size: 7 },
            { x: width * 0.05, y: height * 0.85, color: '#9370DB', size: 5 },
            { x: width * 0.35, y: height * 0.86, color: '#00CED1', size: 6 },
            { x: width * 0.55, y: height * 0.93, color: '#9370DB', size: 5 },
            { x: width * 0.8, y: height * 0.84, color: '#00CED1', size: 6 }
        ];
        
        flowers.forEach(flower => {
            this.drawFlower(ctx, flower.x, flower.y, flower.color, flower.size);
        });
    }

    // Helper method to draw a fluffy cloud
    drawCloud(ctx, x, y, size) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.arc(x + size * 0.5, y, size * 0.8, 0, Math.PI * 2);
        ctx.arc(x - size * 0.5, y, size * 0.8, 0, Math.PI * 2);
        ctx.arc(x + size * 0.25, y - size * 0.5, size * 0.6, 0, Math.PI * 2);
        ctx.arc(x - size * 0.25, y - size * 0.5, size * 0.6, 0, Math.PI * 2);
        ctx.fill();
    }

    // Helper method to draw a proper tree
    drawTree(ctx, x, y, size) {
        // Tree trunk
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x - size * 0.1, y, size * 0.2, size * 0.6);
        
        // Tree foliage - main canopy
        ctx.fillStyle = '#228B22';
        ctx.beginPath();
        ctx.arc(x, y - size * 0.2, size * 0.8, 0, Math.PI * 2);
        ctx.fill();
        
        // Lighter green highlights for depth
        ctx.fillStyle = '#32CD32';
        ctx.beginPath();
        ctx.arc(x - size * 0.3, y - size * 0.1, size * 0.4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(x + size * 0.2, y - size * 0.3, size * 0.3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Helper method to draw a colorful flower
    drawFlower(ctx, x, y, color, size) {
        // Flower petals
        ctx.fillStyle = color;
        for (let i = 0; i < 5; i++) {
            const angle = (i * Math.PI * 2) / 5;
            const petalX = x + Math.cos(angle) * size * 0.6;
            const petalY = y + Math.sin(angle) * size * 0.6;
            ctx.beginPath();
            ctx.arc(petalX, petalY, size * 0.4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Flower center
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(x, y, size * 0.3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw mountain environment like the reference image
    drawMountains(ctx, width, height) {
        // Sky background
        ctx.fillStyle = '#87CEEB';
        ctx.fillRect(0, 0, width, height);
        
        // Left mountain range
        ctx.fillStyle = '#D3D3D3';
        ctx.beginPath();
        ctx.moveTo(0, height * 0.8);
        ctx.lineTo(width * 0.12, height * 0.4);
        ctx.lineTo(width * 0.25, height * 0.6);
        ctx.lineTo(width * 0.35, height * 0.8);
        ctx.closePath();
        ctx.fill();
        
        // Left mountain snow caps
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(width * 0.08, height * 0.5);
        ctx.lineTo(width * 0.12, height * 0.4);
        ctx.lineTo(width * 0.16, height * 0.5);
        ctx.closePath();
        ctx.fill();
        
        // Right mountain range
        ctx.fillStyle = '#D3D3D3';
        ctx.beginPath();
        ctx.moveTo(width * 0.65, height * 0.8);
        ctx.lineTo(width * 0.75, height * 0.5);
        ctx.lineTo(width * 0.88, height * 0.35);
        ctx.lineTo(width, height * 0.8);
        ctx.closePath();
        ctx.fill();
        
        // Right mountain snow caps
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(width * 0.84, height * 0.45);
        ctx.lineTo(width * 0.88, height * 0.35);
        ctx.lineTo(width * 0.92, height * 0.45);
        ctx.closePath();
        ctx.fill();
        
        // Green ground
        ctx.fillStyle = '#90EE90';
        ctx.fillRect(0, height * 0.8, width, height * 0.2);
        
        // Left side forest
        ctx.fillStyle = '#228B22';
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(width * (0.05 + i * 0.08), height * 0.75, 10 + i * 2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Right side forest
        ctx.fillStyle = '#228B22';
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(width * (0.75 + i * 0.08), height * 0.77, 9 + i * 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Draw forest environment (only on sides of grid)
    drawForest(ctx, width, height) {
        const gridLeft = this.padding;
        const gridRight = width - this.padding;
        
        // Sky (full background)
        ctx.fillStyle = '#98FB98';
        ctx.fillRect(0, 0, width, height * 0.3);
        
        // Forest background (full)
        ctx.fillStyle = '#228B22';
        ctx.fillRect(0, height * 0.3, width, height * 0.7);
        
        // Left side trees
        const leftTreePositions = [
            { x: width * 0.05, height: 80, width: 20 },
            { x: width * 0.12, height: 100, width: 25 },
            { x: width * 0.08, height: 70, width: 15 }
        ];
        
        leftTreePositions.forEach(tree => {
            if (tree.x < gridLeft - 15) {
                // Trunk
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(tree.x - tree.width/4, height * 0.8 - tree.height * 0.3, tree.width/2, tree.height * 0.3);
                
                // Crown
                ctx.fillStyle = '#006400';
                ctx.beginPath();
                ctx.arc(tree.x, height * 0.8 - tree.height * 0.6, tree.width, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // Right side trees
        const rightTreePositions = [
            { x: width * 0.88, height: 90, width: 22 },
            { x: width * 0.95, height: 85, width: 18 },
            { x: width * 0.92, height: 75, width: 20 }
        ];
        
        rightTreePositions.forEach(tree => {
            if (tree.x > gridRight + 15) {
                // Trunk
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(tree.x - tree.width/4, height * 0.8 - tree.height * 0.3, tree.width/2, tree.height * 0.3);
                
                // Crown
                ctx.fillStyle = '#228B22';
                ctx.beginPath();
                ctx.arc(tree.x, height * 0.8 - tree.height * 0.6, tree.width, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // Left side bushes
        const leftBushes = [
            { x: width * 0.03, y: height * 0.87 },
            { x: width * 0.15, y: height * 0.9 }
        ];
        
        leftBushes.forEach(bush => {
            if (bush.x < gridLeft - 10) {
                ctx.fillStyle = '#32CD32';
                ctx.beginPath();
                ctx.arc(bush.x, bush.y, 12, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // Right side bushes
        const rightBushes = [
            { x: width * 0.85, y: height * 0.88 },
            { x: width * 0.97, y: height * 0.91 }
        ];
        
        rightBushes.forEach(bush => {
            if (bush.x > gridRight + 10) {
                ctx.fillStyle = '#32CD32';
                ctx.beginPath();
                ctx.arc(bush.x, bush.y, 12, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }

    // Draw plains environment (only on sides of grid)
    drawPlains(ctx, width, height) {
        const gridLeft = this.padding;
        const gridRight = width - this.padding;
        
        // Sky (full background)
        const skyGradient = ctx.createLinearGradient(0, 0, 0, height * 0.6);
        skyGradient.addColorStop(0, '#FFD700');
        skyGradient.addColorStop(1, '#FFF8DC');
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, width, height * 0.6);
        
        // Rolling hills (full background)
        ctx.fillStyle = '#DAA520';
        ctx.beginPath();
        ctx.moveTo(0, height * 0.6);
        ctx.lineTo(width * 0.2, height * 0.65);
        ctx.lineTo(width * 0.4, height * 0.58);
        ctx.lineTo(width * 0.6, height * 0.62);
        ctx.lineTo(width * 0.8, height * 0.59);
        ctx.lineTo(width, height * 0.63);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();
        
        // Left side wheat/grass
        const leftGrass = [
            { x: width * 0.05, y: height * 0.75 },
            { x: width * 0.08, y: height * 0.8 },
            { x: width * 0.12, y: height * 0.77 },
            { x: width * 0.15, y: height * 0.82 }
        ];
        
        leftGrass.forEach(grass => {
            if (grass.x < gridLeft - 10) {
                ctx.strokeStyle = '#B8860B';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(grass.x, grass.y);
                ctx.lineTo(grass.x + 2, grass.y - 15);
                ctx.stroke();
            }
        });
        
        // Right side wheat/grass
        const rightGrass = [
            { x: width * 0.85, y: height * 0.78 },
            { x: width * 0.88, y: height * 0.75 },
            { x: width * 0.92, y: height * 0.81 },
            { x: width * 0.95, y: height * 0.79 }
        ];
        
        rightGrass.forEach(grass => {
            if (grass.x > gridRight + 10) {
                ctx.strokeStyle = '#B8860B';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(grass.x, grass.y);
                ctx.lineTo(grass.x - 2, grass.y - 15);
                ctx.stroke();
            }
        });
        
        // Sun (positioned away from grid)
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(width * 0.85, height * 0.2, 25, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw twilight environment (only on sides of grid)
    drawTwilight(ctx, width, height) {
        const gridLeft = this.padding;
        const gridRight = width - this.padding;
        
        // Twilight sky (full background)
        const skyGradient = ctx.createLinearGradient(0, 0, 0, height * 0.7);
        skyGradient.addColorStop(0, '#4B0082');
        skyGradient.addColorStop(0.5, '#8A2BE2');
        skyGradient.addColorStop(1, '#DDA0DD');
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, width, height * 0.7);
        
        // Ground (full background)
        ctx.fillStyle = '#2F4F4F';
        ctx.fillRect(0, height * 0.7, width, height * 0.3);
        
        // Stars (only on sides)
        ctx.fillStyle = '#FFFFFF';
        const leftStars = [
            { x: width * 0.05, y: height * 0.15 },
            { x: width * 0.12, y: height * 0.25 },
            { x: width * 0.08, y: height * 0.35 }
        ];
        
        leftStars.forEach(star => {
            if (star.x < gridLeft - 20) {
                ctx.beginPath();
                ctx.arc(star.x, star.y, 1, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        const rightStars = [
            { x: width * 0.88, y: height * 0.18 },
            { x: width * 0.95, y: height * 0.28 },
            { x: width * 0.92, y: height * 0.38 }
        ];
        
        rightStars.forEach(star => {
            if (star.x > gridRight + 20) {
                ctx.beginPath();
                ctx.arc(star.x, star.y, 1, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // Moon (positioned away from grid)
        ctx.fillStyle = '#F0F8FF';
        ctx.beginPath();
        ctx.arc(width * 0.15, height * 0.2, 20, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw cavern environment (only on sides of grid)
    drawCavern(ctx, width, height) {
        const gridLeft = this.padding;
        const gridRight = width - this.padding;
        
        // Dark cavern background (full)
        const caveGradient = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, width/2);
        caveGradient.addColorStop(0, '#2F4F4F');
        caveGradient.addColorStop(1, '#000000');
        ctx.fillStyle = caveGradient;
        ctx.fillRect(0, 0, width, height);
        
        // Left side crystals
        const leftCrystals = [
            { x: width * 0.05, y: height * 0.8, size: 8, color: '#00FFFF' },
            { x: width * 0.12, y: height * 0.85, size: 12, color: '#FF00FF' },
            { x: width * 0.08, y: height * 0.9, size: 10, color: '#00FF00' }
        ];
        
        leftCrystals.forEach(crystal => {
            if (crystal.x < gridLeft - 15) {
                ctx.fillStyle = crystal.color;
                ctx.beginPath();
                ctx.moveTo(crystal.x, crystal.y);
                ctx.lineTo(crystal.x - crystal.size/2, crystal.y + crystal.size);
                ctx.lineTo(crystal.x + crystal.size/2, crystal.y + crystal.size);
                ctx.closePath();
                ctx.fill();
            }
        });
        
        // Right side crystals
        const rightCrystals = [
            { x: width * 0.88, y: height * 0.82, size: 10, color: '#FFFF00' },
            { x: width * 0.95, y: height * 0.87, size: 9, color: '#00FFFF' },
            { x: width * 0.92, y: height * 0.92, size: 11, color: '#FF00FF' }
        ];
        
        rightCrystals.forEach(crystal => {
            if (crystal.x > gridRight + 15) {
                ctx.fillStyle = crystal.color;
                ctx.beginPath();
                ctx.moveTo(crystal.x, crystal.y);
                ctx.lineTo(crystal.x - crystal.size/2, crystal.y + crystal.size);
                ctx.lineTo(crystal.x + crystal.size/2, crystal.y + crystal.size);
                ctx.closePath();
                ctx.fill();
            }
        });
        
        // Stalactites on sides
        ctx.fillStyle = '#696969';
        
        // Left stalactites
        const leftStalactites = [
            { x: width * 0.07, length: 25 },
            { x: width * 0.14, length: 30 }
        ];
        
        leftStalactites.forEach(stal => {
            if (stal.x < gridLeft - 10) {
                ctx.beginPath();
                ctx.moveTo(stal.x - 5, 0);
                ctx.lineTo(stal.x, stal.length);
                ctx.lineTo(stal.x + 5, 0);
                ctx.closePath();
                ctx.fill();
            }
        });
        
        // Right stalactites
        const rightStalactites = [
            { x: width * 0.86, length: 28 },
            { x: width * 0.93, length: 22 }
        ];
        
        rightStalactites.forEach(stal => {
            if (stal.x > gridRight + 10) {
                ctx.beginPath();
                ctx.moveTo(stal.x - 5, 0);
                ctx.lineTo(stal.x, stal.length);
                ctx.lineTo(stal.x + 5, 0);
                ctx.closePath();
                ctx.fill();
            }
        });
    }

    // Draw prism valley environment (only on sides of grid)
    drawPrismValley(ctx, width, height) {
        const gridLeft = this.padding;
        const gridRight = width - this.padding;
        
        // Rainbow sky (full background)
        const colors = ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'];
        const bandHeight = height * 0.6 / colors.length;
        
        colors.forEach((color, index) => {
            ctx.fillStyle = color;
            ctx.fillRect(0, index * bandHeight, width, bandHeight);
        });
        
        // Crystalline ground (full background)
        ctx.fillStyle = '#E6E6FA';
        ctx.fillRect(0, height * 0.6, width, height * 0.4);
        
        // Left side rainbow crystals
        const leftCrystals = [
            { x: width * 0.05, y: height * 0.75, size: 12, color: '#FF0000' },
            { x: width * 0.12, y: height * 0.82, size: 15, color: '#00FF00' },
            { x: width * 0.08, y: height * 0.88, size: 10, color: '#0000FF' }
        ];
        
        leftCrystals.forEach(crystal => {
            if (crystal.x < gridLeft - 15) {
                ctx.fillStyle = crystal.color;
                ctx.beginPath();
                ctx.moveTo(crystal.x, crystal.y - crystal.size);
                ctx.lineTo(crystal.x - crystal.size/2, crystal.y);
                ctx.lineTo(crystal.x + crystal.size/2, crystal.y);
                ctx.closePath();
                ctx.fill();
                
                // Crystal reflection
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.moveTo(crystal.x, crystal.y);
                ctx.lineTo(crystal.x - crystal.size/4, crystal.y + crystal.size/2);
                ctx.lineTo(crystal.x + crystal.size/4, crystal.y + crystal.size/2);
                ctx.closePath();
                ctx.fill();
                ctx.globalAlpha = 1;
            }
        });
        
        // Right side rainbow crystals
        const rightCrystals = [
            { x: width * 0.88, y: height * 0.78, size: 14, color: '#FF7F00' },
            { x: width * 0.95, y: height * 0.85, size: 11, color: '#9400D3' },
            { x: width * 0.92, y: height * 0.91, size: 13, color: '#FFFF00' }
        ];
        
        rightCrystals.forEach(crystal => {
            if (crystal.x > gridRight + 15) {
                ctx.fillStyle = crystal.color;
                ctx.beginPath();
                ctx.moveTo(crystal.x, crystal.y - crystal.size);
                ctx.lineTo(crystal.x - crystal.size/2, crystal.y);
                ctx.lineTo(crystal.x + crystal.size/2, crystal.y);
                ctx.closePath();
                ctx.fill();
                
                // Crystal reflection
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.moveTo(crystal.x, crystal.y);
                ctx.lineTo(crystal.x - crystal.size/4, crystal.y + crystal.size/2);
                ctx.lineTo(crystal.x + crystal.size/4, crystal.y + crystal.size/2);
                ctx.closePath();
                ctx.fill();
                ctx.globalAlpha = 1;
            }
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
                    
                    // Update world color as more connections are made
                    const completedPairs = this.lines.filter(l => l.completed).length;
                    this.updateWorldColor(completedPairs);
                    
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
            
            // Update world color based on current connections
            const completedPairs = this.lines.filter(l => l.completed).length;
            this.updateWorldColor(completedPairs);
            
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
        
        // Reset world to dull state
        this.updateWorldColor(0);
        
        this.updateStats();
        this.audioManager.playSound('click');
    }
    
    // Show hint
    showHint() {
        // Find first incomplete pair
        let incompletePairIndex = -1;
        for (let i = 0; i < this.level.dots.length; i++) {
            const hasCompletedLine = this.lines.some(line => line.pairId === i && line.completed);
            if (!hasCompletedLine) {
                incompletePairIndex = i;
                break;
            }
        }
        
        if (incompletePairIndex !== -1) {
            // Get the dots for this pair
            const pairDots = this.dots.filter(d => d.pairId === incompletePairIndex);
            
            // Flash the dots with particles
            let flashCount = 0;
            const flashInterval = setInterval(() => {
                pairDots.forEach(dot => {
                    this.particleSystem.createParticles(dot.x, dot.y, dot.color, 8);
                });
                this.audioManager.playSound('click');
                flashCount++;
                if (flashCount >= 4) clearInterval(flashInterval);
            }, 400);
        } else {
            // All pairs connected
            this.audioManager.playSound('complete');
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
    
    // Load all assets (don't wait for them to complete)
    game.loadAssets().catch(e => console.warn('Asset loading failed:', e));
    
    // Hide loading screen after a short delay
    setTimeout(() => {
        showScreen('mainMenu');
    }, 1000);
    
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