// Keep one audio context per game. Only direct user actions try to start it.
export function createEffects(onSound = () => {}) {
    const Context = window.AudioContext || window.webkitAudioContext;
    let audio;
    let enabled = true;
    let playChime = false;

    async function close() {
        const old = audio;
        audio = null;
        if (!old) return;
        old.onstatechange = null;
        try {
            if (old.state !== "closed") await old.close?.();
        } catch {
            // The system may already have discarded this audio session.
        }
    }

    function status() {
        if (!Context) return onSound("unavailable");
        if (!enabled) return onSound("off");
        if (audio?.state !== "running") return onSound("blocked");
        onSound("on");
        if (playChime) {
            playChime = false;
            tone(540, 880, .15);
        }
    }

    function unlock() {
        if (!enabled || !Context || audio?.state === "running") return;
        try {
            if (!audio || audio.state === "closed") {
                audio = new Context();
                audio.onstatechange = status;
            }
            // A pending resume from touch-down may still need the finger-up
            // gesture. Safari can also report "interrupted" after switching apps.
            if (audio.state !== "running") audio.resume()?.catch(() => {});
        } catch {
            close();
        }
        status();
    }

    function setSound(value) {
        // An explicit retry replaces even a stuck context. Closing also stops
        // delayed effects immediately when the player mutes the game.
        close();
        enabled = value;
        playChime = value;
        if (enabled && Context) unlock();
        else status();
    }

    function tone(start, end, duration, volume = .08, delay = 0) {
        // Do not queue a burst of missed sounds while the device is silent.
        if (audio?.state !== "running") return;
        try {
            const now = audio.currentTime + delay;
            const osc = audio.createOscillator(), gain = audio.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(start, now);
            osc.frequency.exponentialRampToValueAtTime(end, now + duration);
            gain.gain.setValueAtTime(volume, now);
            gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
            osc.connect(gain).connect(audio.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch {
            // A failed output device must never stop the game loop.
            close();
            status();
        }
    }

    return { tone, unlock, setSound, close };
}
