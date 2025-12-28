import React from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { GroundingChunk } from '../types';

interface PlaceCardProps {
  chunk: GroundingChunk;
  onNavigate?: (placeName: string) => void;
}

export const PlaceCard: React.FC<PlaceCardProps> = ({ chunk, onNavigate }) => {
  const mapData = chunk.maps;

  if (!mapData) return null;

  const title = mapData.title || "Unknown Place";
  const uri = mapData.uri;
  const snippet = mapData.placeAnswerSources?.reviewSnippets?.[0]?.content;
  
  return (
    <div className="bg-white rounded-xl shadow-sm border border-emerald-100 p-4 mb-3 transition hover:shadow-md">
      <div className="flex justify-between items-start">
        <div className="flex items-start gap-3">
            <div className="bg-emerald-100 p-2 rounded-lg">
                <MapPin className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
                <h4 className="font-semibold text-gray-900">{title}</h4>
                {snippet && (
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2 italic">"{snippet}"</p>
                )}
            </div>
        </div>
      </div>
      
      <div className="flex gap-2 mt-3">
        {onNavigate && (
            <button 
                onClick={() => onNavigate(title)}
                className="flex-1 flex items-center justify-center gap-2 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 transition shadow-sm"
            >
                <Navigation className="w-4 h-4" />
                Get Directions
            </button>
        )}
        
        {uri && (
            <a 
                href={uri} 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-3 py-2 bg-emerald-50 text-emerald-700 text-sm font-medium rounded-lg hover:bg-emerald-100 transition border border-emerald-200"
                title="Open in Google Maps"
            >
                <MapPin className="w-4 h-4" />
            </a>
        )}
      </div>
    </div>
  );
};