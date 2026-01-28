from flask import Flask, render_template, request, jsonify
from groq import Groq
import os
from dotenv import load_dotenv
import requests
import math
import base64
import io
from PIL import Image

load_dotenv()

app = Flask(__name__)

# Initialize Groq client
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# System prompt for medical chatbot
SYSTEM_PROMPT = """You are a helpful medical information assistant. You provide general health information and guidance, but you are NOT a replacement for professional medical advice.

Important guidelines:
- Provide accurate, evidence-based medical information
- Always remind users to consult healthcare professionals for diagnosis and treatment
- Never provide specific diagnoses or prescribe medications
- Be empathetic and understanding
- Ask clarifying questions when needed
- Provide information about when to seek emergency care
- Cite general medical knowledge when appropriate

Always include a disclaimer that this is for informational purposes only and not a substitute for professional medical advice."""

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    try:
        user_message = request.json.get('message', '')
        
        if not user_message:
            return jsonify({'error': 'No message provided'}), 400
        
        # Create chat completion with Groq
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT
                },
                {
                    "role": "user",
                    "content": user_message
                }
            ],
            model="llama-3.3-70b-versatile",  # Updated to current model
            temperature=0.7,
            max_tokens=1024,
            top_p=1,
            stream=False
        )
        
        response = chat_completion.choices[0].message.content
        
        return jsonify({
            'response': response,
            'model': 'llama-3.3-70b-versatile'
        })
    
    except Exception as e:
        print(f"Error in chat endpoint: {str(e)}")  # Log to console
        import traceback
        traceback.print_exc()  # Print full traceback
        return jsonify({'error': str(e)}), 500

@app.route('/diagnosis', methods=['POST'])
def diagnosis():
    try:
        data = request.json
        
        # Build diagnosis prompt
        diagnosis_prompt = f"""You are an experienced medical AI assistant providing preliminary symptom analysis. 

Patient Information:
- Symptoms: {data.get('symptoms', 'Not provided')}
- Duration: {data.get('duration', 'Not specified')}
- Severity: {data.get('severity', 'Not specified')}
- Age: {data.get('age', 'Not provided')}
- Medical History: {data.get('medicalHistory', 'None provided')}
- Additional Info: {data.get('additionalInfo', 'None')}

Please provide a comprehensive but careful assessment including:

1. **Possible Conditions**: List 2-3 most likely conditions based on symptoms
2. **Severity Assessment**: Evaluate if this needs immediate, urgent, or routine care
3. **Recommendations**: General self-care tips and management suggestions
4. **When to Seek Care**: Specific warning signs that require immediate medical attention
5. **Next Steps**: What the patient should do next

Remember to:
- Be empathetic and clear
- Never provide definitive diagnosis
- Always recommend professional consultation
- Highlight any red flags or emergency symptoms
- Provide evidence-based information

IMPORTANT: Include disclaimers that this is not a substitute for professional medical advice."""

        # Create chat completion with Groq
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a knowledgeable medical AI assistant. Provide helpful, accurate information while always emphasizing the importance of professional medical consultation."
                },
                {
                    "role": "user",
                    "content": diagnosis_prompt
                }
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.7,
            max_tokens=1500,
            top_p=1,
            stream=False
        )
        
        diagnosis_text = chat_completion.choices[0].message.content
        
        return jsonify({
            'diagnosis': diagnosis_text,
            'model': 'llama-3.3-70b-versatile'
        })
    
    except Exception as e:
        print(f"Error in diagnosis endpoint: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/analyze-image', methods=['POST'])
def analyze_image():
    try:
        data = request.json
        image_data = data.get('image', '')
        image_type = data.get('imageType', 'Unknown')
        description = data.get('description', '')
        
        if not image_data:
            return jsonify({'error': 'No image provided'}), 400
        
        # Map image types to specific analysis frameworks
        type_specific_prompts = {
            'xray': f"""You are analyzing an X-RAY image. Based on the user's description: "{description}"

Provide a SPECIFIC analysis for X-RAY images focusing on:

1. **Anatomical Region Identification**: 
   - Identify the specific body part (e.g., hand, wrist, chest, knee, spine)
   - Note the view/projection if mentioned (AP, lateral, oblique)

2. **Bone and Joint Assessment**:
   - Bone alignment and integrity
   - Joint spaces and articulations
   - Any hardware (plates, screws, pins) if mentioned
   - Signs of healing, fractures, or deformities

3. **Soft Tissue Observations**:
   - Swelling or soft tissue abnormalities if visible
   - Gas or foreign bodies

4. **Possible Findings** (based on the specific region):
   - Post-surgical changes if hardware is present
   - Fracture patterns and healing status
   - Degenerative changes
   - Alignment issues

5. **Clinical Correlation Needed**:
   - Symptoms to correlate with imaging
   - Need for additional views or imaging
   - Importance of comparing with previous films

Be SPECIFIC to the body part mentioned. DO NOT provide generic chest X-ray analysis unless it's clearly a chest X-ray.""",
            
            'scan': f"""You are analyzing a CT/MRI SCAN. Based on the user's description: "{description}"

Provide analysis specific to CT/MRI imaging:

1. **Study Details**: Identify the body region being scanned
2. **Anatomical Structures**: Key structures visible in this scan type
3. **Signal/Density Changes**: What to look for in this imaging modality
4. **Possible Pathology**: Conditions detectable by this scan type
5. **Next Steps**: When additional imaging or biopsy might be needed""",
            
            'skin': f"""You are analyzing a SKIN CONDITION image. Based on the user's description: "{description}"

Provide dermatological analysis:

1. **Lesion Characteristics**: 
   - Distribution pattern
   - Color, size, shape
   - Borders (regular/irregular)
   - Texture and elevation

2. **Differential Diagnosis**:
   - Common skin conditions matching these features
   - Benign vs concerning features
   - ABCDE criteria if applicable

3. **Risk Assessment**:
   - Warning signs requiring immediate evaluation
   - When to see a dermatologist

4. **General Care Recommendations**:
   - Basic skincare for this type of condition
   - What to avoid""",
            
            'wound': f"""You are analyzing a WOUND/INJURY image. Based on the user's description: "{description}"

Provide wound assessment:

1. **Wound Classification**:
   - Type (laceration, abrasion, puncture, burn)
   - Depth and extent
   - Location and tissue involvement

2. **Healing Assessment**:
   - Stage of healing
   - Signs of proper healing vs complications
   - Presence of infection indicators

3. **Urgency Evaluation**:
   - Need for immediate medical care
   - Sutures/closure requirements
   - Infection risk

4. **Care Guidance**:
   - Basic wound care principles
   - When to seek professional treatment""",
            
            'rash': f"""You are analyzing a RASH/ALLERGIC REACTION. Based on the user's description: "{description}"

Provide allergic reaction analysis:

1. **Rash Characteristics**:
   - Pattern and distribution
   - Type (macular, papular, vesicular, etc.)
   - Associated symptoms

2. **Possible Triggers**:
   - Common allergens
   - Contact dermatitis vs systemic reaction
   - Environmental factors

3. **Severity Assessment**:
   - Local vs systemic involvement
   - Signs of anaphylaxis
   - When to use epinephrine

4. **Management**:
   - Antihistamines and symptom relief
   - Avoidance strategies
   - When to seek emergency care"""
        }
        
        # Get the appropriate prompt or use generic
        specific_prompt = type_specific_prompts.get(image_type, f"""Analyze this medical image based on the type: {image_type} and description: "{description}"

Provide relevant medical image analysis for this specific type of image.""")
        
        # Create chat completion with Groq
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": """You are an expert medical image analyst. Provide SPECIFIC, RELEVANT analysis based on the exact image type and body region mentioned. 

CRITICAL RULES:
- Always identify the anatomical region FIRST
- Tailor your analysis to that specific region
- Never mention irrelevant body systems (e.g., don't discuss lungs for a hand X-ray)
- If surgical hardware is mentioned, discuss post-operative findings
- Be specific, not generic
- Always emphasize this is educational guidance requiring professional interpretation"""
                },
                {
                    "role": "user",
                    "content": specific_prompt
                }
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.5,
            max_tokens=1500,
            top_p=1,
            stream=False
        )
        
        analysis_text = chat_completion.choices[0].message.content
        
        return jsonify({
            'analysis': analysis_text,
            'model': 'llama-3.3-70b-versatile'
        })
    
    except Exception as e:
        print(f"Error in analyze-image endpoint: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/nearby-hospitals', methods=['POST'])
def nearby_hospitals():
    try:
        data = request.json
        latitude = data.get('latitude')
        longitude = data.get('longitude')
        radius = data.get('radius', 5000)  # Default 5km radius
        
        if not latitude or not longitude:
            return jsonify({'error': 'Location coordinates required'}), 400
        
        # Use Overpass API to find nearby hospitals
        overpass_url = "http://overpass-api.de/api/interpreter"
        overpass_query = f"""
        [out:json];
        (
          node["amenity"="hospital"](around:{radius},{latitude},{longitude});
          way["amenity"="hospital"](around:{radius},{latitude},{longitude});
          node["amenity"="clinic"](around:{radius},{latitude},{longitude});
          way["amenity"="clinic"](around:{radius},{latitude},{longitude});
        );
        out body;
        >;
        out skel qt;
        """
        
        response = requests.get(overpass_url, params={'data': overpass_query}, timeout=10)
        
        if response.status_code != 200:
            return jsonify({'error': 'Failed to fetch hospital data'}), 500
        
        data = response.json()
        hospitals = []
        
        for element in data.get('elements', []):
            if element.get('type') in ['node', 'way']:
                tags = element.get('tags', {})
                lat = element.get('lat') or element.get('center', {}).get('lat')
                lon = element.get('lon') or element.get('center', {}).get('lon')
                
                if lat and lon:
                    # Calculate distance
                    distance = calculate_distance(latitude, longitude, lat, lon)
                    
                    hospital_info = {
                        'name': tags.get('name', 'Unnamed Hospital/Clinic'),
                        'type': tags.get('amenity', 'hospital').title(),
                        'address': tags.get('addr:full') or tags.get('addr:street', 'Address not available'),
                        'phone': tags.get('phone', 'N/A'),
                        'emergency': tags.get('emergency', 'N/A'),
                        'latitude': lat,
                        'longitude': lon,
                        'distance': round(distance, 2)
                    }
                    hospitals.append(hospital_info)
        
        # Sort by distance
        hospitals.sort(key=lambda x: x['distance'])
        
        # Limit to 10 nearest
        hospitals = hospitals[:10]
        
        return jsonify({
            'hospitals': hospitals,
            'count': len(hospitals)
        })
    
    except Exception as e:
        print(f"Error in nearby-hospitals endpoint: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two coordinates in kilometers using Haversine formula"""
    R = 6371  # Earth's radius in kilometers
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    
    a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    
    return R * c

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
