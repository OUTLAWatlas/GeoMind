import React from 'react';
import { Globe, ExternalLink } from 'lucide-react';
import { GroundingChunk } from '../types';

interface SourceCardProps {
  chunk: GroundingChunk;
}

export const SourceCard: React.FC<SourceCardProps> = ({ chunk }) => {
  const webData = chunk.web;
  if (!webData) return null;

  const title = webData.title || "Web Source";
  const uri = webData.uri;

  return (
    <a 
      href={uri} 
      target="_blank" 
      rel="noopener noreferrer"
      className="block bg-white rounded-lg border border-blue-100 p-3 mb-2 hover:bg-blue-50 transition group"
    >
      <div className="flex items-center gap-3">
        <div className="bg-blue-100 p-1.5 rounded-md group-hover:bg-white transition">
            <Globe className="w-4 h-4 text-blue-600" />
        </div>
        <div className="overflow-hidden">
            <h4 className="text-sm font-medium text-gray-800 truncate pr-4">{title}</h4>
            <p className="text-xs text-blue-500 truncate">{uri}</p>
        </div>
        <ExternalLink className="w-3 h-3 text-gray-400 ml-auto opacity-0 group-hover:opacity-100 transition" />
      </div>
    </a>
  );
};
