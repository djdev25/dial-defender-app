
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, VoiceClassification, ThreatLevel } from "../types";

const aiInstance = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeVoice = async (audioFile: File): Promise<AnalysisResult> => {
  const ai = aiInstance();
  
  const base64Data = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.readAsDataURL(audioFile);
  });

  const systemInstruction = `
    You are a Senior Forensic Audio Cybersecurity Specialist for Dial Defender. Your expertise is in distinguishing between Biological Human Speech and Neural-Synthesized (AI) Speech.

    DIAGNOSTIC HIERARCHY (Priority Order):
    1. ORGANIC JITTER: Look for micro-fluctuations in the fundamental frequency (F0).
    2. PROSNaturalness: Humans vary their pace and pitch based on emotion.
    3. SPECTRAL NOISE FLOOR: Humans have mouth clicks and breath.
    4. SIBILANCE TEXTURE: AI struggles with "s", "sh", and "f" sounds.
  `;

  const prompt = `
    Conduct a deep-layer forensic audit of the provided voice sample. 
    Provide a verdict, confidence score, and explain your technical reasoning.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: audioFile.type || 'audio/wav',
                data: base64Data
              }
            },
            { text: prompt }
          ]
        }
      ],
      config: {
        systemInstruction,
        thinkingConfig: { thinkingBudget: 32768 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            classification: { type: Type.STRING, description: 'Either "HUMAN" or "AI"' },
            confidence: { type: Type.NUMBER },
            threatLevel: { type: Type.STRING },
            explanation: { type: Type.STRING },
            signalIntegrity: { type: Type.NUMBER },
            dnaData: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  attribute: { type: Type.STRING },
                  value: { type: Type.NUMBER },
                  humanAvg: { type: Type.NUMBER }
                },
                required: ["attribute", "value", "humanAvg"]
              }
            },
            technicalDetails: {
              type: Type.OBJECT,
              properties: {
                spectralGating: { type: Type.STRING },
                prosodyNaturalness: { type: Type.STRING },
                breathPatterns: { type: Type.STRING },
                noiseFloor: { type: Type.STRING }
              },
              required: ["spectralGating", "prosodyNaturalness", "breathPatterns", "noiseFloor"]
            }
          },
          required: ["classification", "confidence", "threatLevel", "explanation", "dnaData", "technicalDetails", "signalIntegrity"]
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (err) {
    console.error("Forensic Hub Error:", err);
    throw new Error("Unable to establish forensic integrity.");
  }
};

export const summarizeLiveCall = async (transcript: string, tags: string[], currentThreat: number): Promise<AnalysisResult> => {
  const ai = aiInstance();
  
  const systemInstruction = `
    You are the Dial Defender Forensic Summarizer. You are receiving a transcript and behavior metadata from a live call analysis session.
    Your task is to provide a final forensic audit and "Voice DNA" profile for the session.
    
    Context:
    Transcript: ${transcript}
    Behavior Indicators: ${tags.join(', ')}
    Real-time Threat Score: ${currentThreat}%
  `;

  const prompt = `
    Based on the behavior, vocabulary, and interaction patterns in the transcript, determine if this was a human or AI-orchestrated scam.
    Generate a full forensic report in JSON format including DNA metrics.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          classification: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          threatLevel: { type: Type.STRING },
          explanation: { type: Type.STRING },
          signalIntegrity: { type: Type.NUMBER },
          dnaData: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                attribute: { type: Type.STRING },
                value: { type: Type.NUMBER },
                humanAvg: { type: Type.NUMBER }
              },
              required: ["attribute", "value", "humanAvg"]
            }
          },
          technicalDetails: {
            type: Type.OBJECT,
            properties: {
              spectralGating: { type: Type.STRING },
              prosodyNaturalness: { type: Type.STRING },
              breathPatterns: { type: Type.STRING },
              noiseFloor: { type: Type.STRING }
            }
          }
        },
        required: ["classification", "confidence", "threatLevel", "explanation", "dnaData", "technicalDetails", "signalIntegrity"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};