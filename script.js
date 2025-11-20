const video = document.getElementById('video');
const emotionValue = document.getElementById('emotionValue');
const stressLevelValue = document.getElementById('stressLevelValue');
const stressScoreValue = document.getElementById('stressScoreValue');
const loadingOverlay = document.getElementById('loading');

const API_ENDPOINT = 'https://489t3f0kga.execute-api.us-east-1.amazonaws.com/strees/root';
let isAnalyzing = false;

// Initialize Webcam
async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'user' // Prefer front camera on mobile
            }
        });
        video.srcObject = stream;

        // Start analysis loop once video is playing
        video.onloadedmetadata = () => {
            setInterval(analyzeStress, 2000); // Analyze every 2 seconds
        };
    } catch (err) {
        console.error("Error accessing webcam:", err);
        alert("Could not access webcam. Please ensure you have granted camera permissions.");
    }
}

// Capture Image and Convert to Base64
function captureImage() {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get base64 string (remove data:image/png;base64, prefix)
    const dataUrl = canvas.toDataURL('image/jpeg');
    return dataUrl.split(',')[1];
}

// Analyze Stress
async function analyzeStress() {
    // Prevent overlapping requests
    if (isAnalyzing) return;

    const imageBase64 = captureImage();
    if (!imageBase64) return;

    isAnalyzing = true;

    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ image: imageBase64 })
        });

        if (!response.ok) {
            // Silent fail for real-time to avoid console spam
            console.warn(`API Error: ${response.statusText}`);
            return;
        }

        const data = await response.json();

        // Parse the body if it's a string (API Gateway sometimes returns body as string)
        const result = typeof data.body === 'string' ? JSON.parse(data.body) : data;

        updateUI(result);

    } catch (error) {
        console.error("Error analyzing stress:", error);
    } finally {
        isAnalyzing = false;
    }
}

function updateUI(data) {
    // Update Emotion
    emotionValue.textContent = data.Emotion || 'Unknown';

    // Update Stress Level with color
    stressLevelValue.textContent = data.StressLevel || 'Unknown';
    stressLevelValue.className = 'metric-value'; // Reset class
    if (data.StressLevel === 'High') stressLevelValue.classList.add('status-high');
    else if (data.StressLevel === 'Medium') stressLevelValue.classList.add('status-medium');
    else if (data.StressLevel === 'Low') stressLevelValue.classList.add('status-low');

    // Update Stress Score
    stressScoreValue.textContent = data.StressScore !== undefined ? data.StressScore : '--';
}

// Start Camera on Load
window.addEventListener('load', initCamera);
