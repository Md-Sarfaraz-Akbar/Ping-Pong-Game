const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menu = document.getElementById('menu');
const gameContainer = document.getElementById('gameContainer');
const startButton = document.getElementById('startButton');
const difficultySelect = document.getElementById('difficulty');
const gameModeSelect = document.getElementById('gameMode');

// Set canvas dimensions
canvas.width = 800;
canvas.height = 600;

let gameState = 'menu'; // 'menu', 'playing', 'paused'
let gameMode = '1p';
let difficulty = 'easy';
let computerLevel = 0.05;
let highScore = localStorage.getItem('pingPongHighScore') || 0;

// Sound effects
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'paddle') {
        oscillator.frequency.setValueAtTime(100, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    } else if (type === 'wall') {
        oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    } else if (type === 'score') {
        oscillator.frequency.setValueAtTime(200, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
    }

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
}


// Game objects
const player1 = {
    x: 0,
    y: canvas.height / 2 - 50,
    width: 10,
    height: 100,
    color: '#39FF14',
    score: 0,
    dy: 0
};

const player2 = {
    x: canvas.width - 10,
    y: canvas.height / 2 - 50,
    width: 10,
    height: 100,
    color: '#39FF14',
    score: 0,
    dy: 0
};

const ball = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 10,
    speed: 5,
    velocityX: 5,
    velocityY: 5,
    color: '#FF00FF'
};

const net = {
    x: canvas.width / 2 - 1,
    y: 0,
    width: 2,
    height: 10,
    color: 'rgba(255, 255, 255, 0.5)'
};

// Draw functions
function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

function drawCircle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2, false);
    ctx.closePath();
    ctx.fill();
}

function drawNet() {
    for (let i = 0; i <= canvas.height; i += 15) {
        drawRect(net.x, net.y + i, net.width, net.height, net.color);
    }
}

function drawText(text, x, y, color, fontSize = '45px') {
    ctx.fillStyle = color;
    ctx.font = `${fontSize} 'Poppins', sans-serif`;
    ctx.fillText(text, x, y);
}

// Move paddles
canvas.addEventListener('mousemove', movePlayer1);

function movePlayer1(evt) {
    if (gameMode === '1p') {
        let rect = canvas.getBoundingClientRect();
        player1.y = evt.clientY - rect.top - player1.height / 2;
    }
}

document.addEventListener('keydown', (e) => {
    if (gameState === 'playing') {
        if (e.key === 'p' || e.key === 'P') {
            gameState = 'paused';
        }
        if (gameMode === '2p') {
            if (e.key === 'w' || e.key === 'W') {
                player1.dy = -6;
            } else if (e.key === 's' || e.key === 'S') {
                player1.dy = 6;
            }

            if (e.key === 'ArrowUp') {
                player2.dy = -6;
            } else if (e.key === 'ArrowDown') {
                player2.dy = 6;
            }
        }
    } else if (gameState === 'paused') {
        if (e.key === 'p' || e.key === 'P') {
            gameState = 'playing';
        }
    }
});

document.addEventListener('keyup', (e) => {
    if (gameMode === '2p') {
        if (e.key === 'w' || e.key === 'W' || e.key === 's' || e.key === 'S') {
            player1.dy = 0;
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            player2.dy = 0;
        }
    }
});


// Collision detection
function collision(b, p) {
    b.top = b.y - b.radius;
    b.bottom = b.y + b.radius;
    b.left = b.x - b.radius;
    b.right = b.x + b.radius;

    p.top = p.y;
    p.bottom = p.y + p.height;
    p.left = p.x;
    p.right = p.x + p.width;

    return b.right > p.left && b.bottom > p.top && b.left < p.right && b.top < p.bottom;
}

// Reset ball
function resetBall() {
    playSound('score');
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.speed = 5;
    ball.velocityX = -ball.velocityX;
}

// Update function
function update() {
    if (gameState !== 'playing') return;

    // Move the ball
    ball.x += ball.velocityX;
    ball.y += ball.velocityY;

    // 2 Player mode logic
    if (gameMode === '2p') {
        player1.y += player1.dy;
        player2.y += player2.dy;

        if (player1.y < 0) player1.y = 0;
        if (player1.y + player1.height > canvas.height) player1.y = canvas.height - player1.height;
        if (player2.y < 0) player2.y = 0;
        if (player2.y + player2.height > canvas.height) player2.y = canvas.height - player2.height;
    } else {
        // Computer AI
        player2.y += (ball.y - (player2.y + player2.height / 2)) * computerLevel;
    }


    // Ball collision with top and bottom walls
    if (ball.y + ball.radius > canvas.height || ball.y - ball.radius < 0) {
        playSound('wall');
        ball.velocityY = -ball.velocityY;
    }

    let p = (ball.x < canvas.width / 2) ? player1 : player2;

    if (collision(ball, p)) {
        playSound('paddle');
        let collidePoint = (ball.y - (p.y + p.height / 2));
        collidePoint = collidePoint / (p.height / 2);

        let angleRad = (Math.PI / 4) * collidePoint;

        let direction = (ball.x < canvas.width / 2) ? 1 : -1;

        ball.velocityX = direction * ball.speed * Math.cos(angleRad);
        ball.velocityY = ball.speed * Math.sin(angleRad);

        ball.speed += 0.1;
    }

    // Update score
    if (ball.x - ball.radius < 0) {
        player2.score++;
        if (player2.score > highScore) {
            highScore = player2.score;
            localStorage.setItem('pingPongHighScore', highScore);
        }
        playSound('score');
        cheerCharacters();
        resetBall();
    } else if (ball.x + ball.radius > canvas.width) {
        player1.score++;
        if (player1.score > highScore) {
            highScore = player1.score;
            localStorage.setItem('pingPongHighScore', highScore);
        }
        playSound('score');
        cheerCharacters();
        resetBall();
    }
}

// Render function
function render() {
    // Clear the canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw the net
    drawNet();

    // Draw the scores
    drawText(player1.score, canvas.width / 4, canvas.height / 5, 'white');
    drawText(player2.score, 3 * canvas.width / 4, canvas.height / 5, 'white');
    drawText("High Score: " + highScore, canvas.width / 2 - 120, canvas.height - 20, 'white', '30px');


    // Draw the paddles
    drawRect(player1.x, player1.y, player1.width, player1.height, player1.color);
    drawRect(player2.x, player2.y, player2.width, player2.height, player2.color);

    // Draw the ball
    drawCircle(ball.x, ball.y, ball.radius, ball.color);

    if (gameState === 'paused') {
        drawText('Paused', canvas.width / 2 - 100, canvas.height / 2, 'white');
    }
}

// Game loop
function game() {
    update();
    render();
    requestAnimationFrame(game);
}


// Event Listeners
startButton.addEventListener('click', () => {
    gameState = 'playing';
    menu.style.display = 'none';
    gameContainer.classList.add('active');
    canvas.style.display = 'block';
    player1.score = 0;
    player2.score = 0;
    resetBall();
});

// Function to make characters cheer when someone scores
function cheerCharacters() {
    const characters = document.querySelectorAll('.character');
    characters.forEach(character => {
        character.classList.add('cheering');
        setTimeout(() => {
            character.classList.remove('cheering');
        }, 800);
    });
}

difficultySelect.addEventListener('change', (e) => {
    difficulty = e.target.value;
    if (difficulty === 'easy') {
        computerLevel = 0.05;
    } else if (difficulty === 'medium') {
        computerLevel = 0.1;
    } else if (difficulty === 'hard') {
        computerLevel = 0.2;
    }
});

gameModeSelect.addEventListener('change', (e) => {
    gameMode = e.target.value;
});


requestAnimationFrame(game);