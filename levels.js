// ===== LEVEL DEFINITIONS =====
// Each level contains: name, grid size, theme colors, dot pairs, obstacles, and audio
// Levels are designed to be progressively challenging with strategic puzzle-solving

const LEVELS = [
    {
        id: 0,
        name: "Crimson Garden",
        description: "Learn the basics - 3 pairs",
        size: 4,
        theme: {
            bg: '#ffe5e5',
            primary: '#ff6b6b',
            secondary: '#ff8787',
            gradient: 'linear-gradient(135deg, #ffe5e5 0%, #ffb3b3 100%)'
        },
        music: 'audio/crimson_garden.mp3',
        background: 'images/backgrounds/garden.jpg',
        dots: [
            { color: '#ff6b6b', positions: [[0, 0], [2, 0]] },  // 1st dot: row 1 col 1, pair: row 3 col 1
            { color: '#4ecdc4', positions: [[1, 0], [1, 2]] },  // 2nd dot: row 2 col 1, pair: row 2 col 3
            { color: '#ffe66d', positions: [[3, 0], [3, 3]] }   // 3rd dot: row 4 col 1, pair: row 4 col 4
        ],
        obstacles: [],
        difficulty: 'Easy',
        moves: 0
    },
    {
        id: 1,
        name: "Azure Peaks",
        description: "Navigate obstacles - 3 pairs",
        size: 4,
        theme: {
            bg: '#e3f2fd',
            primary: '#2196f3',
            secondary: '#64b5f6',
            gradient: 'linear-gradient(135deg, #e3f2fd 0%, #90caf9 100%)'
        },
        music: 'audio/azure_peaks.mp3',
        background: 'images/backgrounds/azure_peaks.jpg',
        dots: [
            { color: '#2196f3', positions: [[0, 0], [3, 2]] },  // 1st dot: row 1 col 1, pair: row 4 col 3
            { color: '#ff6b6b', positions: [[1, 2], [3, 3]] },  // 2nd dot: row 2 col 3, pair: row 4 col 4
            { color: '#4caf50', positions: [[2, 1], [1, 3]] }   // 3rd dot: row 3 col 2, pair: row 2 col 4
        ],
        obstacles: [],
        difficulty: 'Easy',
        moves: 0
    },
    {
        id: 2,
        name: "Verdant Forest",
        description: "Complex paths - 3 pairs",
        size: 5,
        theme: {
            bg: '#e8f5e9',
            primary: '#4caf50',
            secondary: '#81c784',
            gradient: 'linear-gradient(135deg, #e8f5e9 0%, #a5d6a7 100%)'
        },
        music: 'audio/verdant_forest.mp3',
        background: 'images/backgrounds/verdant_forest.jpg',
        dots: [
            { color: '#4caf50', positions: [[0, 0], [4, 1]] },  // 1st dot: row 1 col 1, pair: row 5 col 2
            { color: '#ff9800', positions: [[1, 0], [2, 2]] },  // 2nd dot: row 2 col 1, pair: row 3 col 3
            { color: '#9c27b0', positions: [[1, 1], [4, 0]] }   // 3rd dot: row 2 col 2, pair: row 5 col 1
        ],
        obstacles: [],
        difficulty: 'Medium',
        moves: 0
    },
    {
        id: 3,
        name: "Golden Plains",
        description: "Strategic thinking - 3 pairs",
        size: 5,
        theme: {
            bg: '#fff9e6',
            primary: '#ffc107',
            secondary: '#ffd54f',
            gradient: 'linear-gradient(135deg, #fff9e6 0%, #ffe082 100%)'
        },
        music: 'audio/golden_plains.mp3',
        background: 'images/backgrounds/golden_plains.jpg',
        dots: [
            { color: '#ffc107', positions: [[0, 2], [4, 3]] },  // 1st dot: row 1 col 3, pair: row 5 col 4
            { color: '#e91e63', positions: [[0, 3], [2, 2]] },  // 2nd dot: row 1 col 4, pair: row 3 col 3
            { color: '#00bcd4', positions: [[1, 3], [4, 4]] }   // 3rd dot: row 2 col 4, pair: row 5 col 5
        ],
        obstacles: [],
        difficulty: 'Medium',
        moves: 0
    },
    {
        id: 4,
        name: "Twilight Maze",
        description: "Master the maze - 4 pairs",
        size: 5,
        theme: {
            bg: '#e1bee7',
            primary: '#ab47bc',
            secondary: '#ba68c8',
            gradient: 'linear-gradient(135deg, #e1bee7 0%, #ce93d8 100%)'
        },
        music: 'audio/prism_valley.mp3',
        background: 'images/backgrounds/prism_valley.jpg',
        dots: [
            { color: '#f44336', positions: [[0, 0], [2, 4]] },  // 1st dot: row 1 col 1, pair: row 3 col 5
            { color: '#2196f3', positions: [[2, 0], [3, 2]] },  // 2nd dot: row 3 col 1, pair: row 4 col 3
            { color: '#4caf50', positions: [[2, 2], [3, 1]] },  // 3rd dot: row 3 col 3, pair: row 4 col 2
            { color: '#ffc107', positions: [[3, 0], [3, 4]] }   // 4th dot: row 4 col 1, pair: row 4 col 5
        ],
        obstacles: [],
        difficulty: 'Hard',
        moves: 0
    },
    {
        id: 5,
        name: "Crystal Cavern",
        description: "Navigate tight spaces - 4 pairs",
        size: 6,
        theme: {
            bg: '#e0f2f1',
            primary: '#00897b',
            secondary: '#26a69a',
            gradient: 'linear-gradient(135deg, #e0f2f1 0%, #80cbc4 100%)'
        },
        music: 'audio/prism_valley.mp3',
        background: 'images/backgrounds/prism_valley.jpg',
        dots: [
            { color: '#f44336', positions: [[0, 3], [1, 0]] },  // 1st dot: row 1 col 4, pair: row 2 col 1
            { color: '#2196f3', positions: [[0, 4], [3, 3]] },  // 2nd dot: row 1 col 5, pair: row 4 col 4
            { color: '#4caf50', positions: [[1, 1], [4, 3]] },  // 3rd dot: row 2 col 2, pair: row 5 col 4
            { color: '#ffc107', positions: [[2, 0], [2, 3]] }   // 4th dot: row 3 col 1, pair: row 3 col 4
        ],
        obstacles: [],
        difficulty: 'Hard',
        moves: 0
    },
    {
        id: 6,
        name: "Prism Valley",
        description: "The ultimate challenge - 4 pairs",
        size: 6,
        theme: {
            bg: '#f3e5f5',
            primary: '#9c27b0',
            secondary: '#ba68c8',
            gradient: 'linear-gradient(135deg, #f3e5f5 0%, #ce93d8 100%)'
        },
        music: 'audio/prism_valley.mp3',
        background: 'images/backgrounds/prism_valley.jpg',
        dots: [
            { color: '#f44336', positions: [[0, 1], [2, 1]] },  // 1st dot: row 1 col 2, pair: row 3 col 2
            { color: '#2196f3', positions: [[0, 2], [1, 3]] },  // 2nd dot: row 1 col 3, pair: row 2 col 4
            { color: '#4caf50', positions: [[0, 4], [1, 1]] },  // 3rd dot: row 1 col 5, pair: row 2 col 2
            { color: '#ffc107', positions: [[2, 3], [4, 1]] }   // 4th dot: row 3 col 4, pair: row 5 col 2
        ],
        obstacles: [],
        difficulty: 'Expert',
        moves: 0
    },
    {
        id: 7,
        name: "Coral Reef",
        description: "Underwater adventure - 4 pairs",
        size: 6,
        theme: {
            bg: '#e0f7fa',
            primary: '#00acc1',
            secondary: '#26c6da',
            gradient: 'linear-gradient(135deg, #e0f7fa 0%, #80deea 100%)'
        },
        music: 'audio/coral_reef.mp3',
        background: 'images/backgrounds/coral_reef.jpg',
        dots: [
            { color: '#00acc1', positions: [[0, 1], [2, 1]] },  // 1st dot: row 1 col 2, pair: row 3 col 2
            { color: '#ff7043', positions: [[0, 2], [1, 3]] },  // 2nd dot: row 1 col 3, pair: row 2 col 4
            { color: '#ab47bc', positions: [[0, 4], [1, 1]] },  // 3rd dot: row 1 col 5, pair: row 2 col 2
            { color: '#66bb6a', positions: [[2, 3], [4, 1]] }   // 4th dot: row 3 col 4, pair: row 5 col 2
        ],
        obstacles: [],
        difficulty: 'Medium',
        moves: 0
    },
    {
        id: 8,
        name: "Desert Oasis",
        description: "Mirage patterns - 5 pairs",
        size: 5,
        theme: {
            bg: '#fff3e0',
            primary: '#ff8f00',
            secondary: '#ffb74d',
            gradient: 'linear-gradient(135deg, #fff3e0 0%, #ffcc02 100%)'
        },
        music: 'audio/desert_oasis.mp3',
        background: 'images/backgrounds/desert_oasis.jpg',
        dots: [
            { color: '#ff8f00', positions: [[0, 1], [2, 3]] },  // 1st dot: row 1 col 2, pair: row 3 col 4
            { color: '#5d4037', positions: [[0, 2], [0, 4]] },  // 2nd dot: row 1 col 3, pair: row 1 col 5
            { color: '#00bcd4', positions: [[1, 1], [3, 3]] },  // 3rd dot: row 2 col 2, pair: row 4 col 4
            { color: '#e91e63', positions: [[3, 2], [4, 0]] },  // 4th dot: row 4 col 3, pair: row 5 col 1
            { color: '#4caf50', positions: [[4, 1], [4, 4]] }   // 5th dot: row 5 col 2, pair: row 5 col 5
        ],
        obstacles: [],
        difficulty: 'Medium',
        moves: 0
    },
    {
        id: 9,
        name: "Frozen Tundra",
        description: "Ice cold challenge - 5 pairs",
        size: 5,
        theme: {
            bg: '#e8f4fd',
            primary: '#0277bd',
            secondary: '#4fc3f7',
            gradient: 'linear-gradient(135deg, #e8f4fd 0%, #81d4fa 100%)'
        },
        music: 'audio/frozen_tundra.mp3',
        background: 'images/backgrounds/frozen_tundra.jpg',
        dots: [
            { color: '#0277bd', positions: [[0, 0], [2, 0]] },  // 1st dot: row 1 col 1, pair: row 3 col 1
            { color: '#d32f2f', positions: [[1, 1], [2, 3]] },  // 2nd dot: row 2 col 2, pair: row 3 col 4
            { color: '#388e3c', positions: [[1, 3], [2, 2]] },  // 3rd dot: row 2 col 4, pair: row 3 col 3
            { color: '#f57c00', positions: [[2, 1], [3, 3]] },  // 4th dot: row 3 col 2, pair: row 4 col 4
            { color: '#7b1fa2', positions: [[3, 0], [3, 4]] }   // 5th dot: row 4 col 1, pair: row 4 col 5
        ],
        obstacles: [],
        difficulty: 'Hard',
        moves: 0
    },
    {
        id: 10,
        name: "Volcanic Forge",
        description: "Lava flows - 4 pairs",
        size: 6,
        theme: {
            bg: '#ffebee',
            primary: '#d32f2f',
            secondary: '#f44336',
            gradient: 'linear-gradient(135deg, #ffebee 0%, #ef5350 100%)'
        },
        music: 'audio/volcanic_forge.mp3',
        background: 'images/backgrounds/volcanic_forge.jpg',
        dots: [
            { color: '#d32f2f', positions: [[0, 0], [4, 5]] },  // 1st dot: row 1 col 1, pair: row 5 col 6
            { color: '#ff8f00', positions: [[0, 2], [2, 3]] },  // 2nd dot: row 1 col 3, pair: row 3 col 4
            { color: '#1976d2', positions: [[0, 5], [3, 3]] },  // 3rd dot: row 1 col 6, pair: row 4 col 4
            { color: '#388e3c', positions: [[1, 4], [3, 5]] }   // 4th dot: row 2 col 5, pair: row 4 col 6
        ],
        obstacles: [],
        difficulty: 'Hard',
        moves: 0
    },
    {
        id: 11,
        name: "Mystic Grove",
        description: "Enchanted paths - 4 pairs",
        size: 6,
        theme: {
            bg: '#f1f8e9',
            primary: '#689f38',
            secondary: '#8bc34a',
            gradient: 'linear-gradient(135deg, #f1f8e9 0%, #aed581 100%)'
        },
        music: 'audio/mystic_grove.mp3',
        background: 'images/backgrounds/mystic_grove.jpg',
        dots: [
            { color: '#689f38', positions: [[0, 4], [5, 3]] },  // 1st dot: row 1 col 5, pair: row 6 col 4
            { color: '#7b1fa2', positions: [[1, 2], [5, 2]] },  // 2nd dot: row 2 col 3, pair: row 6 col 3
            { color: '#d32f2f', positions: [[2, 3], [4, 4]] },  // 3rd dot: row 3 col 4, pair: row 5 col 5
            { color: '#1976d2', positions: [[3, 3], [5, 0]] }   // 4th dot: row 4 col 4, pair: row 6 col 1
        ],
        obstacles: [],
        difficulty: 'Hard',
        moves: 0
    },
    {
        id: 12,
        name: "Starlight Nexus",
        description: "Cosmic connections - 4 pairs",
        size: 6,
        theme: {
            bg: '#1a1a2e',
            primary: '#16213e',
            secondary: '#0f3460',
            gradient: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
        },
        music: 'audio/starlight_nexus.mp3',
        background: 'images/backgrounds/starlight_nexus.jpg',
        dots: [
            { color: '#ffd700', positions: [[0, 4], [2, 2]] },  // 1st dot: row 1 col 5, pair: row 3 col 3
            { color: '#ff69b4', positions: [[1, 2], [5, 4]] },  // 2nd dot: row 2 col 3, pair: row 6 col 5
            { color: '#00ced1', positions: [[1, 4], [4, 2]] },  // 3rd dot: row 2 col 5, pair: row 5 col 3
            { color: '#98fb98', positions: [[4, 4], [5, 0]] }   // 4th dot: row 5 col 5, pair: row 6 col 1
        ],
        obstacles: [],
        difficulty: 'Expert',
        moves: 0
    },
    {
        id: 13,
        name: "Rainbow Bridge",
        description: "Spectrum challenge - 4 pairs",
        size: 6,
        theme: {
            bg: '#fff8e1',
            primary: '#ff9800',
            secondary: '#ffb74d',
            gradient: 'linear-gradient(135deg, #fff8e1 0%, #ffcc02 100%)'
        },
        music: 'audio/rainbow_bridge.mp3',
        background: 'images/backgrounds/rainbow_bridge.jpg',
        dots: [
            { color: '#ff0000', positions: [[0, 1], [3, 2]] },  // 1st dot: row 1 col 2, pair: row 4 col 3
            { color: '#ff8000', positions: [[0, 3], [4, 4]] },  // 2nd dot: row 1 col 4, pair: row 5 col 5
            { color: '#ffff00', positions: [[0, 4], [2, 4]] },  // 3rd dot: row 1 col 5, pair: row 3 col 5
            { color: '#80ff00', positions: [[1, 4], [2, 2]] }   // 4th dot: row 2 col 5, pair: row 3 col 3
        ],
        obstacles: [],
        difficulty: 'Expert',
        moves: 0
    },
    {
        id: 14,
        name: "Shadow Realm",
        description: "Dark maze - 5 pairs",
        size: 6,
        theme: {
            bg: '#212121',
            primary: '#424242',
            secondary: '#616161',
            gradient: 'linear-gradient(135deg, #212121 0%, #424242 100%)'
        },
        music: 'audio/shadow_realm.mp3',
        background: 'images/backgrounds/shadow_realm.jpg',
        dots: [
            { color: '#ff1744', positions: [[0, 1], [2, 0]] },  // 1st dot: row 1 col 2, pair: row 3 col 1
            { color: '#ff9100', positions: [[0, 2], [0, 4]] },  // 2nd dot: row 1 col 3, pair: row 1 col 5
            { color: '#00e676', positions: [[1, 2], [3, 2]] },  // 3rd dot: row 2 col 3, pair: row 4 col 3
            { color: '#00b0ff', positions: [[1, 3], [5, 4]] },  // 4th dot: row 2 col 4, pair: row 6 col 5
            { color: '#d500f9', positions: [[2, 2], [3, 0]] }   // 5th dot: row 3 col 3, pair: row 4 col 1
        ],
        obstacles: [],
        difficulty: 'Expert',
        moves: 0
    },
    {
        id: 15,
        name: "Crystal Matrix",
        description: "Geometric precision - 5 pairs",
        size: 6,
        theme: {
            bg: '#e8eaf6',
            primary: '#3f51b5',
            secondary: '#5c6bc0',
            gradient: 'linear-gradient(135deg, #e8eaf6 0%, #9fa8da 100%)'
        },
        music: 'audio/crystal_matrix.mp3',
        background: 'images/backgrounds/crystal_matrix.jpg',
        dots: [
            { color: '#3f51b5', positions: [[1, 3], [3, 2]] },  // 1st dot: row 2 col 4, pair: row 4 col 3
            { color: '#f44336', positions: [[2, 2], [4, 2]] },  // 2nd dot: row 3 col 3, pair: row 5 col 3
            { color: '#4caf50', positions: [[3, 4], [4, 1]] },  // 3rd dot: row 4 col 5, pair: row 5 col 2
            { color: '#ff9800', positions: [[4, 4], [5, 3]] },  // 4th dot: row 5 col 5, pair: row 6 col 4
            { color: '#9c27b0', positions: [[5, 0], [5, 2]] }   // 5th dot: row 6 col 1, pair: row 6 col 3
        ],
        obstacles: [],
        difficulty: 'Master',
        moves: 0
    },
    {
        id: 16,
        name: "Temporal Rift",
        description: "Time warp puzzle - 6 pairs",
        size: 7,
        theme: {
            bg: '#f3e5f5',
            primary: '#8e24aa',
            secondary: '#ab47bc',
            gradient: 'linear-gradient(135deg, #f3e5f5 0%, #ce93d8 100%)'
        },
        music: 'audio/temporal_rift.mp3',
        background: 'images/backgrounds/temporal_rift.jpg',
        dots: [
            { color: '#8e24aa', positions: [[0, 3], [2, 5]] },  // 1st dot: row 1 col 2, pair: row 2 col 1
            { color: '#d32f2f', positions: [[1, 1], [4, 2]] },  // 2nd dot: row 2 col 2, pair: row 3 col 6
            { color: '#1976d2', positions: [[3, 0], [6, 4]] },  // 3rd dot: row 2 col 4, pair: row 3 col 2
            { color: '#388e3c', positions: [[3, 2], [5, 2]] },  // 4th dot: row 3 col 3, pair: row 5 col 3
            { color: '#f57c00', positions: [[4, 0], [6, 1]] },  // 5th dot: row 4 col 3, pair: row 6 col 3
            { color: '#00796b', positions: [[4, 4], [6, 2]] }   // 6th dot: row 4 col 6, pair: row 7 col 5
        ],
        obstacles: [],
        difficulty: 'Master',
        moves: 0
    },
    {
        id: 17,
        name: "Infinity Loop",
        description: "Endless connections - 14 pairs",
        size: 13,
        theme: {
            bg: '#e0f2f1',
            primary: '#00695c',
            secondary: '#00897b',
            gradient: 'linear-gradient(135deg, #e0f2f1 0%, #4db6ac 100%)'
        },
        music: 'audio/infinity_loop.mp3',
        background: 'images/backgrounds/infinity_loop.jpg',
        dots: [
            { color: '#00695c', positions: [[0, 4], [3, 5]] },
            { color: '#bf360c', positions: [[1, 2], [6, 1]] },
            { color: '#1a237e', positions: [[2, 0], [3, 3]] },
            { color: '#33691e', positions: [[2, 3], [5, 6]] },
            { color: '#e65100', positions: [[4, 1], [5, 2]] },
            { color: '#4a148c', positions: [[4, 4], [6, 2]] },
            
        ],
        obstacles: [[6, 6]],
        difficulty: 'Master',
        moves: 0
    },
    {
        id: 18,
        name: "Quantum Entanglement",
        description: "Particle physics - 15 pairs",
        size: 14,
        theme: {
            bg: '#e8f5e9',
            primary: '#2e7d32',
            secondary: '#4caf50',
            gradient: 'linear-gradient(135deg, #e8f5e9 0%, #81c784 100%)'
        },
        music: 'audio/quantum_entanglement.mp3',
        background: 'images/backgrounds/quantum_entanglement.jpg',
        dots: [
            { color: '#2e7d32', positions: [[0, 4], [3, 5]] },
            { color: '#c62828', positions: [[1, 2], [3, 2]] },
            { color: '#1565c0', positions: [[2, 0], [2, 4]] },
            { color: '#ef6c00', positions: [[2, 2], [4, 2]] },
            { color: '#6a1b9a', positions: [[3, 0], [3, 4]] },
            { color: '#00838f', positions: [[4, 1], [5, 2]] },
            { color: '#3e2723', positions: [[4, 5], [6, 4]] },
            
        ],
        obstacles: [[6, 13], [7, 0]],
        difficulty: 'Legendary',
        moves: 0
    },
    {
        id: 19,
        name: "Cosmic Convergence",
        description: "The final frontier - 16 pairs",
        size: 15,
        theme: {
            bg: '#1a1a2e',
            primary: '#16213e',
            secondary: '#0f3460',
            gradient: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
        },
        music: 'audio/cosmic_convergence.mp3',
        background: 'images/backgrounds/cosmic_convergence.jpg',
        dots: [
            { color: '#ffd700', positions: [[0, 4], [2, 3]] },
            { color: '#ff1744', positions: [[0, 6], [2, 6]] },
            { color: '#00e676', positions: [[1, 2], [3, 1]] },
            { color: '#2979ff', positions: [[3, 3], [4, 0]] },
            { color: '#d500f9', positions: [[3, 6], [5, 0]] },
            { color: '#ff9100', positions: [[4, 1], [5, 2]] },
            { color: '#00bcd4', positions: [[6, 4], [6, 6]] },
            
        ],
        obstacles: [[7, 7]],
        difficulty: 'Legendary',
        moves: 0
    }
];

// Export for use in game
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LEVELS;
}
