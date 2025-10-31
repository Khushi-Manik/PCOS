import { GoogleGenAI } from "@google/genai";

// DON'T DELETE THIS COMMENT
// Follow these instructions when using this blueprint:
// - Note that the newest Gemini model series is "gemini-2.5-flash" or gemini-2.5-pro"
//   - do not change this unless explicitly requested by the user

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// PCOS Knowledge Base for RAG
const pcosKnowledgeBase = [
  {
    source: "Diet and Nutrition",
    content: "A low glycemic index diet can help manage PCOS symptoms. Focus on whole grains, lean proteins, fruits, vegetables, and healthy fats. Avoid refined carbohydrates, sugary foods, and processed items. Include anti-inflammatory foods like fatty fish, nuts, and berries."
  },
  {
    source: "Exercise Recommendations",
    content: "Regular physical activity is crucial for PCOS management. Aim for at least 150 minutes of moderate-intensity exercise per week. Combine cardio exercises (walking, cycling, swimming) with strength training 2-3 times weekly. High-intensity interval training (HIIT) can be particularly effective for insulin resistance."
  },
  {
    source: "Weight Management",
    content: "Even a 5-10% reduction in body weight can significantly improve PCOS symptoms and hormonal balance. Focus on sustainable lifestyle changes rather than crash diets. Combine balanced nutrition with regular exercise for best results."
  },
  {
    source: "Stress Management",
    content: "Chronic stress can worsen PCOS symptoms by increasing cortisol levels. Practice stress-reduction techniques like meditation, yoga, deep breathing exercises, and adequate sleep (7-9 hours nightly). Consider mindfulness practices and regular relaxation."
  },
  {
    source: "Supplements",
    content: "Common supplements that may help with PCOS include inositol (myo-inositol and D-chiro-inositol), omega-3 fatty acids, vitamin D, magnesium, and chromium. Always consult with a healthcare provider before starting any supplement regimen."
  },
  {
    source: "Insulin Resistance",
    content: "Many women with PCOS have insulin resistance. Managing this through diet (low GI foods, balanced meals), exercise, and sometimes medication (like metformin) can improve symptoms. Avoid long periods without eating and focus on balanced, regular meals."
  },
  {
    source: "Hormonal Balance",
    content: "PCOS involves hormonal imbalances including elevated androgens and irregular menstrual cycles. Birth control pills, anti-androgen medications, or insulin-sensitizing drugs may be prescribed. Lifestyle modifications remain the foundation of management."
  },
  {
    source: "Fertility and PCOS",
    content: "PCOS is a leading cause of infertility but is treatable. Weight loss, ovulation-inducing medications, and lifestyle changes can improve fertility. Many women with PCOS successfully conceive with proper management and medical support."
  },
  {
    source: "Mental Health",
    content: "PCOS is associated with higher rates of anxiety, depression, and eating disorders. Mental health support is an important part of comprehensive PCOS care. Don't hesitate to seek counseling or therapy if needed."
  },
  {
    source: "Sleep Hygiene",
    content: "Quality sleep is essential for hormone regulation. Maintain a consistent sleep schedule, create a dark and cool sleeping environment, avoid screens before bed, and limit caffeine intake in the afternoon. Sleep apnea is more common in PCOS and should be evaluated if present."
  }
];

function retrieveRelevantContext(query: string, topK: number = 3): Array<{
  source: string;
  content: string;
  relevance: number;
}> {
  // Simple keyword-based relevance scoring
  // In production, you'd use embeddings and vector similarity
  const queryLower = query.toLowerCase();
  const keywords = queryLower.split(' ').filter(w => w.length > 3);
  
  const scored = pcosKnowledgeBase.map(item => {
    const contentLower = (item.source + ' ' + item.content).toLowerCase();
    let score = 0;
    
    keywords.forEach(keyword => {
      if (contentLower.includes(keyword)) {
        score += 1;
      }
    });
    
    return {
      ...item,
      relevance: score / Math.max(keywords.length, 1)
    };
  });
  
  // Sort by relevance and return top K
  return scored
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, topK)
    .filter(item => item.relevance > 0);
}

export async function chatWithRAG(
  userMessage: string,
  clinicalContext?: any
): Promise<{
  message: string;
  retrievedContext: Array<{
    source: string;
    content: string;
    relevance: number;
  }>;
}> {
  try {
    // Retrieve relevant context from knowledge base
    const relevantContext = retrieveRelevantContext(userMessage, 3);
    
    // Build context string
    let contextString = "";
    if (relevantContext.length > 0) {
      contextString = "Relevant PCOS information:\n";
      relevantContext.forEach((ctx, idx) => {
        contextString += `\n[${idx + 1}] ${ctx.source}: ${ctx.content}\n`;
      });
    }
    
    // Helper function to categorize BMI
    const getBMICategory = (bmi: number): string => {
      if (bmi < 18.5) return 'Underweight';
      if (bmi < 25) return 'Normal weight';
      if (bmi < 30) return 'Overweight';
      return 'Obese';
    };

    // Add clinical context if available
    let hasClinicData = false;
    if (clinicalContext) {
      hasClinicData = true;
      contextString += `\nPatient Clinical Assessment Data (DO NOT ask for this information again):\n`;
      
      if (clinicalContext.hasPcos !== undefined) {
        contextString += `- PCOS Status: ${clinicalContext.hasPcos ? 'Detected' : 'Not Detected'}\n`;
      }
      if (clinicalContext.bmi) {
        contextString += `- BMI: ${clinicalContext.bmi.toFixed(1)} (${getBMICategory(clinicalContext.bmi)})\n`;
      }
      if (clinicalContext.cycleRegularity) {
        contextString += `- Menstrual Cycle: ${clinicalContext.cycleRegularity}\n`;
      }
      if (clinicalContext.age) {
        contextString += `- Age: ${clinicalContext.age} years\n`;
      }
      if (clinicalContext.weight && clinicalContext.height) {
        contextString += `- Weight: ${clinicalContext.weight}kg, Height: ${clinicalContext.height}cm\n`;
      }
      
      // Add symptom information
      const symptoms = [];
      if (clinicalContext.hairGrowth) symptoms.push('excess hair growth');
      if (clinicalContext.pimples) symptoms.push('acne/pimples');
      if (clinicalContext.hairLoss) symptoms.push('hair loss');
      if (clinicalContext.weightGain) symptoms.push('weight gain');
      if (clinicalContext.skinDarkening) symptoms.push('skin darkening');
      
      if (symptoms.length > 0) {
        contextString += `- Reported Symptoms: ${symptoms.join(', ')}\n`;
      }
      
      if (clinicalContext.fastFood !== undefined) {
        contextString += `- Fast Food Consumption: ${clinicalContext.fastFood ? 'Regular' : 'Minimal'}\n`;
      }
    }
    
    // Create system prompt
    const systemPrompt = `You are a knowledgeable and empathetic PCOS lifestyle advisor. 
Provide evidence-based, personalized recommendations for managing PCOS through lifestyle modifications.

CRITICAL GUIDELINES:
- ${hasClinicData ? '**IMPORTANT**: The patient has already provided their clinical assessment data. DO NOT ask them to provide age, weight, height, BMI, symptoms, cycle regularity, or any other data that is already listed above. Use the provided data to give personalized advice.' : 'The patient has not completed a clinical assessment yet. You may gently ask for basic information if needed for personalization, but do not be pushy.'}
- Be warm, supportive, and encouraging in your tone
- Base all recommendations on the retrieved knowledge base information
- Personalize advice using the clinical data when available
- Format responses using markdown for better readability:
  * Use **bold** for emphasis on key points
  * Use bullet points for lists
  * Use numbered lists for step-by-step instructions
  * Use clear paragraphs to separate different ideas
  * Use line breaks between sections for better readability
- Provide specific and actionable recommendations
- Keep responses concise but informative (3-5 well-structured paragraphs)
- Always remind users that this is educational information and they should consult healthcare providers for medical decisions
- If the user asks about specific symptoms or conditions, relate your advice to their clinical profile when available

${contextString}`;

    const userPrompt = userMessage;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
      },
      contents: userPrompt,
    });

    const messageText = response.text || "I apologize, but I'm having trouble generating a response. Please try again.";

    return {
      message: messageText,
      retrievedContext: relevantContext
    };
  } catch (error) {
    console.error("Gemini RAG Error:", error);
    throw new Error(`Failed to generate response: ${error}`);
  }
}
