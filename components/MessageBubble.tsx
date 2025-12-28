import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, AgentMode } from '../types';
import { AGENT_CONFIGS } from '../constants';
import { Bot, User, AlertCircle } from 'lucide-react';
import { PlaceCard } from './PlaceCard';
import { SourceCard } from './SourceCard';
import clsx from 'clsx';

interface MessageBubbleProps {
  message: Message;
  onNavigate?: (placeName: string) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onNavigate }) => {
  const isUser = message.role === 'user';
  const isModel = message.role === 'model';
  
  // Determine agent styling if it's a model message
  const agentConfig = message.modeUsed ? AGENT_CONFIGS[message.modeUsed] : AGENT_CONFIGS[AgentMode.THINKER];

  return (
    <div className={clsx("flex w-full mb-6", isUser ? "justify-end" : "justify-start")}>
      <div className={clsx("flex max-w-[85%] md:max-w-[75%]", isUser ? "flex-row-reverse" : "flex-row")}>
        
        {/* Avatar */}
        <div className={clsx(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm mx-3 mt-1",
          isUser ? "bg-slate-700 text-white" : "bg-white border border-gray-200"
        )}>
          {isUser ? <User size={16} /> : <Bot size={18} className={agentConfig.color} />}
        </div>

        <div className="flex flex-col">
           {/* Agent Label (Only for Model) */}
           {isModel && message.modeUsed && (
             <span className={clsx("text-xs font-semibold mb-1 ml-1", agentConfig.color)}>
               {agentConfig.label}
             </span>
           )}

            {/* Bubble */}
            <div className={clsx(
              "px-5 py-3.5 rounded-2xl shadow-sm text-sm leading-relaxed",
              isUser 
                ? "bg-slate-800 text-white rounded-tr-none" 
                : "bg-white border border-gray-200 text-slate-800 rounded-tl-none",
              message.isError && "border-red-300 bg-red-50 text-red-800"
            )}>
              {message.isError ? (
                  <div className="flex items-center gap-2">
                      <AlertCircle size={16} />
                      <span>{message.text}</span>
                  </div>
              ) : (
                <div className="prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-li:my-0 break-words">
                  <ReactMarkdown 
                      components={{
                          a: ({node, ...props}) => <a {...props} className="text-blue-500 hover:underline" target="_blank" rel="noreferrer" />
                      }}
                  >
                      {message.text}
                  </ReactMarkdown>
                </div>
              )}
            </div>

            {/* Grounding Content (Maps/Search) */}
            {isModel && message.groundingChunks && message.groundingChunks.length > 0 && (
              <div className="mt-3 grid gap-2">
                {/* Check for Maps Data */}
                {message.groundingChunks.some(c => c.maps) && (
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {message.groundingChunks.filter(c => c.maps).map((chunk, i) => (
                        <PlaceCard key={i} chunk={chunk} onNavigate={onNavigate} />
                      ))}
                   </div>
                )}
                
                {/* Check for Web Data */}
                {message.groundingChunks.some(c => c.web) && (
                   <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100">
                      <h5 className="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Sources</h5>
                      <div className="grid grid-cols-1 gap-2">
                        {message.groundingChunks.filter(c => c.web).map((chunk, i) => (
                            <SourceCard key={i} chunk={chunk} />
                        ))}
                      </div>
                   </div>
                )}
              </div>
            )}

            {/* Timestamp */}
            <span className={clsx(
                "text-[10px] mt-1 opacity-50",
                isUser ? "text-right mr-1" : "text-left ml-1"
            )}>
                {new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </span>
        </div>
      </div>
    </div>
  );
};