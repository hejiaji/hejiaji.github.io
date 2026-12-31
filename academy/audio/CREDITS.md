# NS Academy voices

The game includes speech generated locally for these lessons. Only the rendered audio is included.

- American English uses [Kokoro v1.0](https://huggingface.co/hexgrad/Kokoro-82M), speaker ID 3 in the [sherpa-onnx build](https://k2-fsa.github.io/sherpa/onnx/tts/all/Chinese-English/kokoro-multi-lang-v1_0.html).
- The Mandarin names in `names.mp3` use [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh), speaker ID 6. This file also contains the English names and example sentences for J, N and S.
- Other Mandarin recordings use the Serena preset from [Qwen3-TTS 1.7B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) through [MLX Audio](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-4bit).

`zh-math.mp3` uses the same Serena voice as the Mandarin ABC prompts. It contains the numbers 1 through 10 and all 25 addition questions with operands from 1 to 5. Each question is a complete spoken sentence.

`zh-subtract.mp3` adds zero, two counting prompts and 40 complete subtraction questions in the same Serena voice. Each question starts with a number from 1 to 10 and takes away up to 5 without going below zero.

`en-numbers.mp3` contains the numbers 1 through 20. `zh-numbers.mp3` adds 11 through 20 in Mandarin, with 1 through 10 reused from `zh-math.mp3`. Both number files include 20 spoken questions for Number Puzzle.

The entries in `src/audio/voices.js` list the file name, start time and duration of each prompt in seconds. Both languages use the same English letter names and picture words. The recordings are in `letters.mp3`, `words.mp3` and `names.mp3`. If you change a recording, update its timing entries. The Academy build updates the offline cache version automatically.

`abc-song.mp3` is [Children sing ABC Song in Classroom](https://freesound.org/people/CHallSmith/sounds/870616/) by CHallSmith, released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The conversation after the singing was trimmed. The letter timings in `src/sound.js` follow this recording.

See [instrument recordings](fx/CREDITS.md) for the game cues.
