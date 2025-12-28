import React, { useState, useRef, useEffect } from 'react';
import { Send, Map as MapIcon, Search, Sparkles, Navigation, Locate, AlertCircle, Car, Coffee, Compass, ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';
import { AgentMode, Message, LocationState, MapData } from './types';
import { AGENT_CONFIGS } from './constants';
import { sendMessageToGemini } from './services/geminiService';
import { MessageBubble } from './components/MessageBubble';
import { MapVisualizer } from './components/MapVisualizer';
import clsx from 'clsx';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I'm GeoMind. I can help you find local places, research topics on the web, or solve complex problems. Ask me for directions or places nearby!",
      timestamp: Date.now(),
      modeUsed: AgentMode.THINKER
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentMode, setCurrentMode] = useState<AgentMode>(AgentMode.THINKER);
  const [location, setLocation] = useState<LocationState>({ coords: null, error: null, loading: false });
  const [activeMapData, setActiveMapData] = useState<MapData | null>(null);
  const [showMapMobile, setShowMapMobile] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Request location when switching to Explorer mode
  useEffect(() => {
    if (currentMode === AgentMode.EXPLORER && !location.coords && !location.loading) {
      setLocation(prev => ({ ...prev, loading: true, error: null }));
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setLocation({
              coords: {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
              },
              error: null,
              loading: false
            });
          },
          (error) => {
            setLocation({
              coords: null,
              error: "Location access denied. Maps results may be less accurate.",
              loading: false
            });
          }
        );
      } else {
        setLocation({ coords: null, error: "Geolocation not supported", loading: false });
      }
    }
  }, [currentMode, location.coords, location.loading]);

  const handleSendMessage = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const textToSend = overrideText || inputText;
    
    if (!textToSend.trim() || isLoading) return;

    // Switch to Explorer automatically if map keywords are detected and not already in Explorer/Researcher
    let modeToUse = currentMode;
    const lowerText = textToSend.toLowerCase();
    if (currentMode === AgentMode.THINKER && (lowerText.includes('map') || lowerText.includes('direction') || lowerText.includes('traffic') || lowerText.includes('where is'))) {
        modeToUse = AgentMode.EXPLORER;
        setCurrentMode(AgentMode.EXPLORER);
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: textToSend,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await sendMessageToGemini(userMsg.text, modeToUse, location, messages);
      
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text,
        timestamp: Date.now(),
        groundingChunks: response.groundingChunks,
        modeUsed: modeToUse,
        mapData: response.mapData
      };
      
      setMessages(prev => [...prev, botMsg]);

      // If we got new map data, update the map view and show it
      if (response.mapData) {
          setActiveMapData(response.mapData);
          setShowMapMobile(true); // Bring map to front on mobile
      }

    } catch (error) {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "Sorry, I encountered an error processing your request. Please check your API key or internet connection.",
        timestamp: Date.now(),
        isError: true,
        modeUsed: modeToUse
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNavigate = (placeName: string) => {
      // Trigger a direction request
      // If we have user location, prompts "from my location", else just "to X"
      const prompt = `Directions to ${placeName}${location.coords ? ' from my current location' : ''}`;
      
      // We manually toggle to Explorer mode if not already
      if (currentMode !== AgentMode.EXPLORER) setCurrentMode(AgentMode.EXPLORER);
      
      handleSendMessage(undefined, prompt);
      
      // On mobile, switch back to chat to see the instructions being generated
      if (window.innerWidth < 768) {
          setShowMapMobile(false);
      }
  };

  const activeConfig = AGENT_CONFIGS[currentMode];

  // Suggestions
  const renderSuggestions = () => {
      if (messages.length > 3) return null;
      let suggestions: { icon: any, text: string, label: string }[] = [];

      if (currentMode === AgentMode.EXPLORER) {
          suggestions = [
              { icon: Compass, text: "Directions to the nearest gas station", label: "Nearest Gas Station" },
              { icon: Car, text: "What's the traffic like on I-5?", label: "Traffic Check" },
              { icon: Coffee, text: "Find top rated coffee shops near me", label: "Coffee Nearby" },
          ];
      } else if (currentMode === AgentMode.RESEARCHER) {
          suggestions = [
              { icon: Search, text: "Latest technology news today", label: "Tech News" },
              { icon: Sparkles, text: "Trending movies this week", label: "Trending Movies" },
          ];
      }
      if (suggestions.length === 0) return null;

      return (
          <div className="px-6 pb-2">
              <p className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide ml-1">Quick Actions</p>
              <div className="flex flex-wrap gap-2">
                  {suggestions.map((s, i) => (
                      <button
                          key={i}
                          onClick={() => handleSendMessage(undefined, s.text)}
                          disabled={isLoading}
                          className="flex items-center gap-2 bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-600 px-3 py-2 rounded-xl text-sm transition-all shadow-sm"
                      >
                          <s.icon size={14} className="text-indigo-500" />
                          {s.label}
                      </button>
                  ))}
              </div>
          </div>
      );
  };

  return (
    <div className="flex h-full flex-col md:flex-row bg-slate-50 font-sans overflow-hidden">
      
      {/* MAP PANE - Hidden on mobile unless toggled, always visible on desktop (60% width) */}
      <div className={clsx(
          "absolute md:relative inset-0 md:inset-auto md:w-[60%] lg:w-[65%] h-full z-0 md:z-auto transition-transform duration-300 ease-in-out",
          showMapMobile ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
          <MapVisualizer 
            data={activeMapData} 
            userLocation={location.coords} 
            onNavigate={handleNavigate}
          />
          
          {/* Mobile Back Button (Map -> Chat) */}
          <button 
            onClick={() => setShowMapMobile(false)}
            className="md:hidden absolute top-4 left-4 z-[400] bg-white text-slate-700 p-2.5 rounded-full shadow-lg border border-slate-200"
          >
             <ChevronLeft size={20} />
          </button>
      </div>

      {/* CHAT PANE - Full width on mobile, 40% on desktop */}
      <div className={clsx(
          "flex flex-col h-full w-full md:w-[40%] lg:w-[35%] bg-slate-50 border-l border-slate-200 z-10 transition-transform duration-300",
          showMapMobile ? "translate-x-full md:translate-x-0" : "translate-x-0"
      )}>
          
          {/* Header */}
          <header className="flex-none bg-white border-b border-slate-200 px-4 py-3 shadow-sm z-20 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="bg-indigo-600 p-1.5 rounded-lg">
                    <Navigation className="text-white w-4 h-4" />
                </div>
                <div>
                    <h1 className="text-lg font-bold text-slate-800 tracking-tight leading-none">GeoMind</h1>
                    <p className="text-[10px] text-slate-500 font-medium">Map Intelligence</p>
                </div>
            </div>
            
            <div className="flex items-center gap-2">
                {/* Mobile Toggle Button (Chat -> Map) */}
                <button 
                    onClick={() => setShowMapMobile(true)}
                    className="md:hidden flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg text-xs font-semibold"
                >
                    <MapIcon size={14} /> Map
                </button>

                <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                    <Locate className={clsx("w-3 h-3", location.coords ? "text-emerald-500" : "text-slate-400")} />
                    {location.loading ? "..." : location.coords ? "On" : "Off"}
                </div>
            </div>
          </header>

          {/* Messages */}
          <main className="flex-1 overflow-y-auto p-4 scroll-smooth">
            <div className="flex flex-col justify-end min-h-full">
               {messages.map((msg) => (
                 <MessageBubble 
                    key={msg.id} 
                    message={msg} 
                    onNavigate={handleNavigate}
                 />
               ))}
               {isLoading && (
                 <div className="flex items-center gap-2 text-slate-400 text-sm ml-4 mb-4">
                   <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                   <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100" />
                   <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200" />
                 </div>
               )}
               <div ref={messagesEndRef} />
            </div>
          </main>

          {/* Footer Input */}
          <footer className="flex-none bg-white border-t border-slate-200 p-3 pb-5 z-20">
            {renderSuggestions()}
            
            <div className="px-2">
                {/* Mode Tabs */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-3">
                    {(Object.keys(AGENT_CONFIGS) as AgentMode[]).map((mode) => {
                        const config = AGENT_CONFIGS[mode];
                        const isActive = currentMode === mode;
                        const Icon = config.icon;
                        return (
                            <button
                                key={mode}
                                onClick={() => setCurrentMode(mode)}
                                className={clsx(
                                    "flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition-all duration-200",
                                    isActive 
                                        ? "bg-white text-slate-900 shadow-sm ring-1 ring-black/5" 
                                        : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                                )}
                            >
                                <Icon size={14} className={isActive ? config.color : "text-slate-400"} />
                                <span className="hidden sm:inline">{config.label}</span>
                            </button>
                        );
                    })}
                </div>

                <form onSubmit={handleSendMessage} className="relative group">
                    <div className="relative flex items-center bg-white rounded-xl shadow-sm border border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                        <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder={`Ask ${activeConfig.label}...`}
                            className="flex-1 bg-transparent px-4 py-3 outline-none text-sm text-slate-800 placeholder-slate-400"
                            disabled={isLoading}
                        />
                        <button 
                            type="submit"
                            disabled={!inputText.trim() || isLoading}
                            className={clsx(
                                "mr-1.5 p-2 rounded-lg transition-all disabled:opacity-50",
                                inputText.trim() ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400"
                            )}
                        >
                            <Send size={16} />
                        </button>
                    </div>
                </form>
            </div>
          </footer>
      </div>
    </div>
  );
}