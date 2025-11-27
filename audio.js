// Retro Audio System - Web Audio API for 8-bit sounds
class AudioSystem {
    constructor() {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.masterVolume = 0.3;
    }

    // Helper to create oscillator-based retro sounds
    playTone(frequency, duration, type = 'square', volume = 1.0) {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        gainNode.gain.value = volume * this.masterVolume;
        
        const now = this.audioContext.currentTime;
        oscillator.start(now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);
        oscillator.stop(now + duration);
    }

    // Chicken capture sound
    playChickenCatch() {
        this.playTone(800, 0.1, 'square', 0.3);
        setTimeout(() => this.playTone(1000, 0.1, 'square', 0.3), 100);
    }

    // Deposit chicken in coop
    playDeposit() {
        this.playTone(400, 0.1, 'sine', 0.3);
        setTimeout(() => this.playTone(600, 0.1, 'sine', 0.3), 80);
        setTimeout(() => this.playTone(800, 0.15, 'sine', 0.3), 160);
    }

    // Power-up pickup
    playPowerUpPickup() {
        this.playTone(500, 0.05, 'square', 0.4);
        setTimeout(() => this.playTone(700, 0.05, 'square', 0.4), 50);
        setTimeout(() => this.playTone(900, 0.05, 'square', 0.4), 100);
        setTimeout(() => this.playTone(1200, 0.1, 'square', 0.4), 150);
    }

    // Shotgun fire
    playShoot() {
        const noise = this.audioContext.createBufferSource();
        const buffer = this.audioContext.createBuffer(1, this.audioContext.sampleRate * 0.1, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < data.length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        noise.buffer = buffer;
        const gainNode = this.audioContext.createGain();
        noise.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        gainNode.gain.value = 0.2 * this.masterVolume;
        
        const now = this.audioContext.currentTime;
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        noise.start(now);
    }

    // Wolf growl
    playWolfGrowl() {
        this.playTone(100, 0.3, 'sawtooth', 0.4);
        setTimeout(() => this.playTone(80, 0.2, 'sawtooth', 0.3), 150);
    }

    // Wolf eating chicken
    playWolfEat() {
        this.playTone(200, 0.1, 'sawtooth', 0.3);
        setTimeout(() => this.playTone(150, 0.15, 'sawtooth', 0.3), 100);
    }

    // Wolf death
    playWolfDeath() {
        this.playTone(400, 0.1, 'sawtooth', 0.4);
        setTimeout(() => this.playTone(300, 0.1, 'sawtooth', 0.4), 80);
        setTimeout(() => this.playTone(200, 0.1, 'sawtooth', 0.4), 160);
        setTimeout(() => this.playTone(100, 0.2, 'sawtooth', 0.4), 240);
    }

    // Freeze power-up activation
    playFreeze() {
        this.playTone(1500, 0.2, 'sine', 0.3);
        setTimeout(() => this.playTone(1200, 0.3, 'sine', 0.3), 100);
    }

    // Magnet power-up activation
    playMagnet() {
        for (let i = 0; i < 5; i++) {
            setTimeout(() => this.playTone(600 + i * 100, 0.05, 'triangle', 0.3), i * 50);
        }
    }

    // Flash power-up activation
    playFlash() {
        this.playTone(1000, 0.05, 'square', 0.4);
        setTimeout(() => this.playTone(1500, 0.05, 'square', 0.4), 30);
        setTimeout(() => this.playTone(2000, 0.1, 'square', 0.4), 60);
    }

    // Game over sound
    playGameOver() {
        this.playTone(400, 0.3, 'sine', 0.4);
        setTimeout(() => this.playTone(350, 0.3, 'sine', 0.4), 250);
        setTimeout(() => this.playTone(300, 0.5, 'sine', 0.4), 500);
    }
}
