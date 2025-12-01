// ===== LEVEL DEFINITIONS =====
// Each level contains: name, grid size, theme colors, dot pairs, obstacles, and audio
// Levels are designed to be progressively challenging with strategic puzzle-solving

const LEVELS = [
    {
        id: 0,
        name: "Crimson Garden",
        description: "Learn the basics - 3 pairs",
        size: 5,
        theme: {
            bg: '#ffe5e5',
            primary: '#ff6b6b',
            secondary: '#ff8787',
            gradient: 'linear-gradient(135deg, #ffe5e5 0%, #ffb3b3 100%)'
        },
        music: 'audio/crimson_garden.mp3',
        background: 'images/backgrounds/crimson_garden.jpg',
        dots: [
            { color: '#ff6b6b', positions: [[0, 0], [0, 4]] },
            { color: '#4ecdc4', positions: [[4, 0], [4, 4]] },
            { color: '#ffe66d', positions: [[2, 1], [2, 3]] }
        ],
        obstacles: [],
        difficulty: 'Easy',
        moves: 0
    },
    {
        id: 1,
        name: "Azure Peaks",
        description: "Navigate obstacles - 4 pairs",
        size: 6,
        theme: {
            bg: '#e3f2fd',
            primary: '#2196f3',
            secondary: '#64b5f6',
            gradient: 'linear-gradient(135deg, #e3f2fd 0%, #90caf9 100%)'
        },
        music: 'audio/azure_peaks.mp3',
        background: 'images/backgrounds/azure_peaks.jpg',
        dots: [
            { color: '#2196f3', positions: [[0, 1], [0, 4]] },
            { color: '#ff6b6b', positions: [[5, 1], [5, 4]] },
            { color: '#4caf50', positions: [[1, 0], [4, 0]] },
            { color: '#ffc107', positions: [[1, 5], [4, 5]] }
        ],
        obstacles: [[2, 2], [3, 3]],
        difficulty: 'Easy',
        moves: 0
    },
    {
        id: 2,
        name: "Verdant Forest",
        description: "Complex paths - 5 pairs",
        size: 7,
        theme: {
            bg: '#e8f5e9',
            primary: '#4caf50',
            secondary: '#81c784',
            gradient: 'linear-gradient(135deg, #e8f5e9 0%, #a5d6a7 100%)'
        },
        music: 'audio/verdant_forest.mp3',
        background: 'images/backgrounds/verdant_forest.jpg',
        dots: [
            { color: '#4caf50', positions: [[0, 1], [0, 5]] },
            { color: '#ff9800', positions: [[6, 1], [6, 5]] },
            { color: '#9c27b0', positions: [[1, 0], [5, 0]] },
            { color: '#f44336', positions: [[1, 6], [5, 6]] },
            { color: '#00bcd4', positions: [[3, 2], [3, 4]] }
        ],
        obstacles: [[2, 3], [4, 3]],
        difficulty: 'Medium',
        moves: 0
    },
    {
        id: 3,
        name: "Golden Plains",
        description: "Strategic thinking - 6 pairs",
        size: 8,
        theme: {
            bg: '#fff9e6',
            primary: '#ffc107',
            secondary: '#ffd54f',
            gradient: 'linear-gradient(135deg, #fff9e6 0%, #ffe082 100%)'
        },
        music: 'audio/golden_plains.mp3',
        background: 'images/backgrounds/golden_plains.jpg',
        dots: [
            { color: '#ffc107', positions: [[0, 1], [0, 6]] },
            { color: '#e91e63', positions: [[7, 1], [7, 6]] },
            { color: '#00bcd4', positions: [[1, 0], [6, 0]] },
            { color: '#8bc34a', positions: [[1, 7], [6, 7]] },
            { color: '#9c27b0', positions: [[2, 3], [5, 3]] },
            { color: '#ff5722', positions: [[3, 2], [3, 5]] }
        ],
        obstacles: [[3, 3], [4, 4]],
        difficulty: 'Medium',
        moves: 0
    },
    {
        id: 4,
        name: "Twilight Maze",
        description: "Master the maze - 8 pairs",
        size: 9,
        theme: {
            bg: '#e1bee7',
            primary: '#ab47bc',
            secondary: '#ba68c8',
            gradient: 'linear-gradient(135deg, #e1bee7 0%, #ce93d8 100%)'
        },
        music: 'audio/prism_valley.mp3',
        background: 'images/backgrounds/prism_valley.jpg',
        dots: [
            { color: '#f44336', positions: [[0, 1], [0, 7]] },
            { color: '#2196f3', positions: [[8, 1], [8, 7]] },
            { color: '#4caf50', positions: [[1, 0], [7, 0]] },
            { color: '#ffc107', positions: [[1, 8], [7, 8]] },
            { color: '#9c27b0', positions: [[2, 2], [6, 6]] },
            { color: '#ff9800', positions: [[2, 6], [6, 2]] },
            { color: '#00bcd4', positions: [[3, 3], [5, 5]] },
            { color: '#e91e63', positions: [[3, 5], [5, 3]] }
        ],
        obstacles: [[4, 3], [4, 5]],
        difficulty: 'Hard',
        moves: 0
    },
    {
        id: 5,
        name: "Crystal Cavern",
        description: "Navigate tight spaces - 10 pairs",
        size: 10,
        theme: {
            bg: '#e0f2f1',
            primary: '#00897b',
            secondary: '#26a69a',
            gradient: 'linear-gradient(135deg, #e0f2f1 0%, #80cbc4 100%)'
        },
        music: 'audio/prism_valley.mp3',
        background: 'images/backgrounds/prism_valley.jpg',
        dots: [
            { color: '#f44336', positions: [[0, 1], [0, 8]] },
            { color: '#2196f3', positions: [[9, 1], [9, 8]] },
            { color: '#4caf50', positions: [[1, 0], [8, 0]] },
            { color: '#ffc107', positions: [[1, 9], [8, 9]] },
            { color: '#9c27b0', positions: [[2, 2], [7, 7]] },
            { color: '#ff9800', positions: [[2, 7], [7, 2]] },
            { color: '#00bcd4', positions: [[3, 3], [6, 6]] },
            { color: '#e91e63', positions: [[3, 6], [6, 3]] },
            { color: '#795548', positions: [[4, 1], [5, 8]] },
            { color: '#607d8b', positions: [[4, 8], [5, 1]] }
        ],
        obstacles: [[4, 4], [5, 5]],
        difficulty: 'Hard',
        moves: 0
    },
    {
        id: 6,
        name: "Prism Valley",
        description: "The ultimate challenge - 12 pairs",
        size: 12,
        theme: {
            bg: '#f3e5f5',
            primary: '#9c27b0',
            secondary: '#ba68c8',
            gradient: 'linear-gradient(135deg, #f3e5f5 0%, #ce93d8 100%)'
        },
        music: 'audio/prism_valley.mp3',
        background: 'images/backgrounds/prism_valley.jpg',
        dots: [
            { color: '#f44336', positions: [[0, 1], [0, 10]] },
            { color: '#2196f3', positions: [[11, 1], [11, 10]] },
            { color: '#4caf50', positions: [[1, 0], [10, 0]] },
            { color: '#ffc107', positions: [[1, 11], [10, 11]] },
            { color: '#9c27b0', positions: [[2, 2], [9, 9]] },
            { color: '#ff9800', positions: [[2, 9], [9, 2]] },
            { color: '#00bcd4', positions: [[3, 3], [8, 8]] },
            { color: '#e91e63', positions: [[3, 8], [8, 3]] },
            { color: '#795548', positions: [[4, 4], [7, 7]] },
            { color: '#607d8b', positions: [[4, 7], [7, 4]] },
            { color: '#cddc39', positions: [[5, 2], [6, 9]] },
            { color: '#ff5252', positions: [[5, 9], [6, 2]] }
        ],
        obstacles: [[5, 5], [6, 6]],
        difficulty: 'Expert',
        moves: 0
    }
];

// Export for use in game
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LEVELS;
}
