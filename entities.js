// Ship class
class Ship {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.angle = -Math.PI / 2; // Pointing up
        this.rotation = 0;
        this.thrusting = false;
        this.thrustPower = 0.1;
        this.velocityX = 0;
        this.velocityY = 0;
        this.friction = 0.99;
        this.invulnerable = false;
        this.invulnerableTime = 0;
        this.blinkTime = 0;
        this.visible = true;
    }

    update(canvasWidth, canvasHeight) {
        // Rotate
        this.angle += this.rotation;

        // Thrust
        if (this.thrusting) {
            this.velocityX += Math.cos(this.angle) * this.thrustPower;
            this.velocityY += Math.sin(this.angle) * this.thrustPower;
        }

        // Apply friction
        this.velocityX *= this.friction;
        this.velocityY *= this.friction;

        // Move
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Wrap around screen
        if (this.x < 0) this.x = canvasWidth;
        if (this.x > canvasWidth) this.x = 0;
        if (this.y < 0) this.y = canvasHeight;
        if (this.y > canvasHeight) this.y = 0;

        // Handle invulnerability
        if (this.invulnerable) {
            this.invulnerableTime--;
            this.blinkTime++;
            if (this.blinkTime % 10 < 5) {
                this.visible = true;
            } else {
                this.visible = false;
            }
            if (this.invulnerableTime <= 0) {
                this.invulnerable = false;
                this.visible = true;
            }
        }
    }

    render(ctx) {
        if (!this.visible) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + Math.PI / 2);

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();

        // Ship triangle
        ctx.moveTo(0, -this.radius);
        ctx.lineTo(-this.radius * 0.7, this.radius * 0.7);
        ctx.lineTo(0, this.radius * 0.4);
        ctx.lineTo(this.radius * 0.7, this.radius * 0.7);
        ctx.closePath();
        ctx.stroke();

        // Thrust flame
        if (this.thrusting) {
            ctx.beginPath();
            ctx.moveTo(-this.radius * 0.3, this.radius * 0.5);
            ctx.lineTo(0, this.radius + Math.random() * 10);
            ctx.lineTo(this.radius * 0.3, this.radius * 0.5);
            ctx.strokeStyle = '#ff0';
            ctx.stroke();
        }

        ctx.restore();
    }

    hyperspace(canvasWidth, canvasHeight) {
        this.x = Math.random() * canvasWidth;
        this.y = Math.random() * canvasHeight;
        this.velocityX = 0;
        this.velocityY = 0;
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.angle = -Math.PI / 2;
        this.velocityX = 0;
        this.velocityY = 0;
        this.invulnerable = true;
        this.invulnerableTime = 180; // 3 seconds at 60fps
        this.visible = true;
    }
}

// Asteroid class
class Asteroid {
    constructor(x, y, size) {
        this.x = x;
        this.y = y;
        this.size = size; // 'large', 'medium', 'small'

        // Set radius based on size
        switch (size) {
            case 'large':
                this.radius = 50;
                this.points = 20;
                break;
            case 'medium':
                this.radius = 25;
                this.points = 50;
                break;
            case 'small':
                this.radius = 12;
                this.points = 100;
                break;
        }

        // Random velocity
        const speed = (4 - this.radius / 20) * 0.5 + 0.5;
        const angle = Math.random() * Math.PI * 2;
        this.velocityX = Math.cos(angle) * speed;
        this.velocityY = Math.sin(angle) * speed;

        // Random rotation
        this.rotationSpeed = (Math.random() - 0.5) * 0.02;
        this.angle = Math.random() * Math.PI * 2;

        // Generate random vertices for irregular shape
        this.vertices = [];
        const numVertices = 8 + Math.floor(Math.random() * 5);
        for (let i = 0; i < numVertices; i++) {
            const vertexAngle = (i / numVertices) * Math.PI * 2;
            const variance = 0.7 + Math.random() * 0.6;
            this.vertices.push({
                angle: vertexAngle,
                distance: this.radius * variance
            });
        }
    }

    update(canvasWidth, canvasHeight) {
        // Rotate
        this.angle += this.rotationSpeed;

        // Move
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Wrap around screen
        if (this.x < -this.radius) this.x = canvasWidth + this.radius;
        if (this.x > canvasWidth + this.radius) this.x = -this.radius;
        if (this.y < -this.radius) this.y = canvasHeight + this.radius;
        if (this.y > canvasHeight + this.radius) this.y = -this.radius;
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Draw main asteroid shape path
        const drawShape = () => {
            ctx.beginPath();
            for (let i = 0; i < this.vertices.length; i++) {
                const vertex = this.vertices[i];
                const x = Math.cos(vertex.angle) * vertex.distance;
                const y = Math.sin(vertex.angle) * vertex.distance;
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.closePath();
        };

        // Base gradient - darker, more rocky colors
        const gradient = ctx.createRadialGradient(
            -this.radius * 0.3, -this.radius * 0.3, 0,
            0, 0, this.radius
        );
        gradient.addColorStop(0, '#7a7a7a');
        gradient.addColorStop(0.4, '#5a5a5a');
        gradient.addColorStop(0.8, '#3a3a3a');
        gradient.addColorStop(1, '#2a2a2a');

        drawShape();
        ctx.fillStyle = gradient;
        ctx.fill();

        // Add inner facets for 3D rock appearance
        ctx.save();
        ctx.clip();

        // Draw angular shadow facets
        for (let i = 0; i < this.vertices.length; i++) {
            const v1 = this.vertices[i];
            const v2 = this.vertices[(i + 1) % this.vertices.length];

            const x1 = Math.cos(v1.angle) * v1.distance * 0.7;
            const y1 = Math.sin(v1.angle) * v1.distance * 0.7;
            const x2 = Math.cos(v2.angle) * v2.distance * 0.7;
            const y2 = Math.sin(v2.angle) * v2.distance * 0.7;

            // Alternating light and dark facets
            if (i % 2 === 0) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
            } else {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            }

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.closePath();
            ctx.fill();
        }

        // Draw cracks/fissures
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            const startVertex = this.vertices[i * 3 % this.vertices.length];
            const midX = Math.cos(startVertex.angle) * startVertex.distance * 0.3;
            const midY = Math.sin(startVertex.angle) * startVertex.distance * 0.3;
            const endX = Math.cos(startVertex.angle + 0.5) * this.radius * 0.5;
            const endY = Math.sin(startVertex.angle + 0.5) * this.radius * 0.5;

            ctx.beginPath();
            ctx.moveTo(midX, midY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
        }

        ctx.restore();

        // Draw outline with slight highlight on top-left
        drawShape();
        ctx.strokeStyle = '#666';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Subtle highlight edge
        ctx.strokeStyle = 'rgba(150, 150, 150, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < Math.floor(this.vertices.length / 3); i++) {
            const vertex = this.vertices[i];
            const x = Math.cos(vertex.angle) * vertex.distance;
            const y = Math.sin(vertex.angle) * vertex.distance;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        ctx.restore();
    }

    split() {
        const newAsteroids = [];
        let newSize;

        if (this.size === 'large') {
            newSize = 'medium';
        } else if (this.size === 'medium') {
            newSize = 'small';
        } else {
            return newAsteroids; // Small asteroids don't split
        }

        // Create two new asteroids
        for (let i = 0; i < 2; i++) {
            const asteroid = new Asteroid(this.x, this.y, newSize);
            // Give them slightly different velocities
            asteroid.velocityX = this.velocityX + (Math.random() - 0.5) * 2;
            asteroid.velocityY = this.velocityY + (Math.random() - 0.5) * 2;
            newAsteroids.push(asteroid);
        }

        return newAsteroids;
    }
}

// Bullet class
class Bullet {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.radius = 2;
        this.speed = 10;
        this.velocityX = Math.cos(angle) * this.speed;
        this.velocityY = Math.sin(angle) * this.speed;
        this.lifespan = 60; // Frames until bullet disappears
    }

    update(canvasWidth, canvasHeight) {
        // Move
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Check if bullet left the screen (no wrap-around)
        if (this.x < 0 || this.x > canvasWidth || this.y < 0 || this.y > canvasHeight) {
            this.lifespan = 0;
        }

        // Decrease lifespan
        this.lifespan--;
    }

    render(ctx) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    isExpired() {
        return this.lifespan <= 0;
    }
}

// UFO class
class UFO {
    constructor(canvasWidth, canvasHeight, size = 'large') {
        this.size = size; // 'large' or 'small'
        this.radius = size === 'large' ? 25 : 15;
        this.points = size === 'large' ? 200 : 1000;

        // Spawn from left or right edge
        const fromLeft = Math.random() < 0.5;
        this.x = fromLeft ? -this.radius : canvasWidth + this.radius;
        this.y = Math.random() * (canvasHeight - 100) + 50;

        // Move horizontally with slight vertical wobble
        this.baseSpeed = size === 'large' ? 2 : 3;
        this.velocityX = fromLeft ? this.baseSpeed : -this.baseSpeed;
        this.velocityY = 0;
        this.directionChangeTimer = 0;
        this.directionChangeInterval = 60; // frames

        this.shootTimer = 0;
        this.shootInterval = size === 'large' ? 90 : 60; // frames between shots

        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
    }

    update() {
        // Change vertical direction periodically
        this.directionChangeTimer++;
        if (this.directionChangeTimer >= this.directionChangeInterval) {
            this.directionChangeTimer = 0;
            this.velocityY = (Math.random() - 0.5) * 2;
        }

        // Move
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Keep within vertical bounds
        if (this.y < this.radius) {
            this.y = this.radius;
            this.velocityY = Math.abs(this.velocityY);
        }
        if (this.y > this.canvasHeight - this.radius) {
            this.y = this.canvasHeight - this.radius;
            this.velocityY = -Math.abs(this.velocityY);
        }

        // Update shoot timer
        this.shootTimer++;
    }

    canShoot() {
        if (this.shootTimer >= this.shootInterval) {
            this.shootTimer = 0;
            return true;
        }
        return false;
    }

    shoot(targetX, targetY) {
        let angle;
        if (this.size === 'large') {
            // Large UFO shoots randomly
            angle = Math.random() * Math.PI * 2;
        } else {
            // Small UFO aims at player with some inaccuracy
            angle = Math.atan2(targetY - this.y, targetX - this.x);
            angle += (Math.random() - 0.5) * 0.3; // slight inaccuracy
        }
        return new UFOBullet(this.x, this.y, angle);
    }

    isOffScreen() {
        return this.x < -this.radius * 2 || this.x > this.canvasWidth + this.radius * 2;
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;

        // Draw classic UFO shape
        const w = this.radius;
        const h = this.radius * 0.5;

        ctx.beginPath();
        // Top dome
        ctx.ellipse(0, -h * 0.3, w * 0.4, h * 0.5, 0, Math.PI, 0);
        ctx.stroke();

        ctx.beginPath();
        // Middle body
        ctx.ellipse(0, 0, w, h * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        // Bottom
        ctx.moveTo(-w * 0.6, h * 0.2);
        ctx.lineTo(-w * 0.3, h * 0.6);
        ctx.lineTo(w * 0.3, h * 0.6);
        ctx.lineTo(w * 0.6, h * 0.2);
        ctx.stroke();

        ctx.restore();
    }
}

// Explosion class (particle effect)
class Explosion {
    constructor(x, y, size = 'medium') {
        this.x = x;
        this.y = y;
        this.particles = [];

        // Number of particles based on size
        const count = size === 'large' ? 20 : size === 'medium' ? 15 : 10;
        const speed = size === 'large' ? 4 : size === 'medium' ? 3 : 2;

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
            const velocity = speed * (0.5 + Math.random() * 0.5);
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity,
                life: 40 + Math.random() * 20,
                maxLife: 60,
                size: 2 + Math.random() * 3
            });
        }
    }

    update() {
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.life--;
        });
        this.particles = this.particles.filter(p => p.life > 0);
    }

    render(ctx) {
        this.particles.forEach(p => {
            const alpha = p.life / p.maxLife;
            // Color transition from yellow to red to dark
            const r = 255;
            const g = Math.floor(255 * (p.life / p.maxLife));
            const b = 0;
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    isFinished() {
        return this.particles.length === 0;
    }
}

// UFO Bullet class
class UFOBullet {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.radius = 3;
        this.speed = 6;
        this.velocityX = Math.cos(angle) * this.speed;
        this.velocityY = Math.sin(angle) * this.speed;
        this.lifespan = 90; // frames
    }

    update(canvasWidth, canvasHeight) {
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Wrap around screen (unlike player bullets)
        if (this.x < 0) this.x = canvasWidth;
        if (this.x > canvasWidth) this.x = 0;
        if (this.y < 0) this.y = canvasHeight;
        if (this.y > canvasHeight) this.y = 0;

        this.lifespan--;
    }

    render(ctx) {
        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    isExpired() {
        return this.lifespan <= 0;
    }
}
