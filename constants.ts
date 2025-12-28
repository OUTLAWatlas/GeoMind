import { AgentMode } from './types';
import { Map, Globe, BrainCircuit } from 'lucide-react';

export const AGENT_CONFIGS = {
  [AgentMode.EXPLORER]: {
    label: 'Local Explorer',
    description: 'Maps, Directions, Traffic & Places',
    model: 'gemini-2.5-flash',
    icon: Map,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100',
    borderColor: 'border-emerald-200',
  },
  [AgentMode.RESEARCHER]: {
    label: 'Web Researcher',
    description: 'Searches the web for live info',
    model: 'gemini-3-flash-preview',
    icon: Globe,
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
    borderColor: 'border-blue-200',
  },
  [AgentMode.THINKER]: {
    label: 'Deep Thinker',
    description: 'Complex reasoning & chat',
    model: 'gemini-3-pro-preview',
    icon: BrainCircuit,
    color: 'text-violet-600',
    bgColor: 'bg-violet-100',
    borderColor: 'border-violet-200',
  },
};