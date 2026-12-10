// Starts the Clickteam runtime. Game data lives as plain files in resources/;
// images load per area as you enter it, sound effects preload at startup.

// Long music tracks: streamed with <audio> instead of fully decoded into memory.
window.FNAFW_STREAMED = {};
[0, 92, 93, 107, 108, 109, 110, 112, 113, 114, 115, 117, 120, 123, 124, 125, 129, 138, 143, 154, 161, 173, 174, 175, 176, 198, 228, 275].forEach(function (h) { window.FNAFW_STREAMED[h] = true; });

new Runtime("MMFCanvas", "resources/fnafw.cch");
