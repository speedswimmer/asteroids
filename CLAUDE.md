# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Classic Atari Asteroids (1979) clone as an HTML5 Canvas browser game with vector graphics style. No build system or dependencies - pure vanilla JavaScript.

## Running the Game

Open `index.html` directly in a browser. No server required.

## Architecture

**Game Loop** (`game.js`): The `Game` class manages state (START, PLAYING, PAUSED, GAMEOVER), runs the game loop via `requestAnimationFrame`, handles keyboard input, collision detection, scoring, and level progression.

**Entity Classes** (`entities.js`):
- `Ship`: Player ship with physics (velocity, friction, thrust), screen wrap-around, invulnerability blinking after respawn
- `Asteroid`: Three sizes (large→medium→small), irregular polygon vertices generated randomly, `split()` method creates two smaller asteroids on hit
- `Bullet`: Projectiles that expire when leaving screen bounds (no wrap-around)
- `UFO`: Two sizes (large=slow/random shots/200pts, small=fast/aimed shots/1000pts), spawns from screen edges, moves horizontally with vertical wobble
- `UFOBullet`: Yellow projectiles from UFOs, expire when leaving screen (no wrap-around)
- `Explosion`: Particle effect for UFO destruction (yellow-red fading particles)

**Sound** (`sound.js`): `SoundManager` uses Web Audio API to generate retro synthesizer sounds procedurally (oscillators, noise buffers, filters). Initialized on first user interaction to comply with browser autoplay policies. Global `soundManager` instance. Includes UFO sounds: `ufoAppear()`, `ufoShoot()`, `ufoHit()`, `ufoExplosion()`, and `extraLife()`. Also includes background music system.

## Background Music

Procedural retro-synth soundtrack generated with Web Audio API with 4 different tracks that cycle per level:

**Track 1 - Retro Space** (Levels 1, 5, 9...): A minor progression, sawtooth bass, square arpeggio
**Track 2 - Danger Zone** (Levels 2, 6, 10...): E minor, fast tempo, aggressive square bass
**Track 3 - Deep Space** (Levels 3, 7, 11...): C major, slower atmospheric, triangle bass, sine arpeggio
**Track 4 - Final Battle** (Levels 4, 8, 12...): D minor, driving rhythm with snare drums

Music control:
- Starts automatically when game begins
- Changes automatically on level progression via `setMusicTrack(level)`
- Stops on game over or exit
- Toggle with N key via `toggleMusic()`
- Uses `musicGain` master node for clean on/off switching

## Key Game Constants (game.js)

- Canvas: 800x600, dark blue background (#0a1628)
- Initial asteroids per level: 5 (increases by 1 each level)
- Scoring: Asteroid Large=20, Medium=50, Small=100 | UFO Large=200, Small=1000
- Extra life: every 10,000 points
- Ship invulnerability after respawn: 180 frames (3 seconds at 60fps)
- UFO spawn: every 600 frames (10s) with 30% chance, small UFOs more frequent at score >10000
- UFO health: Large=2, Small=1

## Asteroid Physics

Asteroids collide with each other:
- Same size: elastic collision (bounce off)
- Different sizes: smaller asteroid is destroyed and splits

## UFO System

- UFOs spawn from left/right screen edge, move horizontally with vertical wobble
- Large UFO: slower (speed 2), shoots randomly every 90 frames, requires 2 hits to destroy (health system)
- Small UFO: faster (speed 3), aims at player with slight inaccuracy every 60 frames, 1 hit to destroy
- Damaged UFO flickers red for 0.5 seconds after being hit
- UFO explosion triggers particle effect (Explosion class)

## Extra Life System

Extra life awarded every 10,000 points. Tracked via `nextExtraLife` threshold in Game class, managed by `addScore()` method. Plays `extraLife()` sound when awarded.

## Visual Effects

- **Starfield Background**: 100 stars with varying size and brightness, animated twinkle effect using sine wave
- **Level-Based Background Colors**: Background color changes each level (cycles through 8 colors: dark blue, purple, green, brown, magenta, cyan, olive, violet)
- **Level Display**: Current level shown in UI (light blue color)
- **UFO Damage Feedback**: Damaged UFO flickers and turns red for 30 frames

## High Score System

High scores persist via `localStorage` (key: `asteroidsHighScore`). The `Game` class methods `loadHighScore()` and `saveHighScore()` handle persistence. Score is saved on game over and when exiting via ESC.

## Controls

Arrow keys or WASD for movement, Space to fire, P to pause, M to toggle sound, N to toggle music, R to reset high score (from menu), ESC to exit game, Enter to start/restart.
