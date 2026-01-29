// Sound Manager using Web Audio API
class SoundManager {
    constructor() {
        this.audioContext = null;
        this.enabled = true;
        this.initialized = false;
        this.musicEnabled = true;
        this.musicPlaying = false;
        this.musicNodes = null;
    }

    init() {
        if (this.initialized) return;
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported');
            this.enabled = false;
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (this.musicEnabled && !this.musicPlaying) {
            this.startMusic();
        } else if (!this.musicEnabled && this.musicPlaying) {
            this.stopMusic();
        }
        return this.musicEnabled;
    }

    startMusic() {
        if (!this.audioContext || this.musicPlaying) return;

        this.musicPlaying = true;

        // Create master gain for music
        this.musicGain = this.audioContext.createGain();
        this.musicGain.gain.setValueAtTime(0.25, this.audioContext.currentTime);
        this.musicGain.connect(this.audioContext.destination);

        // Start the music loop
        this.playMusicLoop();
    }

    playMusicLoop() {
        if (!this.musicPlaying || !this.audioContext) return;

        const now = this.audioContext.currentTime;
        const beatDuration = 0.2; // 300 BPM feel
        const loopLength = 16; // 16 beats per loop

        // Bass notes (low synth)
        const bassPattern = [
            { beat: 0, freq: 55, dur: 2 },    // A1
            { beat: 2, freq: 55, dur: 2 },    // A1
            { beat: 4, freq: 73.42, dur: 2 }, // D2
            { beat: 6, freq: 73.42, dur: 2 }, // D2
            { beat: 8, freq: 65.41, dur: 2 }, // C2
            { beat: 10, freq: 65.41, dur: 2 },// C2
            { beat: 12, freq: 82.41, dur: 2 },// E2
            { beat: 14, freq: 82.41, dur: 2 } // E2
        ];

        bassPattern.forEach(note => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();

            osc.type = 'sawtooth';
            osc.frequency.value = note.freq;

            const startTime = now + note.beat * beatDuration;
            const endTime = startTime + note.dur * beatDuration;

            gain.gain.setValueAtTime(0.001, startTime);
            gain.gain.exponentialRampToValueAtTime(0.5, startTime + 0.05);
            gain.gain.setValueAtTime(0.3, endTime - 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, endTime);

            osc.connect(gain);
            gain.connect(this.musicGain);

            osc.start(startTime);
            osc.stop(endTime);
        });

        // Arpeggio (high synth)
        const arpNotes = [220, 277.18, 329.63, 440, 329.63, 277.18, 220, 164.81,
                         220, 261.63, 329.63, 392, 329.63, 261.63, 220, 164.81];

        arpNotes.forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();

            osc.type = 'square';
            osc.frequency.value = freq;

            const startTime = now + i * beatDuration;

            gain.gain.setValueAtTime(0.001, startTime);
            gain.gain.exponentialRampToValueAtTime(0.12, startTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + beatDuration * 0.8);

            osc.connect(gain);
            gain.connect(this.musicGain);

            osc.start(startTime);
            osc.stop(startTime + beatDuration);
        });

        // Kick drum
        [0, 4, 8, 12].forEach(beat => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();

            osc.type = 'sine';
            const startTime = now + beat * beatDuration;

            osc.frequency.setValueAtTime(150, startTime);
            osc.frequency.exponentialRampToValueAtTime(40, startTime + 0.1);

            gain.gain.setValueAtTime(0.5, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.15);

            osc.connect(gain);
            gain.connect(this.musicGain);

            osc.start(startTime);
            osc.stop(startTime + 0.15);
        });

        // Hi-hat
        [2, 6, 10, 14].forEach(beat => {
            const bufferSize = this.audioContext.sampleRate * 0.05;
            const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
            const data = buffer.getChannelData(0);
            for (let j = 0; j < bufferSize; j++) {
                data[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / bufferSize, 3);
            }

            const noise = this.audioContext.createBufferSource();
            noise.buffer = buffer;

            const gain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 8000;

            const startTime = now + beat * beatDuration;
            gain.gain.setValueAtTime(0.15, startTime);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.musicGain);

            noise.start(startTime);
        });

        // Schedule next loop
        const loopDuration = loopLength * beatDuration * 1000;
        this.musicTimeout = setTimeout(() => {
            this.playMusicLoop();
        }, loopDuration - 100);
    }

    stopMusic() {
        this.musicPlaying = false;
        if (this.musicTimeout) {
            clearTimeout(this.musicTimeout);
            this.musicTimeout = null;
        }
        // Disconnect master gain to silence all playing nodes
        if (this.musicGain) {
            this.musicGain.disconnect();
            this.musicGain = null;
        }
    }

    // Laser shot sound
    shoot() {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(880, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(220, this.audioContext.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.1);
    }

    // Asteroid explosion - different pitch based on size
    explosion(size) {
        if (!this.enabled || !this.audioContext) return;

        const duration = size === 'large' ? 0.4 : size === 'medium' ? 0.3 : 0.2;
        const frequency = size === 'large' ? 60 : size === 'medium' ? 80 : 100;

        // Noise-based explosion
        const bufferSize = this.audioContext.sampleRate * duration;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
        }

        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;

        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(frequency * 4, this.audioContext.currentTime);
        filter.frequency.exponentialRampToValueAtTime(frequency, this.audioContext.currentTime + duration);

        const gainNode = this.audioContext.createGain();
        gainNode.gain.setValueAtTime(0.4, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        noise.start(this.audioContext.currentTime);
    }

    // Ship thrust sound
    startThrust() {
        if (!this.enabled || !this.audioContext || this.thrustNode) return;

        this.thrustNode = this.audioContext.createOscillator();
        this.thrustGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        this.thrustNode.type = 'sawtooth';
        this.thrustNode.frequency.setValueAtTime(30, this.audioContext.currentTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(100, this.audioContext.currentTime);

        this.thrustGain.gain.setValueAtTime(0.15, this.audioContext.currentTime);

        this.thrustNode.connect(filter);
        filter.connect(this.thrustGain);
        this.thrustGain.connect(this.audioContext.destination);

        this.thrustNode.start();
    }

    stopThrust() {
        if (this.thrustNode) {
            this.thrustNode.stop();
            this.thrustNode.disconnect();
            this.thrustNode = null;
            this.thrustGain = null;
        }
    }

    // Ship destroyed sound
    shipExplosion() {
        if (!this.enabled || !this.audioContext) return;

        const duration = 0.8;

        // Low rumble
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(30, this.audioContext.currentTime + duration);

        gainNode.gain.setValueAtTime(0.4, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);

        // Add noise
        const bufferSize = this.audioContext.sampleRate * duration;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 3);
        }

        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;

        const noiseGain = this.audioContext.createGain();
        noiseGain.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        noise.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noise.start(this.audioContext.currentTime);
    }

    // Hyperspace warp sound
    hyperspace() {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(2000, this.audioContext.currentTime + 0.15);
        oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.3);

        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.3);
    }

    // Extra life sound
    extraLife() {
        if (!this.enabled || !this.audioContext) return;

        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

        notes.forEach((freq, i) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);

            gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime + i * 0.1);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + i * 0.1 + 0.15);

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.start(this.audioContext.currentTime + i * 0.1);
            oscillator.stop(this.audioContext.currentTime + i * 0.1 + 0.15);
        });
    }

    // Game over sound
    gameOver() {
        if (!this.enabled || !this.audioContext) return;

        const notes = [392, 349.23, 329.63, 261.63]; // G4, F4, E4, C4

        notes.forEach((freq, i) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);

            gainNode.gain.setValueAtTime(0.25, this.audioContext.currentTime + i * 0.2);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + i * 0.2 + 0.25);

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.start(this.audioContext.currentTime + i * 0.2);
            oscillator.stop(this.audioContext.currentTime + i * 0.2 + 0.25);
        });
    }

    // Start game sound
    startGame() {
        if (!this.enabled || !this.audioContext) return;

        const notes = [261.63, 329.63, 392, 523.25]; // C4, E4, G4, C5

        notes.forEach((freq, i) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);

            gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime + i * 0.08);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + i * 0.08 + 0.1);

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.start(this.audioContext.currentTime + i * 0.08);
            oscillator.stop(this.audioContext.currentTime + i * 0.08 + 0.1);
        });
    }

    // UFO appearance sound
    ufoAppear() {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
        oscillator.frequency.linearRampToValueAtTime(400, this.audioContext.currentTime + 0.1);
        oscillator.frequency.linearRampToValueAtTime(200, this.audioContext.currentTime + 0.2);

        gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.3);
    }

    // UFO shoot sound
    ufoShoot() {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(600, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(300, this.audioContext.currentTime + 0.08);

        gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.08);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.08);
    }

    // UFO hit sound (when hit but not destroyed)
    ufoHit() {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(150, this.audioContext.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.25, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.1);
    }

    // UFO explosion sound
    ufoExplosion() {
        if (!this.enabled || !this.audioContext) return;

        const duration = 0.5;

        // High-pitched explosion
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50, this.audioContext.currentTime + duration);

        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);

        // Noise burst
        const bufferSize = this.audioContext.sampleRate * duration;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
        }

        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;

        const noiseGain = this.audioContext.createGain();
        noiseGain.gain.setValueAtTime(0.25, this.audioContext.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        noise.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noise.start(this.audioContext.currentTime);
    }
}

// Global sound manager instance
const soundManager = new SoundManager();
