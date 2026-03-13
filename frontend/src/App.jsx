import { useState, useRef, useEffect } from 'react';
import { PlayCircle, Image as ImageIcon, CheckCircle, XCircle, Loader2, Library, X } from 'lucide-react';
import { submitVideosRequest, pollTaskStatus, saveVideoToHistory, getPropertyHistory, deleteProperty } from './services/api';
import './index.css';

function App() {
  const [seedreamKey, setSeedreamKey] = useState(import.meta.env.VITE_SEEDREAM_KEY || '');
  const [seedanceKey, setSeedanceKey] = useState(import.meta.env.VITE_SEEDANCE_KEY || '');
  const [propertyName, setPropertyName] = useState('');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [normalize, setNormalize] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  
  const [videos, setVideos] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState(null);
  
  // History Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [expandedProperty, setExpandedProperty] = useState(null);
  
  const pollingIntervals = useRef({});
  const hasTriggeredRef = useRef(new Set());

  // Fetch history when sidebar opens
  useEffect(() => {
    if (isSidebarOpen) {
      loadHistory();
    }
  }, [isSidebarOpen]);

  const loadHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const data = await getPropertyHistory();
      setHistoryData(data.properties || []);
    } catch (err) {
      console.error("Failed to load history", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleDeleteProperty = async (propertyName) => {
    if (!window.confirm(`Are you sure you want to delete all videos for "${propertyName}"? This cannot be undone.`)) return;
    try {
      await deleteProperty(propertyName);
      setExpandedProperty(null);
      loadHistory(); // Refresh the list
    } catch (err) {
      console.error("Failed to delete property:", err);
      alert('Failed to delete property. Please try again.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGlobalError(null);
    setIsSubmitting(true);

    const urls = urlInput.split('\n').map(u => u.trim()).filter(Boolean);
    
    // Convert files to base64 data URIs
    const filePromises = selectedFiles.map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    try {
      const fileDataUrls = await Promise.all(filePromises);
      const combinedImages = [...urls, ...fileDataUrls];

      if (!combinedImages.length) {
        setGlobalError("Please enter at least one URL or upload an image.");
        setIsSubmitting(false);
        return;
      }

      // 1. Send URLs and/or Base64 data to Python backend
      const response = await submitVideosRequest(seedreamKey, seedanceKey, combinedImages, aspectRatio, normalize);
      
      // 2. Map resulting tasks immediately to UI state
      const newTasks = [
        ...response.videos.map(v => ({ ...v, uiStatus: 'running', finalUrl: null })),
        ...response.failed_images.map(f => ({ ...f, uiStatus: 'failed', finalUrl: null }))
      ];
      
      setVideos(newTasks);
      
      // 3. Kick off polling for successful submissions
      response.videos.forEach(v => {
        if (v.task_id) {
            hasTriggeredRef.current.delete(v.task_id); // Reset lock
            startPolling(v.task_id, v.fileName);
        }
      });

    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const startPolling = (taskId, fileName) => {
    // Clear any existing poll for this task
    if (pollingIntervals.current[taskId]) {
      clearInterval(pollingIntervals.current[taskId]);
    }

    const poll = async () => {
      try {
        const rawResponse = await pollTaskStatus(taskId, seedanceKey);
        // BytePlus might return { status: 'running' } or { data: { status: 'running' } }
        const actualData = rawResponse.data || rawResponse; 
        const status = actualData.status || 'unknown';
        
        console.log(`Task ${taskId} status: ${status}`);

        setVideos(prev => prev.map(v => {
          if (v.task_id === taskId) {
            if (status === 'succeeded') {
              // The safest, least error-prone approach: just grab whatever string we can find
              // and if it's an object, dump it raw so it doesn't crash React.
              let extractedUrl = "";
              try {
                // If .result doesn't exist, JSON.stringify returns undefined. 
                // So we stringify the whole actualData payload to guarantee it's a string
                extractedUrl = JSON.stringify(actualData) || "";
                
                // Attempt to auto-download if a true URL is found inside
                if (extractedUrl.includes("http")) {
                   const match = extractedUrl.match(/https?:\/\/[^\s"']+/);
                   if (match) {
                     extractedUrl = match[0];
                     // Ironclad lock: Only auto-save and auto-open ONCE per taskId
                     if (!hasTriggeredRef.current.has(taskId)) {
                       hasTriggeredRef.current.add(taskId);
                       
                       // Auto-save to database if property name provided
                       if (propertyName.trim()) {
                         saveVideoToHistory(propertyName.trim(), fileName, extractedUrl);
                       }
                       // Trigger automatic download
                       window.open(extractedUrl, '_blank');
                     }
                   }
                }
              } catch(e) {
                extractedUrl = "Could not parse result: " + String(e);
              }
              return { ...v, uiStatus: 'succeeded', finalUrl: extractedUrl };
            }
            if (status === 'failed' || status === 'unknown') {
              let errorStr = actualData.error?.message;
              if (!errorStr) {
                try {
                   errorStr = JSON.stringify(actualData);
                } catch(e) {
                   errorStr = "Raw BytePlus Failure Response (Unparseable)";
                }
              }
              return { ...v, uiStatus: 'failed', error: errorStr };
            }
          }
          return v;
        }));

        // Stop polling if done
        if (status === 'succeeded' || status === 'failed') {
          clearInterval(pollingIntervals.current[taskId]);
          delete pollingIntervals.current[taskId];
        }

      } catch (err) {
        console.error(`Polling error for ${taskId}:`, err);
        // We do not stop polling purely on a network hiccup
      }
    };

    // Initial check immediately, then every 10 seconds
    poll();
    pollingIntervals.current[taskId] = setInterval(poll, 10000);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'running': return <Loader2 className="animate-spin text-brand-blue" />;
      case 'succeeded': return <CheckCircle className="text-emerald-500" />;
      case 'failed': return <XCircle className="text-red-500" />;
      default: return <ImageIcon className="text-gray-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans p-8 relative overflow-hidden">
      
      {/* HEADER & VAULT BUTTON */}
      <header className="max-w-5xl mx-auto mb-12 relative flex flex-col items-center">
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="absolute left-0 top-0 flex items-center gap-2 bg-neutral-900 border border-neutral-800 hover:border-brand-blue/50 hover:bg-neutral-800 text-neutral-300 px-4 py-2 rounded-xl transition-all shadow-lg text-sm font-medium"
        >
          <Library className="w-4 h-4 text-brand-blue" />
          Property Vault
        </button>
        
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-brand-light to-brand-blue bg-clip-text text-transparent mb-4 drop-shadow-md mt-14 md:mt-0">
          Avacasa Video Studio
        </h1>
      </header>

      <main className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* INPUT FORM */}
        <div className="lg:col-span-4 bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-2xl">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label className="block text-sm font-medium text-neutral-400 mb-2">Property Name (Optional)</label>
              <input 
                type="text" 
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
                value={propertyName} 
                onChange={(e) => setPropertyName(e.target.value)}
                placeholder="e.g. 123 Luxury Villa..."
              />
              <p className="text-xs text-neutral-500 mt-2">Videos will be saved to History under this name.</p>
            </div>

            <div className="border-t border-neutral-800 my-2"></div>

            <div>
              <label className="block text-sm font-medium text-neutral-400 mb-2">Seedance API Key (Required)</label>
              <input 
                type="password" 
                required
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
                value={seedanceKey}  
                onChange={(e) => setSeedanceKey(e.target.value)}
                placeholder="ab7bc6a8-..."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-neutral-400 mb-2">Seedream API Key (Optional)</label>
              <input 
                 type="password" 
                 className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
                 value={seedreamKey} 
                 onChange={(e) => setSeedreamKey(e.target.value)}
                 placeholder="dd0938ca-..."
              />
               <p className="text-xs text-neutral-500 mt-2">Only needed if sending &gt; 4 images for upscaling.</p>
            </div>

            <div className="border-t border-neutral-800 my-2"></div>

            <div>
              <label className="block text-sm font-medium text-neutral-400 mb-2">Video Aspect Ratio</label>
              <select
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue text-neutral-100 appearance-none"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
              >
                <option value="9:16">9:16 (Vertical Reels / Shorts)</option>
                <option value="16:9">16:9 (Horizontal Widescreen)</option>
                <option value="4:3">4:3 (Standard TV / iPad)</option>
                <option value="3:4">3:4 (Portrait Feed)</option>
                <option value="1:1">1:1 (Square Social Post)</option>
                <option value="adaptive">Adaptive (Match Source Image)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-400 mb-2">Image Enhancement</label>
              <div className="flex items-center justify-between bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3">
                <div>
                  <p className="text-sm text-neutral-200">Clean & Enhance Images</p>
                  <p className="text-xs text-neutral-500 mt-1">Removes logos, watermarks & enhances quality</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNormalize(!normalize)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    normalize ? 'bg-brand-blue' : 'bg-neutral-700'
                  }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    normalize ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </button>
              </div>
              {normalize && <p className="text-xs text-amber-400/80 mt-2">⚠ Requires Seedream API key & activated model</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-400 mb-2">Upload Local Images</label>
              <input 
                type="file" 
                multiple 
                accept="image/*"
                onChange={(e) => setSelectedFiles(Array.from(e.target.files))}
                className="w-full text-sm text-neutral-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-neutral-800 file:text-white hover:file:bg-neutral-700 cursor-pointer transition-colors"
              />
              {selectedFiles.length > 0 && <p className="text-xs text-emerald-400 mt-2">{selectedFiles.length} file(s) selected.</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-400 mb-2">Or Paste Image URLs</label>
              <textarea 
                className="w-full h-48 bg-neutral-950 border border-neutral-800 rounded-lg p-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-blue"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste one URL per line...&#x0a;https://drive.google.com/...&#x0a;https://storage.google.com/..."
              />
            </div>

            <button 
              type="submit" 
              disabled={isSubmitting}
              className={`mt-4 w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-white transition-all
                ${isSubmitting ? 'bg-brand-blue/50 cursor-not-allowed' : 'bg-brand-blue hover:bg-brand-blue/90 hover:scale-[1.02] shadow-lg shadow-brand-blue/20'}`}
            >
              {isSubmitting ? (
                <><Loader2 className="animate-spin w-5 h-5" /> Submitting Tasks...</>
              ) : (
                <><PlayCircle className="w-5 h-5" /> Generate Videos</>
              )}
            </button>
            {globalError && <div className="text-red-400 text-sm mt-2 text-center">{globalError}</div>}
          </form>
        </div>

        {/* RESULTS GRID */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {videos.length === 0 ? (
               <div className="md:col-span-2 border-2 border-dashed border-neutral-800 rounded-2xl flex flex-col items-center justify-center py-24 text-neutral-500">
                  <ImageIcon className="w-16 h-16 mb-4 opacity-50" />
                  <p>No tasks submitted yet.</p>
               </div>
            ) : videos.map((v, i) => (
              <div key={i} className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
                
                {/* Visualizer Area */}
                <div className="h-48 bg-neutral-950 relative flex items-center justify-center shrink-0 border-b border-neutral-800 p-4">
                  {v.uiStatus === 'succeeded' ? (
                     <div className="flex flex-col items-center text-emerald-500">
                        <CheckCircle className="w-12 h-12 mb-2" />
                        <span className="text-xs uppercase font-bold tracking-wider">Generated!</span>
                        <p className="mt-2 text-[10px] text-neutral-500 text-center">Video should open automatically.</p>
                     </div>
                  ) : v.uiStatus === 'running' ? (
                     <div className="flex flex-col items-center text-brand-light">
                        <div className="relative">
                           <div className="absolute inset-0 border-t-2 border-brand-blue rounded-full animate-spin"></div>
                           <Loader2 className="w-10 h-10 animate-spin opacity-50" />
                        </div>
                        <span className="mt-4 text-xs font-mono font-medium tracking-widest uppercase animate-pulse">Generating</span>
                     </div>
                  ) : v.uiStatus === 'failed' ? (
                     <div className="text-red-500/50 flex flex-col items-center">
                        <XCircle className="w-12 h-12 mb-2" />
                        <span className="text-xs uppercase font-bold tracking-wider">Failed</span>
                     </div>
                  ) : null}
                </div>

                {/* Info Panel */}
                <div className="p-5 grow flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                       <h3 className="font-mono text-sm truncate w-[80%] text-neutral-300" title={v.fileName}>{v.fileName}</h3>
                       {getStatusIcon(v.uiStatus)}
                    </div>
                    {v.task_id && (
                       <p className="font-mono text-xs text-neutral-500 mb-1">ID: {v.task_id.split('-').pop()}</p>
                    )}
                    {v.normalized && <span className="inline-block px-2 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] rounded mb-3">2K Upscaled</span>}
                  </div>
                  
                  {v.error && (
                    <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 break-all font-mono">
                      {typeof v.error === 'string' && v.error.includes('ModelNotOpen') 
                          ? 'Error: API Model not yet activated in BytePlus console.' 
                          : v.error}
                    </div>
                  )}

                  {v.uiStatus === 'succeeded' && v.finalUrl && (
                    <div className="mt-4">
                      <p className="text-xs text-neutral-400 mb-1">Raw Output Link:</p>
                      <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-[10px] font-mono text-brand-light break-all overflow-auto max-h-32 shadow-inner">
                        {v.finalUrl}
                      </div>

                      {v.finalUrl.startsWith('http') && (
                        <a 
                           href={v.finalUrl} 
                           download 
                           target="_blank" 
                           rel="noreferrer"
                           className="mt-3 block w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-center text-sm rounded-lg transition-colors font-medium border border-neutral-700"
                        >
                           Force Download Again
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* HISTORY OVERLAY / SIDEBAR */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsSidebarOpen(false)}
          ></div>
          
          {/* Drawer */}
          <div className="relative w-full max-w-md h-full bg-neutral-900 border-l border-neutral-800 shadow-2xl flex flex-col animate-in slide-in-from-right">
            <div className="flex items-center justify-between p-6 border-b border-neutral-800">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Library className="w-5 h-5 text-brand-blue" />
                Property Vault
              </h2>
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-neutral-400 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grow override-scrollbar">
              {isLoadingHistory ? (
                <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-brand-blue opacity-50" /></div>
              ) : historyData.length === 0 ? (
                <div className="text-center py-12 text-neutral-500 text-sm">
                  <Library className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  No properties saved yet.<br/>Generate videos with a Property Name to auto-save them here.
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  {historyData.map((prop, i) => (
                    <div key={i} className="bg-neutral-950 border border-neutral-800 rounded-xl overflow-hidden">
                      <div className="flex items-center">
                        <button 
                          onClick={() => setExpandedProperty(expandedProperty === prop.name ? null : prop.name)}
                          className="flex-1 text-left bg-brand-blue/10 hover:bg-brand-blue/20 border-b border-brand-blue/20 px-4 py-4 font-semibold text-brand-light flex justify-between items-center transition-colors"
                        >
                          <span>{prop.name}</span>
                          <span className="text-xs px-2 py-1 bg-brand-blue/20 rounded-full text-brand-light">
                            {prop.videos.length} video{prop.videos.length !== 1 ? 's' : ''}
                          </span>
                        </button>
                        <button
                          onClick={() => handleDeleteProperty(prop.name)}
                          className="px-3 py-4 bg-red-950/50 hover:bg-red-900/60 border-b border-red-900/30 text-red-400 hover:text-red-300 transition-colors text-xs font-medium"
                          title={`Delete ${prop.name}`}
                        >
                          ✕
                        </button>
                      </div>
                      
                      {expandedProperty === prop.name && (
                        <div className="p-4 flex flex-col gap-3 animate-in slide-in-from-top-2 duration-200">
                          {prop.videos.map((vid, j) => (
                            <div key={j} className="bg-neutral-900 p-3 rounded-lg border border-neutral-800 flex justify-between items-center group hover:border-neutral-700 transition-colors">
                              <div className="truncate pr-4 flex-1">
                                <p className="text-xs font-mono text-neutral-300 truncate" title={vid.fileName}>{vid.fileName}</p>
                                <p className="text-[10px] text-neutral-500 mt-1">{new Date(vid.createdAt).toLocaleDateString()}</p>
                              </div>
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => {
                                    navigator.clipboard.writeText(vid.videoUrl);
                                    alert('Link copied!');
                                  }}
                                  className="text-xs px-2 py-1 bg-neutral-800 hover:bg-neutral-700 rounded text-neutral-300 transition-colors"
                                >
                                  Copy
                                </button>
                                <a 
                                  href={vid.videoUrl} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="text-xs px-2 py-1 bg-brand-blue hover:bg-brand-blue/80 rounded text-white transition-colors"
                                >
                                  View
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
