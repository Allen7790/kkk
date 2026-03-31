window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = 1000;
    canvas.height = 500;

    // --- Game Constants ---
    const gravity = 0.7;
    const BPM = 120; // Beats per minute
    const BEAT_INTERVAL = 60000 / BPM; // Time in ms between beats
    const RHYTHM_WINDOW = 75; // ms before/after beat for bonus

    // --- Game State ---
    let keys = {
        a: { pressed: false },
        d: { pressed: false },
        w: { pressed: false },
        s: { pressed: false },
        arrowLeft: { pressed: false },
        arrowRight: { pressed: false },
        arrowUp: { pressed: false },
        arrowDown: { pressed: false }
    };
    let gameTimer = 99;
    let gameOver = false;
    let lastBeatTime = 0;
    let isBeatWindow = false;

    // --- UI Elements ---
    const player1HealthBar = document.querySelector('.player-info.p1 .health-bar');
    const player2HealthBar = document.querySelector('.player-info.p2 .health-bar');
    const timerDisplay = document.getElementById('timer-container');
    const messageDisplay = document.getElementById('message-display');
    const rhythmBeat = document.getElementById('rhythm-beat');

    // --- Player Class ---
    class Player {
        constructor({ position, velocity, color, playerNum }) {
            this.position = position;
            this.velocity = velocity;
            this.width = 50;
            this.height = 150;
            this.color = color;
            this.playerNum = playerNum;
            this.health = 100;
            this.isAttacking = false;
            this.isBlocking = false;
            this.attackBox = {
                position: { x: 0, y: 0 },
                width: 100,
                height: 50
            };
            this.attackCooldown = false;
        }

        draw() {
            ctx.fillStyle = this.color;
            if (this.isBlocking) {
                ctx.fillStyle = 'grey'; // Change color when blocking
            }
            ctx.fillRect(this.position.x, this.position.y, this.width, this.height);

            // Draw Attack Box for debugging
            // if (this.isAttacking) {
            //     ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
            //     ctx.fillRect(this.attackBox.position.x, this.attackBox.position.y, this.attackBox.width, this.attackBox.height);
            // }
        }

        update() {
            this.draw();

            this.position.x += this.velocity.x;
            this.position.y += this.velocity.y;

            // Gravity
            if (this.position.y + this.height + this.velocity.y >= canvas.height) {
                this.velocity.y = 0;
                this.position.y = canvas.height - this.height; // Snap to ground
            } else {
                this.velocity.y += gravity;
            }

            // Wall collision
            if (this.position.x < 0) this.position.x = 0;
            if (this.position.x + this.width > canvas.width) this.position.x = canvas.width - this.width;
        }

        attack() {
            if (this.attackCooldown || this.isBlocking) return;

            this.isAttacking = true;
            this.attackCooldown = true;

            // Determine attack box position based on player direction
            if (this.playerNum === 1) {
                this.attackBox.position.x = this.position.x + this.width;
                this.attackBox.position.y = this.position.y + 50;
            } else {
                this.attackBox.position.x = this.position.x - this.attackBox.width;
                this.attackBox.position.y = this.position.y + 50;
            }

            setTimeout(() => {
                this.isAttacking = false;
            }, 150); // Attack duration

            setTimeout(() => {
                this.attackCooldown = false;
            }, 500); // Cooldown between attacks
        }

        takeDamage(damage) {
            if (this.isBlocking && isBeatWindow) {
                // Perfect block, no damage
                console.log(`Player ${this.playerNum} Perfect Block!`);
                return;
            }
            if (this.isBlocking) {
                this.health -= damage / 4; // Regular block reduces damage
            } else {
                this.health -= damage;
            }

            if (this.health < 0) this.health = 0;

            // Update health bar
            if (this.playerNum === 1) {
                player1HealthBar.style.width = this.health + '%';
            } else {
                player2HealthBar.style.width = this.health + '%';
            }
        }
    }

    // --- Create Players ---
    const player1 = new Player({
        position: { x: 200, y: 100 },
        velocity: { x: 0, y: 0 },
        color: '#d9534f',
        playerNum: 1
    });

    const player2 = new Player({
        position: { x: 750, y: 100 },
        velocity: { x: 0, y: 0 },
        color: '#5bc0de',
        playerNum: 2
    });

    // --- Game Loop ---
    function animate(currentTime) {
        if (gameOver) return;
        window.requestAnimationFrame(animate);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Update Rhythm System
        if (currentTime - lastBeatTime > BEAT_INTERVAL) {
            lastBeatTime = currentTime;
        }
        const timeToNextBeat = Math.abs(currentTime - lastBeatTime);
        isBeatWindow = timeToNextBeat <= RHYTHM_WINDOW || (BEAT_INTERVAL - timeToNextBeat) <= RHYTHM_WINDOW;

        rhythmBeat.style.backgroundColor = isBeatWindow ? '#33ff33' : '#ffc107';


        // Update Players
        player1.update();
        player2.update();

        // Reset velocities
        player1.velocity.x = 0;
        player2.velocity.x = 0;

        // Player 1 Movement
        if (!player1.isBlocking) {
            if (keys.a.pressed) player1.velocity.x = -5;
            else if (keys.d.pressed) player1.velocity.x = 5;
        }

        // Player 2 Movement
        if (!player2.isBlocking) {
            if (keys.arrowLeft.pressed) player2.velocity.x = -5;
            else if (keys.arrowRight.pressed) player2.velocity.x = 5;
        }

        // Collision Detection
        // Player 1 attacks Player 2
        if (player1.isAttacking &&
            player1.attackBox.position.x < player2.position.x + player2.width &&
            player1.attackBox.position.x + player1.attackBox.width > player2.position.x &&
            player1.attackBox.position.y < player2.position.y + player2.height &&
            player1.attackBox.position.y + player1.attackBox.height > player2.position.y) {
            
            let damage = isBeatWindow ? 20 : 10; // Rhythm bonus!
            console.log(`Player 1 hits! Damage: ${damage}`);
            player2.takeDamage(damage);
            player1.isAttacking = false; // Prevent multi-hits
        }

        // Player 2 attacks Player 1
        if (player2.isAttacking &&
            player2.attackBox.position.x < player1.position.x + player1.width &&
            player2.attackBox.position.x + player2.attackBox.width > player1.position.x &&
            player2.attackBox.position.y < player1.position.y + player1.height &&
            player2.attackBox.position.y + player2.attackBox.height > player1.position.y) {

            let damage = isBeatWindow ? 20 : 10; // Rhythm bonus!
            console.log(`Player 2 hits! Damage: ${damage}`);
            player1.takeDamage(damage);
            player2.isAttacking = false; // Prevent multi-hits
        }

        // Check for game over
        if (player1.health <= 0 || player2.health <= 0) {
            endGame();
        }
    }

    // --- Helper Functions ---
    function decreaseTimer() {
        if (gameTimer > 0) {
            setTimeout(decreaseTimer, 1000);
            gameTimer--;
            timerDisplay.textContent = gameTimer;
        } else {
            endGame();
        }
    }

    function endGame() {
        gameOver = true;
        messageDisplay.style.display = 'block';
        if (player1.health > player2.health) {
            messageDisplay.textContent = 'Player 1 Wins!';
        } else if (player2.health > player1.health) {
            messageDisplay.textContent = 'Player 2 Wins!';
        } else {
            messageDisplay.textContent = 'Tie!';
        }
    }

    // --- Event Listeners ---
    window.addEventListener('keydown', (event) => {
        if (gameOver) return;
        switch (event.key) {
            // Player 1
            case 'd': keys.d.pressed = true; break;
            case 'a': keys.a.pressed = true; break;
            case 'w': if (player1.velocity.y === 0) player1.velocity.y = -20; break;
            case 's': player1.isBlocking = true; break;
            case 'g': player1.attack(); break;

            // Player 2
            case 'ArrowRight': keys.arrowRight.pressed = true; break;
            case 'ArrowLeft': keys.arrowLeft.pressed = true; break;
            case 'ArrowUp': if (player2.velocity.y === 0) player2.velocity.y = -20; break;
            case 'ArrowDown': player2.isBlocking = true; break;
            case 'l': player2.attack(); break;
        }
    });

    window.addEventListener('keyup', (event) => {
        switch (event.key) {
            // Player 1
            case 'd': keys.d.pressed = false; break;
            case 'a': keys.a.pressed = false; break;
            case 's': player1.isBlocking = false; break;

            // Player 2
            case 'ArrowRight': keys.arrowRight.pressed = false; break;
            case 'ArrowLeft': keys.arrowLeft.pressed = false; break;
            case 'ArrowDown': player2.isBlocking = false; break;
        }
    });

    // --- Start Game ---
    function init() {
        player1.health = 100;
        player2.health = 100;
        player1.position = { x: 200, y: 100 };
        player2.position = { x: 750, y: 100 };
        player1HealthBar.style.width = '100%';
        player2HealthBar.style.width = '100%';
        gameTimer = 99;
        timerDisplay.textContent = gameTimer;
        gameOver = false;
        messageDisplay.style.display = 'none';
        
        decreaseTimer();
        animate(0);
    }

    init();
});
