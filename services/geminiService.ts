import { GoogleGenAI, Tool } from "@google/genai";
import { AgentMode, LocationState, Message, GroundingChunk, MapData } from "../types";
import { AGENT_CONFIGS } from "../constants";

// Helper to get the API client
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable is missing.");
  }
  return new GoogleGenAI({ apiKey });
};

export const sendMessageToGemini = async (
  prompt: string,
  mode: AgentMode,
  location: LocationState,
  history: Message[]
): Promise<{ text: string; groundingChunks?: GroundingChunk[]; mapData?: MapData }> => {
  const ai = getClient();
  const config = AGENT_CONFIGS[mode];
  const modelName = config.model;

  // Prepare tools based on mode
  let tools: Tool[] | undefined = undefined;
  let toolConfig: any | undefined = undefined;

  if (mode === AgentMode.EXPLORER) {
    // Maps Grounding - Only supported in gemini-2.5 series
    tools = [{ googleMaps: {} }];
    
    // Pass location if available
    if (location.coords) {
      toolConfig = {
        retrievalConfig: {
          latLng: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          },
        },
      };
    }
  } else if (mode === AgentMode.RESEARCHER) {
    // Search Grounding - Recommended with gemini-3-flash-preview
    tools = [{ googleSearch: {} }];
  }
  
  const historyContext = history.slice(-5).map(m => `${m.role === 'user' ? 'User' : 'Model'}: ${m.text}`).join('\n');
  const fullPrompt = history.length > 0 
    ? `Previous conversation context:\n${historyContext}\n\nCurrent Request: ${prompt}`
    : prompt;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: fullPrompt,
      config: {
        tools,
        toolConfig,
        // System instructions tailored for specific capabilities + Map Data Generation
        systemInstruction: mode === AgentMode.EXPLORER 
            ? `You are an expert local guide and navigator powered by Google Maps.
               Capabilities:
               1. Route Planning: Provide clear text directions, estimated travel times, and distance.
               2. Live Traffic: Mention traffic conditions (heavy, moderate, light).
               3. POI: Find places and details.
               
               IMPORTANT: VISUALIZATION DATA
               If the user asks about locations, places, or directions, you MUST generate a JSON block at the very end of your response to visualize it on the map.
               Use this exact format inside triple backticks:
               \`\`\`json
               {
                 "center": [lat, lng],
                 "zoom": 13,
                 "markers": [
                   {"lat": 12.34, "lng": 56.78, "title": "Place Name", "description": "Short snippet", "type": "poi"}
                 ],
                 "route": {
                   "path": [[lat, lng], [lat, lng], ...],
                   "color": "blue", // use 'red' for heavy traffic, 'orange' for moderate, 'blue' for clear
                   "distance": "5 miles",
                   "duration": "15 mins"
                 }
               }
               \`\`\`
               For routes:
               - Ensure 'path' contains enough coordinates for a smooth line.
               - Always include 'distance' and 'duration' in the route object if calculating a route.
               For POIs, provide accurate coordinates.
               `
            : undefined
      },
    });

    let text = response.text || "I couldn't generate a text response.";
    let mapData: MapData | undefined = undefined;

    // Parse JSON block for Map Data
    const jsonMatch = text.match(/```json\s*({[\s\S]*?})\s*```/);
    if (jsonMatch && jsonMatch[1]) {
        try {
            mapData = JSON.parse(jsonMatch[1]);
            // Remove the JSON block from the visible text to keep it clean
            text = text.replace(jsonMatch[0], '').trim();
        } catch (e) {
            console.error("Failed to parse map data JSON", e);
        }
    }
    
    // Extract grounding chunks
    const candidate = response.candidates?.[0];
    const groundingMetadata = candidate?.groundingMetadata;
    const groundingChunks = groundingMetadata?.groundingChunks as GroundingChunk[] | undefined;

    return { text, groundingChunks, mapData };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};