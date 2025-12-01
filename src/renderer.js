const videoPreview = document.getElementById('videoPreview');
const videoSourceSelect = document.getElementById('videoSourceSelect');
const audioSourceSelect = document.getElementById('audioSourceSelect');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resumeBtn = document.getElementById('resumeBtn');
const timerDisplay = document.getElementById('timerDisplay');
const placeholderText = document.getElementById('placeholderText');

let mediaRecorder;
let recordedChunks = [];
let timerInterval;
let startTime;
let pausedTime = 0;
let isPaused = false;

// Get available video sources
async function getVideoSources() {
    const inputSources = await window.electronAPI.getSources();

    videoSourceSelect.innerHTML = '<option value="" disabled selected>Select Screen/Window</option>';

    inputSources.forEach(source => {
        const option = document.createElement('option');
        option.value = source.id;
        option.text = source.name;
        videoSourceSelect.appendChild(option);
    });
}

// Get available audio sources (mics)
async function getAudioSources() {
    try {
        // Request permission on macOS
        const hasAccess = await window.electronAPI.askMediaAccess('microphone');
        if (!hasAccess) {
            console.warn("Microphone permission denied");
            const option = document.createElement('option');
            option.value = "none";
            option.text = "Microphone Permission Denied";
            audioSourceSelect.appendChild(option);
            return;
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        const audioInputs = devices.filter(device => device.kind === 'audioinput');

        // Keep default options
        // audioSourceSelect.innerHTML = ... (already in HTML)

        audioInputs.forEach(device => {
            const option = document.createElement('option');
            option.value = device.deviceId;
            option.text = device.label || `Microphone ${audioSourceSelect.length + 1}`;
            audioSourceSelect.appendChild(option);
        });
    } catch (e) {
        console.error("Error getting audio sources:", e);
    }
}

// Initialize
getVideoSources();
getAudioSources();

// Display Username
async function displayUsername() {
    try {
        const username = await window.electronAPI.getUsername();
        document.getElementById('usernameDisplay').innerText = username;
    } catch (e) {
        console.error("Failed to get username:", e);
    }
}
displayUsername();

// Handle Source Selection for Preview
videoSourceSelect.onchange = async () => {
    const sourceId = videoSourceSelect.value;
    const constraints = {
        audio: false,
        video: {
            mandatory: {
                chromeMediaSource: 'desktop',
                chromeMediaSourceId: sourceId
            }
        }
    };

    try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        videoPreview.srcObject = stream;
        videoPreview.play();
        placeholderText.style.display = 'none';
    } catch (e) {
        console.error(e);
    }
};

// Start Recording
startBtn.onclick = async () => {
    const videoSourceId = videoSourceSelect.value;
    const audioSourceId = audioSourceSelect.value;

    if (!videoSourceId) {
        alert('Please select a video source first.');
        return;
    }

    // 1. Get Video Stream
    const videoConstraints = {
        audio: false,
        video: {
            mandatory: {
                chromeMediaSource: 'desktop',
                chromeMediaSourceId: videoSourceId
            }
        }
    };

    // 2. Get Audio Stream
    let audioStream = null;
    if (audioSourceId === 'system') {
        // Try to get system audio (works on Windows, limited on Mac)
        // We merge this into the video constraints if possible, or get separate stream
        videoConstraints.audio = {
            mandatory: {
                chromeMediaSource: 'desktop'
            }
        };
    } else if (audioSourceId !== 'none') {
        // Microphone
        try {
            audioStream = await navigator.mediaDevices.getUserMedia({
                audio: { deviceId: audioSourceId ? { exact: audioSourceId } : undefined },
                video: false
            });
        } catch (e) {
            console.error("Error getting mic stream:", e);
        }
    }

    try {
        const videoStream = await navigator.mediaDevices.getUserMedia(videoConstraints);

        // Combine streams if we have separate audio
        let combinedStream = videoStream;
        if (audioStream) {
            const tracks = [...videoStream.getVideoTracks(), ...audioStream.getAudioTracks()];
            combinedStream = new MediaStream(tracks);
        }

        // Preview the recording stream
        videoPreview.srcObject = combinedStream;
        videoPreview.play();
        placeholderText.style.display = 'none';

        // Setup MediaRecorder
        const options = { mimeType: 'video/webm; codecs=vp9' };
        mediaRecorder = new MediaRecorder(combinedStream, options);

        mediaRecorder.ondataavailable = handleDataAvailable;
        mediaRecorder.onstop = handleStop;

        mediaRecorder.start();
        startTimer();

        // UI Updates
        startBtn.disabled = true;
        stopBtn.disabled = false;
        pauseBtn.disabled = false;
        videoSourceSelect.disabled = true;
        audioSourceSelect.disabled = true;
        startBtn.innerText = "Recording...";

    } catch (e) {
        console.error("Failed to start recording:", e);
        alert("Failed to start recording: " + e.message);
    }
};

function handleDataAvailable(e) {
    if (e.data.size > 0) {
        recordedChunks.push(e.data);
    }
}

async function handleStop(e) {
    const blob = new Blob(recordedChunks, { type: 'video/webm; codecs=vp9' });
    const buffer = await blob.arrayBuffer();

    // Reset UI
    startBtn.disabled = false;
    stopBtn.disabled = true;
    pauseBtn.disabled = true;
    resumeBtn.classList.add('hidden');
    pauseBtn.classList.remove('hidden');
    videoSourceSelect.disabled = false;
    audioSourceSelect.disabled = false;
    startBtn.innerText = "Start Recording";

    stopTimer();
    recordedChunks = [];

    // Save File
    const filePath = await window.electronAPI.showSaveDialog();
    if (filePath) {
        const result = await window.electronAPI.saveVideo(filePath, buffer);
        if (result.success) {
            alert('Video saved successfully! 🥳 ' + filePath);
        } else {
            alert('Failed to save video: ' + result.error);
        }
    }
}

// Stop Recording
stopBtn.onclick = () => {
    mediaRecorder.stop();
};

// Pause Recording
pauseBtn.onclick = () => {
    mediaRecorder.pause();
    pauseTimer();
    pauseBtn.classList.add('hidden');
    resumeBtn.classList.remove('hidden');
    isPaused = true;
};

// Resume Recording
resumeBtn.onclick = () => {
    mediaRecorder.resume();
    resumeTimer();
    resumeBtn.classList.add('hidden');
    pauseBtn.classList.remove('hidden');
    isPaused = false;
};

// Timer Logic
function startTimer() {
    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerDisplay.innerText = "00:00:00";
    pausedTime = 0;
}

function pauseTimer() {
    clearInterval(timerInterval);
    pausedTime += Date.now() - startTime;
}

function resumeTimer() {
    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 1000);
}

function updateTimer() {
    const now = Date.now();
    const diff = now - startTime + pausedTime;

    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    timerDisplay.innerText =
        `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function pad(num) {
    return num.toString().padStart(2, '0');
}
