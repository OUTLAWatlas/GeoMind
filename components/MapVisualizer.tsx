import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapData, MapMarker } from '../types';
import { MapPin, Navigation, Clock, Activity } from 'lucide-react';

interface MapVisualizerProps {
  data: MapData | null;
  userLocation: { latitude: number; longitude: number } | null;
  onNavigate?: (placeName: string) => void;
}

export const MapVisualizer: React.FC<MapVisualizerProps> = ({ data, userLocation, onNavigate }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  
  // Use a ref for the callback to prevent effect re-execution
  const onNavigateRef = useRef(onNavigate);
  
  // Keep the ref updated
  useEffect(() => {
    onNavigateRef.current = onNavigate;
  }, [onNavigate]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Default center (San Francisco) if nothing else
    const defaultCenter: [number, number] = [37.7749, -122.4194];
    
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView(defaultCenter, 13);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      // Handle interactions with custom buttons inside Leaflet popups
      // Use the ref here to access the latest callback without binding it to the effect dependency
      const container = mapContainerRef.current;
      const handleClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target && target.classList.contains('navigate-btn')) {
             const placeName = target.getAttribute('data-place');
             if (placeName && onNavigateRef.current) {
                 onNavigateRef.current(placeName);
                 map.closePopup();
             }
        }
      };

      container.addEventListener('click', handleClick);

      // Cleanup listener on unmount
      return () => {
         container.removeEventListener('click', handleClick);
         if (mapInstanceRef.current) {
             mapInstanceRef.current.remove();
             mapInstanceRef.current = null;
             markersLayerRef.current = null;
             routeLayerRef.current = null;
         }
      };
    }
  }, []); // Empty dependency array ensures map is only initialized once

  // Update Map Data
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    
    // Safety check to ensure map is still initialized
    if (!map || !markersLayer) return;

    // Clear previous items
    markersLayer.clearLayers();
    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    // 1. Draw Route
    if (data?.route?.path && data.route.path.length > 0) {
      const routeColor = data.route.color === 'red' ? '#ef4444' : 
                         data.route.color === 'orange' ? '#f97316' : 
                         '#3b82f6'; // blue default
      
      try {
          routeLayerRef.current = L.polyline(data.route.path, {
            color: routeColor,
            weight: 6,
            opacity: 0.85,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);
          
          // Fit bounds to route
          map.fitBounds(L.latLngBounds(data.route.path), { padding: [60, 60] });
      } catch (e) {
          console.error("Error drawing route polyline", e);
      }
    }

    // 2. Draw Markers from API
    if (data?.markers) {
      data.markers.forEach(marker => {
        addCustomMarker(marker, markersLayer);
      });
    }

    // 3. Draw User Location if available
    if (userLocation) {
       addCustomMarker({
         lat: userLocation.latitude,
         lng: userLocation.longitude,
         title: "Your Location",
         description: "Current GPS Position",
         type: "user"
       }, markersLayer);
    }

    // 4. Center Map (Priority: Route > Markers > User Loc)
    if (data?.route?.path) {
         // Already handled by fitBounds
    } else if (data?.center) {
        map.flyTo(data.center, data.zoom || 14);
    } else if (data?.markers && data.markers.length > 0) {
        // If markers but no specific center, fit bounds to markers
        const group = L.featureGroup(markersLayer.getLayers() as L.Layer[]);
        if (group.getLayers().length > 0) {
            map.fitBounds(group.getBounds(), { padding: [50, 50] });
        }
    } else if (userLocation && (!data?.markers || data.markers.length === 0)) {
        // Only re-center on user if we don't have other data to look at
        map.setView([userLocation.latitude, userLocation.longitude], 15);
    }

  }, [data, userLocation]);

  // Helper to render React icon to HTML string for Leaflet DivIcon
  const addCustomMarker = (markerData: MapMarker, layer: L.LayerGroup) => {
     const isUser = markerData.type === 'user';
     const isStart = markerData.type === 'start';
     const isEnd = markerData.type === 'end';
     
     // Colors
     let bgClass = 'bg-indigo-500';
     if (isUser) bgClass = 'bg-blue-500 shadow-lg shadow-blue-500/50 ring-4 ring-white';
     else if (isStart) bgClass = 'bg-emerald-500';
     else if (isEnd) bgClass = 'bg-red-500';
     else bgClass = 'bg-indigo-600';

     const iconHtml = `
       <div class="relative flex items-center justify-center w-8 h-8 rounded-full ${bgClass} border-2 border-white shadow-md transition-transform hover:scale-110">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            ${isUser ? '<circle cx="12" cy="12" r="10"></circle>' : '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle>'}
          </svg>
       </div>
     `;

     const icon = L.divIcon({
       className: 'custom-marker-icon',
       html: iconHtml,
       iconSize: [32, 32],
       iconAnchor: [16, 32], // Tip of pin
       popupAnchor: [0, -36]
     });

     const leafletMarker = L.marker([markerData.lat, markerData.lng], { icon }).addTo(layer);

     // Create rich popup content with Action Button
     const popupContent = `
       <div class="p-3 font-sans min-w-[200px]">
         <h3 class="font-bold text-slate-800 text-sm mb-1">${markerData.title}</h3>
         ${markerData.description ? `<p class="text-xs text-slate-600 leading-snug mb-3">${markerData.description}</p>` : ''}
         ${!isUser ? `
            <button 
                class="navigate-btn w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition" 
                data-place="${markerData.title}"
            >
                Get Directions
            </button>
         ` : ''}
       </div>
     `;
     
     leafletMarker.bindPopup(popupContent);
  };

  return (
    <div className="w-full h-full relative bg-slate-100 overflow-hidden z-0 group">
      <div ref={mapContainerRef} className="absolute inset-0 z-0" />
      
      {/* Route Summary Overlay */}
      {data?.route && (data.route.distance || data.route.duration) && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[400] bg-white/90 backdrop-blur-sm shadow-lg rounded-full px-5 py-2.5 border border-slate-200 flex items-center gap-4 animate-in slide-in-from-top-4 fade-in duration-500">
             {data.route.duration && (
                 <div className="flex items-center gap-1.5">
                     <Clock size={16} className="text-indigo-600" />
                     <span className="text-sm font-bold text-slate-800">{data.route.duration}</span>
                 </div>
             )}
             {data.route.distance && (
                 <div className="flex items-center gap-1.5 pl-4 border-l border-slate-300">
                     <Navigation size={16} className="text-emerald-600" />
                     <span className="text-sm font-bold text-slate-800">{data.route.distance}</span>
                 </div>
             )}
          </div>
      )}

      {/* Attribution Overlay */}
      <div className="absolute bottom-1 right-1 bg-white/80 px-2 py-0.5 text-[10px] text-slate-500 rounded z-10 pointer-events-none">
        OpenStreetMap
      </div>
    </div>
  );
};