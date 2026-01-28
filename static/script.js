const chatMessages = document.getElementById('chatMessages');
const userInput = document.getElementById('userInput');
const sendButton = document.getElementById('sendButton');
const buttonText = document.getElementById('buttonText');
const buttonLoader = document.getElementById('buttonLoader');

// Send message on Enter key (Shift+Enter for new line)
userInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

async function sendMessage() {
    const message = userInput.value.trim();
    
    if (!message) {
        return;
    }
    
    // Disable input while processing
    userInput.disabled = true;
    sendButton.disabled = true;
    buttonText.style.display = 'none';
    buttonLoader.style.display = 'inline-block';
    
    // Add user message to chat
    addMessage(message, 'user');
    userInput.value = '';
    
    try {
        // Send request to backend
        const response = await fetch('/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: message })
        });
        
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        
        const data = await response.json();
        
        if (data.error) {
            addMessage('Sorry, I encountered an error: ' + data.error, 'bot');
        } else {
            addMessage(data.response, 'bot');
        }
        
    } catch (error) {
        console.error('Error:', error);
        addMessage('Sorry, I encountered an error connecting to the server. Please try again.', 'bot');
    } finally {
        // Re-enable input
        userInput.disabled = false;
        sendButton.disabled = false;
        buttonText.style.display = 'inline';
        buttonLoader.style.display = 'none';
        userInput.focus();
    }
}

function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    
    if (sender === 'user') {
        messageContent.innerHTML = `<p>${escapeHtml(text)}</p>`;
    } else {
        messageContent.innerHTML = `<strong>Medical Assistant:</strong><p>${formatResponse(text)}</p>`;
    }
    
    messageDiv.appendChild(messageContent);
    chatMessages.appendChild(messageDiv);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function formatResponse(text) {
    // Convert markdown-style formatting to HTML
    text = escapeHtml(text);
    
    // Bold text
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Line breaks
    text = text.replace(/\n/g, '<br>');
    
    // Lists
    text = text.replace(/^- (.+)$/gm, '• $1');
    
    return text;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Find nearby hospitals
async function findNearbyHospitals() {
    if (!navigator.geolocation) {
        addMessage('Geolocation is not supported by your browser.', 'bot');
        return;
    }
    
    // Add loading message
    addMessage('🔍 Finding nearby hospitals and clinics...', 'bot');
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            
            try {
                const response = await fetch('/nearby-hospitals', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        latitude: latitude,
                        longitude: longitude,
                        radius: 5000 // 5km radius
                    })
                });
                
                const data = await response.json();
                
                if (data.error) {
                    addMessage('Sorry, I encountered an error: ' + data.error, 'bot');
                } else if (data.hospitals && data.hospitals.length > 0) {
                    displayHospitals(data.hospitals);
                } else {
                    addMessage('No hospitals found within 5km of your location. Try expanding your search radius or check your location.', 'bot');
                }
                
            } catch (error) {
                console.error('Error:', error);
                addMessage('Sorry, I encountered an error fetching hospital data.', 'bot');
            }
        },
        (error) => {
            let errorMsg = 'Unable to retrieve your location. ';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMsg += 'Please enable location access in your browser.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMsg += 'Location information is unavailable.';
                    break;
                case error.TIMEOUT:
                    errorMsg += 'Location request timed out.';
                    break;
                default:
                    errorMsg += 'An unknown error occurred.';
            }
            addMessage(errorMsg, 'bot');
        }
    );
}

function displayHospitals(hospitals) {
    let hospitalsHtml = `<strong>🏥 Found ${hospitals.length} nearby hospitals/clinics:</strong><br><br>`;
    
    hospitals.forEach((hospital, index) => {
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${hospital.latitude},${hospital.longitude}`;
        
        hospitalsHtml += `
            <div class="hospital-card">
                <div class="hospital-name">${index + 1}. ${escapeHtml(hospital.name)}</div>
                <div class="hospital-info">📌 Type: ${hospital.type}</div>
                <div class="hospital-info">📍 ${escapeHtml(hospital.address)}</div>
                ${hospital.phone !== 'N/A' ? `<div class="hospital-info">📞 ${escapeHtml(hospital.phone)}</div>` : ''}
                <div class="hospital-info hospital-distance">📏 Distance: ${hospital.distance} km</div>
                <a href="${mapsUrl}" target="_blank" class="hospital-link">📍 Open in Google Maps</a>
            </div>
        `;
    });
    
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot-message';
    
    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    messageContent.innerHTML = `<strong>Medical Assistant:</strong><p>${hospitalsHtml}</p>`;
    
    messageDiv.appendChild(messageContent);
    chatMessages.appendChild(messageDiv);
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Tab switching functionality
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    if (tabName === 'chat') {
        document.getElementById('chatTab').classList.add('active');
        document.querySelectorAll('.tab-btn')[0].classList.add('active');
    } else if (tabName === 'diagnosis') {
        document.getElementById('diagnosisTab').classList.add('active');
        document.querySelectorAll('.tab-btn')[1].classList.add('active');
    } else if (tabName === 'image') {
        document.getElementById('imageTab').classList.add('active');
        document.querySelectorAll('.tab-btn')[2].classList.add('active');
    }
}

// Image upload handling
let uploadedImage = null;

function handleImageUpload(event) {
    const file = event.target.files[0];
    
    if (!file) return;
    
    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
    }
    
    // Check file type
    if (!file.type.match('image/(jpeg|jpg|png)')) {
        alert('Please upload a JPG or PNG image');
        return;
    }
    
    uploadedImage = file;
    
    // Preview image
    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById('previewImg').src = e.target.result;
        document.getElementById('imagePreview').style.display = 'block';
        document.getElementById('uploadArea').style.display = 'none';
        document.getElementById('analyzeImageBtn').disabled = false;
    };
    reader.readAsDataURL(file);
}

function removeImage() {
    uploadedImage = null;
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('uploadArea').style.display = 'block';
    document.getElementById('imageInput').value = '';
    document.getElementById('analyzeImageBtn').disabled = true;
}

async function analyzeImage() {
    if (!uploadedImage) {
        alert('Please upload an image first');
        return;
    }
    
    const imageType = document.getElementById('imageType').value;
    const description = document.getElementById('imageDescription').value;
    
    if (!imageType) {
        alert('Please select an image type');
        return;
    }
    
    if (!description.trim()) {
        alert('Please provide a detailed description of the image. This helps the AI provide accurate analysis.');
        return;
    }
    
    const analyzeBtn = document.getElementById('analyzeImageBtn');
    const buttonText = document.getElementById('imageButtonText');
    const buttonLoader = document.getElementById('imageButtonLoader');
    
    // Disable button
    analyzeBtn.disabled = true;
    buttonText.style.display = 'none';
    buttonLoader.style.display = 'inline-block';
    
    try {
        // Convert image to base64
        const reader = new FileReader();
        reader.onload = async function(e) {
            const base64Image = e.target.result;
            
            const formData = {
                image: base64Image,
                imageType: imageType,
                description: description
            };
            
            const response = await fetch('/analyze-image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });
            
            const data = await response.json();
            
            if (data.error) {
                displayImageError(data.error);
            } else {
                displayImageAnalysis(data.analysis);
            }
        };
        
        reader.readAsDataURL(uploadedImage);
        
    } catch (error) {
        console.error('Error:', error);
        displayImageError('Failed to analyze image. Please try again.');
    } finally {
        analyzeBtn.disabled = false;
        buttonText.style.display = 'inline';
        buttonLoader.style.display = 'none';
    }
}

function displayImageAnalysis(analysis) {
    const resultsDiv = document.getElementById('imageResults');
    resultsDiv.innerHTML = `
        <div class="image-analysis-result">
            <h3>📊 Image Analysis Results</h3>
            ${formatAnalysisText(analysis)}
            <div class="analysis-section" style="border-left-color: #dc3545; background: #fff3cd;">
                <h4>⚠️ Important Disclaimer</h4>
                <p>This AI analysis is for informational and educational purposes only. It should NOT be used as a substitute for professional medical diagnosis. Always consult with qualified healthcare providers for proper medical evaluation and treatment.</p>
            </div>
        </div>
    `;
}

function displayImageError(error) {
    const resultsDiv = document.getElementById('imageResults');
    resultsDiv.innerHTML = `
        <div class="image-analysis-result">
            <div class="analysis-section" style="border-left-color: #dc3545;">
                <h4>❌ Error</h4>
                <p>${escapeHtml(error)}</p>
            </div>
        </div>
    `;
}

function formatAnalysisText(text) {
    const sections = text.split('\n\n');
    let html = '';
    
    sections.forEach(section => {
        if (section.trim()) {
            if (section.includes('**') || section.match(/^[A-Z\s]+:|^###\s+\d+\./)) {
                const lines = section.split('\n');
                const header = lines[0].replace(/\*\*/g, '').replace(/^###\s+/, '').replace(':', '').trim();
                const content = lines.slice(1).join('\n');
                
                html += `
                    <div class="analysis-section">
                        <h4>${escapeHtml(header)}</h4>
                        ${formatAnalysisContent(content)}
                    </div>
                `;
            } else {
                html += formatAnalysisContent(section);
            }
        }
    });
    
    return html;
}

function formatAnalysisContent(text) {
    if (!text || !text.trim()) return '';
    
    // Convert text to proper HTML
    text = escapeHtml(text);
    
    // Convert markdown-style formatting
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Convert newlines to <br>
    text = text.replace(/\n/g, '<br>');
    
    // Format bullet points
    text = text.replace(/^- (.+)$/gm, '• $1');
    
    return `<p>${text}</p>`;
}

// Submit diagnosis form
async function submitDiagnosis(event) {
    event.preventDefault();
    
    const submitBtn = document.getElementById('diagnosisSubmitBtn');
    const buttonText = document.getElementById('diagnosisButtonText');
    const buttonLoader = document.getElementById('diagnosisButtonLoader');
    
    // Disable button
    submitBtn.disabled = true;
    buttonText.style.display = 'none';
    buttonLoader.style.display = 'inline-block';
    
    // Gather form data
    const formData = {
        symptoms: document.getElementById('symptoms').value,
        duration: document.getElementById('duration').value,
        severity: document.getElementById('severity').value,
        age: document.getElementById('age').value,
        medicalHistory: document.getElementById('medicalHistory').value,
        additionalInfo: document.getElementById('additionalInfo').value
    };
    
    try {
        const response = await fetch('/diagnosis', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.error) {
            displayDiagnosisError(data.error);
        } else {
            displayDiagnosisResult(data.diagnosis);
        }
        
    } catch (error) {
        console.error('Error:', error);
        displayDiagnosisError('Failed to connect to the server. Please try again.');
    } finally {
        submitBtn.disabled = false;
        buttonText.style.display = 'inline';
        buttonLoader.style.display = 'none';
    }
}

function displayDiagnosisResult(diagnosis) {
    const resultsDiv = document.getElementById('diagnosisResults');
    resultsDiv.innerHTML = `
        <div class="diagnosis-result">
            <h3>📋 Diagnosis Assessment</h3>
            ${formatDiagnosisText(diagnosis)}
            <div class="diagnosis-section" style="border-left-color: #dc3545; background: #fff3cd;">
                <h4>⚠️ Important Reminder</h4>
                <p>This assessment is for informational purposes only. Please consult with a qualified healthcare provider for proper diagnosis and treatment.</p>
            </div>
        </div>
    `;
}

function displayDiagnosisError(error) {
    const resultsDiv = document.getElementById('diagnosisResults');
    resultsDiv.innerHTML = `
        <div class="diagnosis-result">
            <div class="diagnosis-section" style="border-left-color: #dc3545;">
                <h4>❌ Error</h4>
                <p>${escapeHtml(error)}</p>
            </div>
        </div>
    `;
}

function formatDiagnosisText(text) {
    // Convert the diagnosis text to formatted HTML
    const sections = text.split('\n\n');
    let html = '';
    
    sections.forEach(section => {
        if (section.trim()) {
            // Check if section has a header (contains ** or all caps)
            if (section.includes('**') || section.match(/^[A-Z\s]+:/)) {
                const lines = section.split('\n');
                const header = lines[0].replace(/\*\*/g, '').replace(':', '').trim();
                const content = lines.slice(1).join('<br>');
                
                html += `
                    <div class="diagnosis-section">
                        <h4>${escapeHtml(header)}</h4>
                        <p>${formatResponse(content)}</p>
                    </div>
                `;
            } else {
                html += `<p>${formatResponse(section)}</p>`;
            }
        }
    });
    
    return html;
}

// Focus input on load
window.addEventListener('load', () => {
    userInput.focus();
});
