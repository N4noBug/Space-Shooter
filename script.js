/// // /// //
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menu = document.getElementById('menu');

let game;

const background = new Image();
background.src = "images/background.png";

const playerBulletImage = new Image();
playerBulletImage.src = "images/player.shot.png";

const enemyBulletImage = new Image();
enemyBulletImage.src = "images/enemy.shot.png";

const explosionImage = new Image();
explosionImage.src = "images/explosion.png";

// Player ==================================================

class Player {
    constructor() {
        this.width = 60;
        this.height = 60;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - this.height - 10;
        this.speed = 6;

        this.image = new Image();
        this.image.src = "images/player.png";

        this.hp = 100;
        this.score = 0;
        this.bulletCount = 1;
        this.shootDelay = 400;
    }

    draw() {
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);

        ctx.fillStyle = "red";
        ctx.fillRect(10,10,this.hp*2,20);
        ctx.fillStyle = "white";
        ctx.font = "16px Arial";
        ctx.fillText("HP: " + this.hp, 10, 45);
    }

    move(direction) {
        if (direction === 'left' && this.x > 0) this.x -= this.speed;
        if (direction === 'right' && this.x + this.width < canvas.width) this.x += this.speed;
        if (direction === 'up' && this.y > 0) this.y -= this.speed;
        if (direction === 'down' && this.y + this.height < canvas.height) this.y += this.speed;
    }
}

// Pickup ==================================================

class Pickup {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.type = type;
        this.speed = 2;

        this.image = new Image();

        switch(type) {
            case "mystery": this.image.src = "images/mystery.png"; break;
        }
    }

    update() { this.y += this.speed; }
    draw() { ctx.drawImage(this.image, this.x, this.y, this.width, this.height); }
}

// Bullet ==================================================

class Bullet {
    constructor(x, y, speed) { /* NYTT */
        this.width = 5;
        this.height = 15;
        this.x = x;
        this.y = y;
        this.speed = speed; /* NYTT */
    }

    update() { this.y -= this.speed; }

    draw() {
    ctx.drawImage(playerBulletImage, this.x, this.y, this.width, this.height);
}
}

// Enemy Bullet ==================================================

class EnemyBullet {
    constructor(x, y, speed) { /* NYTT */
        this.width = 5;
        this.height = 15;
        this.x = x;
        this.y = y;
        this.speed = speed; /* NYTT */
    }

    update() { this.y += this.speed; }

    draw() {
    ctx.drawImage(enemyBulletImage, this.x, this.y, this.width, this.height);
}
}

// Enemy ==================================================

class Enemy {
    constructor(speed, isBoss = false) {
        this.width = isBoss ? 150 : 50;
        this.height = isBoss ? 150 : 50;
        this.x = Math.random() * (canvas.width - this.width);
        this.y = -this.height;
        this.speed = speed;
        this.isBoss = isBoss;
        this.hp = hp; // hp kommer bestämmas av svårighet

        this.image = new Image();
        this.image.src = isBoss ? "images/boss.png" : "images/enemy.png";
    }

    update() {
        this.y += this.speed;
    }

    draw() {
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    }
}

// Game ==================================================

class Game {

    constructor(difficulty) {

        this.player = new Player();

        this.bullets = [];
        this.enemies = [];
        this.pickups = [];

        this.enemyBullets = [];

        this.formationDirection = 1;
        this.formationSpeed = 3;

        this.enemySpeed = 0.1;
        this.spawnRate = 2000;

        this.playerBulletSpeed = 10; /* NYTT */
        this.enemyBulletSpeed = 3; /* NYTT */

        this.mysteryChance = 1/3; /* NYTT */

        this.gameOver = false;

        this.lastShot = 0;

        this.enemyHp = 3; // easy som default

        if (difficulty === "medium") {

            this.enemySpeed = 0.3;
            this.spawnRate = 1500;
            this.enemyHp = 5;

            this.player.speed = 7;
            this.playerBulletSpeed = 5;
            this.enemyBulletSpeed = 4;
            this.formationSpeed = 2;

            this.mysteryChance = 1/6; /* NYTT */
        }

        if (difficulty === "hard") {

            this.enemySpeed = 0.5;
            this.spawnRate = 1000;
            this.enemyHp = 7;

            this.player.speed = 7;
            this.playerBulletSpeed = 8;
            this.enemyBulletSpeed = 5;
            this.formationSpeed = 3;

            this.mysteryChance = 1/9; /* NYTT */
        }

        this.spawnEnemies();
    }

    spawnEnemies() {

        this.enemyInterval = setInterval(() => {

            if (this.enemies.length === 0 && !this.gameOver) {

                let count = 5 + Math.floor(Math.random() * 6);

                let startX = 100;
                let startY = 80;

                for (let i = 0; i < count; i++) {

                    let enemy = new Enemy(this.enemySpeed, this.enemyHp, false);

                    enemy.x = startX + i * 70;
                    enemy.y = startY;

                    this.enemies.push(enemy);

                }

            }

        }, this.spawnRate);
    }

    update() {

        if (this.gameOver) return;

        this.bullets.forEach(b => b.update());
        this.enemies.forEach(e => e.update());
        this.enemyBullets.forEach(b => b.update());
        this.pickups.forEach(p => p.update());

        this.bullets = this.bullets.filter(b => b.y + b.height > 0);
        this.enemyBullets = this.enemyBullets.filter(b => b.y < canvas.height);

        let hitEdge = false;

        this.enemies.forEach((enemy,eIndex)=>{

            enemy.x += this.formationSpeed * this.formationDirection;

            if (enemy.x <= 0 || enemy.x + enemy.width >= canvas.width) {
                hitEdge = true;
            }

            if (enemy.y > canvas.height) {

                this.player.hp -= 10;
                this.enemies.splice(eIndex,1);

                if (this.player.hp <= 0) this.endGame(false);
            }

            else if (Math.random() < 0.01) {

                this.enemyBullets.push(
                    new EnemyBullet(
                        enemy.x + enemy.width/2 - 2,
                        enemy.y + enemy.height,
                        this.enemyBulletSpeed /* NYTT */
                    )
                );
            }

        });

        if (hitEdge) this.formationDirection *= -1;

        // enemy bullets hit player

        this.enemyBullets.forEach((bullet,bIndex)=>{

            if(
                bullet.x < this.player.x + this.player.width &&
                bullet.x + bullet.width > this.player.x &&
                bullet.y < this.player.y + this.player.height &&
                bullet.y + bullet.height > this.player.y
            ){

                this.player.hp -= 10;
                this.enemyBullets.splice(bIndex,1);

                if (this.player.hp <= 0) this.endGame(false);
            }

        });

        // player bullets hit enemy

        this.enemies.forEach((enemy,eIndex)=>{

            this.bullets.forEach((bullet,bIndex)=>{

                if(
                    bullet.x < enemy.x + enemy.width &&
                    bullet.x + bullet.width > enemy.x &&
                    bullet.y < enemy.y + enemy.height &&
                    bullet.y + bullet.height > enemy.y
                ){

                    this.bullets.splice(bIndex,1);
                    this.enemies.splice(eIndex,1);

                    this.player.score += 10;

                    /* NYTT mystery spawn system */

                    if (Math.random() < this.mysteryChance) {

                        this.pickups.push(
                            new Pickup(enemy.x,enemy.y,"mystery")
                        );

                    }

                }

            });

        });

        // pickups

        this.pickups.forEach((pickup,pIndex)=>{

            if(
                pickup.x < this.player.x + this.player.width &&
                pickup.x + pickup.width > this.player.x &&
                pickup.y < this.player.y + this.player.height &&
                pickup.y + pickup.height > this.player.y
            ){

                if (pickup.type === "mystery") {

                    let r = Math.random();

                    /* NYTT bättre mystery bonus */

                    if (r < 0.35) this.player.bulletCount += 1;
                    else if (r < 0.65) this.player.shootDelay = Math.max(100,this.player.shootDelay - 50);
                    else if (r < 0.90) this.player.speed += 0.5;
                    else this.player.hp -= 10;

                }

                this.pickups.splice(pIndex,1);
            }

        });

    }

    draw() {

        ctx.drawImage(background,0,0,canvas.width,canvas.height);

        this.player.draw();

        this.bullets.forEach(b=>b.draw());
        this.enemies.forEach(e=>e.draw());
        this.enemyBullets.forEach(b=>b.draw());
        this.pickups.forEach(p=>p.draw());

    }

    endGame(win) {

        this.gameOver = true;

        clearInterval(this.enemyInterval);

        ctx.fillStyle = "white";
        ctx.font = "40px Arial";

        ctx.fillText(win ? "You won!" : "Game Over", canvas.width/2 - 100, canvas.height/2);

    }

}

// Controls ===================================================

let keys = {};

window.addEventListener("keydown",(e)=>{

    keys[e.key] = true;

    if (e.key === " " && game && !game.gameOver) {

        let now = Date.now();

        if (now - game.lastShot > game.player.shootDelay) {

            for (let i = 0; i < game.player.bulletCount; i++) {

                let offset = (i - Math.floor(game.player.bulletCount / 2)) * 10;

                game.bullets.push(
                    new Bullet(
                        game.player.x + game.player.width/2 -2 + offset,
                        game.player.y,
                        game.playerBulletSpeed /* NYTT */
                    )
                );
            }

            game.lastShot = now;
        }
    }
});

document.addEventListener("keyup",(e)=>{
    keys[e.key] = false;
});

// Game loop ===================================================

function gameLoop(){

    if(!game.gameOver){

        if(keys["ArrowLeft"]) game.player.move("left");
        if(keys["ArrowRight"]) game.player.move("right");
        if(keys["ArrowUp"]) game.player.move("up");
        if(keys["ArrowDown"]) game.player.move("down");

        game.update();
        game.draw();

        requestAnimationFrame(gameLoop);
    }
}

// Start ===================================================

document.querySelectorAll(".difficulty-card").forEach(card=>{

    card.addEventListener("click",()=>{

        const difficulty = card.getAttribute("data-difficulty");

        menu.style.display = "none";
        canvas.style.display = "block";

        game = new Game(difficulty);

        gameLoop();
    });

});