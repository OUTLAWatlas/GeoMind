export enum AgentMode {
  EXPLORER = 'EXPLORER', // Maps - gemini-2.5-flash
  RESEARCHER = 'RESEARCHER', // Search - gemini-3-flash-preview
  THINKER = 'THINKER', // Chat - gemini-3-pro-preview
}

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
  maps?: {
    uri?: string;
    title?: string;
    placeAnswerSources?: {
        reviewSnippets?: {
            content?: string;
            author?: string;
        }[];
    };
  };
}

export interface MapMarker {
  lat: number;
  lng: number;
  title: string;
  description?: string;
  type?: 'default' | 'user' | 'poi' | 'start' | 'end';
}

export interface MapRoute {
  path: [number, number][]; // Array of [lat, lng]
  color?: string; // Hex or css name
  summary?: string;
  distance?: string; // e.g., "5.2 miles"
  duration?: string; // e.g., "15 mins"
}

export interface MapData {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  route?: MapRoute;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  groundingChunks?: GroundingChunk[];
  modeUsed?: AgentMode;
  isError?: boolean;
  mapData?: MapData; // Optional map data associated with the message
}

export interface LocationState {
  coords: {
    latitude: number;
    longitude: number;
  } | null;
  error: string | null;
  loading: boolean;
}