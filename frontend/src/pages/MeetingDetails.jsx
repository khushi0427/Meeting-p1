import { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { ArrowLeft, Clock, FileAudio, RefreshCw, PieChart, Info, CheckSquare, Target, Send, User, Bot, Loader2, LayoutDashboard, ListTodo, FileText, MessageSquare, PlayCircle, Edit2, Calendar, Save, X, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const MeetingDetails = () => {
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);

  // Tab State Management
  const [activeTab, setActiveTab] = useState('overview'); // overview, action_items, transcript, ask_ai

  // Chat/Ask UI State
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Action Items State
  const [editingTask, setEditingTask] = useState(null); // { taskIndex }
  const [newDeadline, setNewDeadline] = useState('');

  const sendChatMessage = async (e) => {
    e?.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = { role: 'user', content: chatInput, sources: [] };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const { data } = await axios.post('http://localhost:5000/api/meetings/chat', {
        question: userMsg.content,
        meetingId: meeting._id
      }, { headers: { Authorization: `Bearer ${user.token}` } });
      
      const aiMsg = { role: 'assistant', content: data.answer, sources: data.sources || [] };
      setChatMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      toast.error("Failed to reach AI Assistant");
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Unable to connect to AI Assistant. Please try again.', sources: [] }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const autofillQuestion = (q) => {
    setChatInput(q);
  };

  useEffect(() => {
    let intervalId;
    const fetchMeeting = async () => {
      try {
        const { data } = await axios.get(`http://localhost:5000/api/meetings/${id}`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        setMeeting(data);

        const hasSegments = data.segments && data.segments.length > 0;
        const hasSummary = data.summary && data.summary.trim() !== '';

        if (!hasSegments || !hasSummary) {
          if (!intervalId) intervalId = setInterval(fetchMeeting, 5000);
        } else {
          if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
            toast.success("Meeting Analytics Processing Complete!");
          }
        }
      } catch (error) {
        console.error('Error', error);
        toast.error("Failed to fetch meeting details");
        if (intervalId) clearInterval(intervalId);
      } finally {
        setLoading(false);
      }
    };

    fetchMeeting();
    return () => { if (intervalId) clearInterval(intervalId); };
  }, [id, user.token]);

  // Action Items Patching
  const updateLocalTask = async (taskIndex, updates) => {
    try {
      const { data } = await axios.patch(
        `http://localhost:5000/api/meetings/${meeting._id}/tasks/${taskIndex}`,
        updates,
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setMeeting(data);
      setEditingTask(null);
      toast.success("Task updated");
    } catch (err) {
      toast.error("Failed to update task");
    }
  };

  const handleStatusToggle = (taskIndex, currentStatus) => {
    updateLocalTask(taskIndex, { status: currentStatus === 'done' ? 'pending' : 'done' });
  };


  if (loading && !meeting) {
    return (
      <div className="py-20 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
        <h3 className="text-gray-500 font-medium">Loading Meeting Intel...</h3>
      </div>
    );
  }

  if (!meeting) return <div className="text-center py-20 text-red-500 font-bold">Meeting not securely located on remote database.</div>;

  const hasSegments = meeting.segments && meeting.segments.length > 0;
  const hasSummary = meeting.summary && meeting.summary.trim() !== '';
  const isPending = !hasSummary;

  // Group speaker tasks logically
  const groupedTasks = (meeting.action_items || []).reduce((acc, task, idx) => {
    const s = task.assigned_to || 'Unassigned';
    if (!acc[s]) acc[s] = [];
    acc[s].push({ ...task, originalIndex: idx });
    return acc;
  }, {});

  return (
    <div className="py-8 max-w-6xl mx-auto px-4 sm:px-6">
      
      {/* Header Container */}
      <div className="mb-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <Link to="/" className="inline-flex items-center text-[13px] font-bold text-gray-400 hover:text-indigo-600 mb-3 transition-colors uppercase tracking-wider">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Dashboard
          </Link>
          <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight leading-tight">{meeting.title}</h1>
          <div className="flex items-center text-sm font-medium text-gray-500 mt-2">
            <Clock className="w-4 h-4 mr-1.5 text-gray-400" />
            {new Date(meeting.createdAt).toLocaleString(undefined, {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
            })}
          </div>
        </div>
        
        {/* Status Badge */}
        <div className="shrink-0 flex self-start md:self-auto">
          {isPending ? (
            <div className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-bold bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100">
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing AI Analytics
            </div>
          ) : (
            <div className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-50 text-emerald-700 shadow-sm border border-emerald-100">
              <CheckCircle className="w-4 h-4 mr-2" /> Analysis Engine Complete
            </div>
          )}
        </div>
      </div>

      {/* Media Player */}
      <div className="bg-gray-900 rounded-2xl shadow-xl overflow-hidden mb-8 border border-gray-800 flex items-center p-4">
        <PlayCircle className="w-8 h-8 text-indigo-400 mr-4 shrink-0" />
        <audio controls className="w-full relative z-10 custom-audio-player h-10 outline-none">
          <source src={`http://localhost:5000${meeting.audioFileUrl}`} type="audio/mpeg" />
        </audio>
      </div>

      {/* Primary Tab Navigation */}
      <div className="flex space-x-1.5 bg-gray-100/70 p-1.5 rounded-2xl mb-8 overflow-x-auto custom-scrollbar">
        <button onClick={() => setActiveTab('overview')} className={`flex items-center whitespace-nowrap px-5 py-2.5 rounded-xl text-[14px] font-bold transition-all shadow-sm ${activeTab === 'overview' ? 'bg-white text-indigo-700' : 'text-gray-500 hover:text-gray-900 hover:bg-white/50 border-transparent shadow-none'}`}>
          <LayoutDashboard className="w-4 h-4 mr-2" /> Overview Intel
        </button>
        <button onClick={() => setActiveTab('action_items')} className={`flex items-center whitespace-nowrap px-5 py-2.5 rounded-xl text-[14px] font-bold transition-all shadow-sm ${activeTab === 'action_items' ? 'bg-white text-indigo-700' : 'text-gray-500 hover:text-gray-900 hover:bg-white/50 border-transparent shadow-none'}`}>
          <ListTodo className="w-4 h-4 mr-2" /> Action Items
          {meeting.action_items?.length > 0 && <span className="ml-2 bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md text-[10px]">{meeting.action_items.length}</span>}
        </button>
        <button onClick={() => setActiveTab('transcript')} className={`flex items-center whitespace-nowrap px-5 py-2.5 rounded-xl text-[14px] font-bold transition-all shadow-sm ${activeTab === 'transcript' ? 'bg-white text-indigo-700' : 'text-gray-500 hover:text-gray-900 hover:bg-white/50 border-transparent shadow-none'}`}>
          <FileText className="w-4 h-4 mr-2" /> Transcript Viewer
        </button>
        <button onClick={() => setActiveTab('ask_ai')} className={`flex items-center whitespace-nowrap px-5 py-2.5 rounded-xl text-[14px] font-bold transition-all shadow-sm ${activeTab === 'ask_ai' ? 'bg-white text-indigo-700' : 'text-gray-500 hover:text-gray-900 hover:bg-white/50 border-transparent shadow-none'}`}>
          <Bot className="w-4 h-4 mr-2" /> Ask LLaMA-AI
        </button>
      </div>

      {/* Tab Contents Logic */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
        
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {!hasSummary ? (
              <div className="p-16 text-center bg-white rounded-3xl border border-gray-100 shadow-sm">
                <Loader2 className="w-10 h-10 text-indigo-200 animate-spin mx-auto mb-4" />
                <h3 className="font-bold text-gray-900">Crunching meeting data...</h3>
                <p className="text-gray-500 text-sm mt-1">LLaMA 3 is currently generating semantic breakdowns natively.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Column: Summary & Moments */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white p-8 rounded-3xl shadow-sm border border-indigo-50/60 bg-gradient-to-br from-white to-indigo-50/20">
                    <h3 className="font-bold text-indigo-900 mb-4 flex items-center text-lg">
                      <Info className="w-5 h-5 mr-2 text-indigo-500" /> Executive Summary
                    </h3>
                    <p className="text-gray-700 text-[15px] leading-relaxed font-medium">{meeting.summary}</p>
                  </div>
                  
                  {meeting.moments && meeting.moments.length > 0 && (
                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
                      <h3 className="font-bold text-gray-900 mb-6 flex items-center text-lg">
                        <Clock className="w-5 h-5 mr-2 text-gray-400" /> Chronological Timeline
                      </h3>
                      <div className="space-y-6 border-l-2 border-indigo-100 ml-3 pl-5 relative">
                        {meeting.moments.map((mom, i) => (
                          <div key={i} className="relative group">
                            <span className="absolute -left-[27px] top-1 w-3 h-3 bg-white border-2 border-indigo-400 rounded-full group-hover:scale-125 group-hover:bg-indigo-500 transition-all shadow-[0_0_0_4px_white]"></span>
                            <div className="text-[10px] font-bold font-mono text-indigo-600 mb-1">{Number(mom.start_time).toFixed(1)}s - {Number(mom.end_time).toFixed(1)}s</div>
                            <h4 className="font-bold text-gray-900 text-[15px] mb-1">{mom.title}</h4>
                            <p className="text-gray-500 text-sm leading-snug">{mom.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {meeting.decisions && meeting.decisions.length > 0 && (
                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-emerald-50 bg-gradient-to-br from-white to-emerald-50/20">
                      <h3 className="font-bold text-emerald-900 mb-5 flex items-center text-lg">
                        <CheckSquare className="w-5 h-5 mr-2 text-emerald-500" /> Key Decisions Assigned
                      </h3>
                      <div className="grid gap-3">
                        {meeting.decisions.map((dec, idx) => (
                          <div key={idx} className="flex items-start bg-white p-4 rounded-xl text-[14px] leading-snug text-gray-800 font-semibold border border-emerald-100 shadow-sm">
                            <span className="shrink-0 w-2 h-2 rounded-full bg-emerald-500 mt-1.5 mr-3 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                            {dec}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Key Intel Sidebar */}
                <div className="space-y-6">
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-900 mb-6 text-base tracking-tight">Meeting Meta</h3>
                    <div className="mb-6">
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Vibe / Sentiment</span>
                      <div className={`inline-flex items-center px-4 py-1.5 rounded-lg text-[13px] font-black shadow-sm
                        ${meeting.sentiment === 'positive' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 
                          meeting.sentiment === 'negative' ? 'bg-rose-100 text-rose-800 border border-rose-200' : 
                          'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                        {meeting.sentiment ? meeting.sentiment.toUpperCase() : 'NEUTRAL'}
                      </div>
                    </div>
                    {meeting.key_topics && meeting.key_topics.length > 0 && (
                      <div>
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">Key N-Grams</span>
                        <div className="flex flex-wrap gap-2">
                          {meeting.key_topics.map((topic, idx) => (
                            <span key={idx} className="bg-gray-50 text-gray-700 text-xs font-bold px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm">
                              #{topic}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {meeting.speaker_stats && Object.keys(meeting.speaker_stats).length > 0 && (
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                      <h3 className="font-bold text-gray-900 mb-5 text-base tracking-tight">Speaker Physics</h3>
                      <div className="space-y-3">
                        {Object.entries(meeting.speaker_stats).map(([speaker, stats], idx) => {
                          const avatars = ["bg-blue-100 text-blue-700", "bg-purple-100 text-purple-700", "bg-pink-100 text-pink-700", "bg-amber-100 text-amber-700"];
                          return (
                            <div key={speaker} className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                              <div className="flex items-center mb-3">
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black mr-2 ${avatars[idx % avatars.length]}`}>
                                  {speaker.replace("Speaker ", "S")}
                                </div>
                                <div className="font-bold text-[13px] text-gray-900">{speaker}</div>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div className="bg-white px-2.5 py-1.5 rounded-lg border border-gray-200 shadow-sm">
                                  <div className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider mb-0.5">Words</div>
                                  <div className="text-gray-900 font-black text-[13px]">{stats.word_count}</div>
                                </div>
                                <div className="bg-white px-2.5 py-1.5 rounded-lg border border-gray-200 shadow-sm">
                                  <div className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider mb-0.5">Time</div>
                                  <div className="text-gray-900 font-black text-[13px]">{stats.talk_time_seconds}s</div>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ACTION ITEMS */}
        {activeTab === 'action_items' && (
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm min-h-[400px]">
            {(!meeting.action_items || meeting.action_items.length === 0) ? (
               <div className="text-center py-20">
                 <Target className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                 <h3 className="text-lg font-bold text-gray-900">No Action Items</h3>
                 <p className="text-gray-500 text-sm mt-1">No specific tasks were algorithmically detected.</p>
               </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {Object.entries(groupedTasks).map(([speaker, tasks]) => (
                  <div key={speaker} className="relative">
                    <h3 className="font-black text-gray-900 flex items-center mb-4 text-[15px] uppercase tracking-wide">
                       <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2 shadow-sm"></span> {speaker} ({tasks.length})
                    </h3>
                    <div className="space-y-4">
                      {tasks.map(task => {
                        const isDone = task.status === 'done';
                        const isEditing = editingTask?.taskIndex === task.originalIndex;
                        
                        return (
                          <div key={task.originalIndex} className={`group bg-white p-5 rounded-2xl border transition-all shadow-sm ${isDone ? 'border-emerald-200/50 bg-emerald-50/20' : 'border-gray-200 hover:border-indigo-300'}`}>
                            <p className={`text-[14px] font-semibold leading-relaxed mb-4 ${isDone ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{task.task}</p>
                            
                            <div className="flex items-center justify-between border-t border-gray-50 pt-3">
                               <button onClick={() => handleStatusToggle(task.originalIndex, task.status)} className={`px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-colors inline-flex items-center ${isDone ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                                 {isDone ? <CheckCircle className="w-3.5 h-3.5 mr-1" /> : <Clock className="w-3.5 h-3.5 mr-1" />}
                                 {isDone ? 'Completed' : 'Pending'}
                               </button>
                               
                               <div className="flex items-center">
                                 {isEditing ? (
                                    <div className="flex items-center bg-white border border-indigo-300 rounded-lg shadow-sm overflow-hidden z-10 w-32">
                                      <input type="text" value={newDeadline} onChange={(e) => setNewDeadline(e.target.value)} className="w-full text-xs font-bold px-2 py-1.5 outline-none" placeholder="Friday..." />
                                      <button onClick={() => updateLocalTask(task.originalIndex, { deadline: newDeadline })} className="bg-indigo-50 text-indigo-700 p-1.5 hover:bg-indigo-100"><Save className="w-3.5 h-3.5"/></button>
                                      <button onClick={() => setEditingTask(null)} className="bg-rose-50 text-rose-600 p-1.5 hover:bg-rose-100"><X className="w-3.5 h-3.5"/></button>
                                    </div>
                                 ) : (
                                    <div className={`cursor-pointer inline-flex items-center text-[11px] font-black uppercase tracking-wider px-2 py-1.5 rounded-lg transition-colors group/edit ${task.deadline && !isDone ? 'text-orange-600 bg-orange-50/50 hover:bg-orange-100' : 'text-gray-400 hover:bg-gray-100'}`}
                                      onClick={() => { setEditingTask({ taskIndex: task.originalIndex }); setNewDeadline(task.deadline || ''); }}
                                    >
                                      <Calendar className="w-3.5 h-3.5 mr-1.5 opacity-75" />
                                      {task.deadline || 'No Deadline'}
                                      <Edit2 className="w-2.5 h-2.5 ml-2 opacity-0 group-hover/edit:opacity-100" />
                                    </div>
                                 )}
                               </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TRANSCRIPT */}
        {activeTab === 'transcript' && (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
             <div className="p-6 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
               <h3 className="font-bold text-gray-900 flex items-center"><FileText className="w-4 h-4 mr-2" /> Raw Diarization JSON</h3>
               <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 bg-indigo-50 px-3 py-1 rounded-full">{meeting.segments?.length || 0} Sequences</span>
             </div>
             <div className="p-6 max-h-[600px] overflow-y-auto custom-scrollbar bg-[#fafafa]">
               {hasSegments ? (
                 <div className="space-y-3 max-w-4xl mx-auto">
                    {meeting.segments.map((seg, idx) => {
                      // Hashing colors mathematically to speakers without states
                      const isSpk1 = seg.speaker === 'Speaker 1';
                      const isSpk2 = seg.speaker === 'Speaker 2';
                      
                      return (
                        <div key={idx} className="flex flex-col md:flex-row group hover:bg-white p-2 rounded-xl transition-colors">
                          <div className="shrink-0 w-28 mb-1 md:mb-0 text-[11px] font-mono text-gray-400 flex items-center select-none pt-0.5">
                            [{Number(seg.start).toFixed(1)}s]
                          </div>
                          <div>
                            <span className={`text-[12px] font-black tracking-wide uppercase mr-2 select-none 
                               ${isSpk1 ? 'text-indigo-600' : isSpk2 ? 'text-rose-600' : 'text-emerald-600'}`}>{seg.speaker}</span>
                            <span className="text-[14px] font-medium leading-relaxed text-gray-800">{seg.text}</span>
                          </div>
                        </div>
                      )
                    })}
                 </div>
               ) : (
                 <div className="text-center py-20 text-gray-500 font-medium">Auto-Formatting Local Whisper Transcripts...</div>
               )}
             </div>
          </div>
        )}

        {/* TAB 4: ASK AI (RAG Context) */}
        {activeTab === 'ask_ai' && (
          <div className="bg-white rounded-3xl shadow-sm border border-indigo-100 overflow-hidden flex flex-col min-h-[600px] border-b-4 border-b-indigo-500">
             
             <div className="p-6 border-b border-gray-50 bg-gradient-to-r from-indigo-50 to-white flex justify-between items-center shrink-0">
               <div>
                 <h3 className="font-bold text-indigo-900 flex items-center"><Bot className="w-5 h-5 mr-2 text-indigo-600" /> Vector Assistant</h3>
                 <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 mt-1">Queries are restricted exclusively to actual transcript history</p>
               </div>
               {chatMessages.length > 0 && <button onClick={() => setChatMessages([])} className="text-xs font-bold text-rose-500 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors">Clear Cache</button>}
             </div>
             
             <div className="flex-1 p-6 overflow-y-auto custom-scrollbar bg-gray-50/30 max-h-[450px]">
               {chatMessages.length === 0 ? (
                 <div className="flex flex-col justify-center h-full max-w-2xl mx-auto items-center py-10 opacity-80 animate-in fade-in zoom-in-95">
                    <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-indigo-100 flex items-center justify-center mb-6">
                      <MessageSquare className="w-8 h-8 text-indigo-500" />
                    </div>
                    <h4 className="text-gray-900 font-bold mb-6 text-center">Tap a quick-query below or type logically:</h4>
                    <div className="flex flex-wrap gap-3 justify-center">
                      <button onClick={() => autofillQuestion("What precisely were the absolute final decisions? Explicitly list them.")} className="bg-white hover:bg-indigo-50 border border-gray-200 text-gray-700 hover:text-indigo-700 hover:border-indigo-200 shadow-sm transition-all px-4 py-2.5 rounded-xl text-[13px] font-semibold tracking-tight">"What were the final decisions?"</button>
                      <button onClick={() => autofillQuestion("Who specifically has the most pending action items assigned?")} className="bg-white hover:bg-indigo-50 border border-gray-200 text-gray-700 hover:text-indigo-700 hover:border-indigo-200 shadow-sm transition-all px-4 py-2.5 rounded-xl text-[13px] font-semibold tracking-tight">"Which specific speaker has the most tasks?"</button>
                      <button onClick={() => autofillQuestion("Exactly summarize the main arguments made around the budget.")} className="bg-white hover:bg-indigo-50 border border-gray-200 text-gray-700 hover:text-indigo-700 hover:border-indigo-200 shadow-sm transition-all px-4 py-2.5 rounded-xl text-[13px] font-semibold tracking-tight">"Can you summarize the budget arguments?"</button>
                      <button onClick={() => autofillQuestion("Precisely list all mentioned deadlines algorithmically.")} className="bg-white hover:bg-indigo-50 border border-gray-200 text-gray-700 hover:text-indigo-700 hover:border-indigo-200 shadow-sm transition-all px-4 py-2.5 rounded-xl text-[13px] font-semibold tracking-tight">"List any mentioned deadlines."</button>
                    </div>
                 </div>
               ) : (
                 <div className="space-y-6 max-w-3xl mx-auto">
                   {chatMessages.map((msg, idx) => (
                     <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                       <div className={`max-w-[85%] flex ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                         <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 ml-3' : 'bg-white border border-gray-200 mr-3'}`}>
                           {msg.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-indigo-600" />}
                         </div>
                         <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                            <div className={`px-5 py-3.5 rounded-2xl text-[14px] leading-relaxed shadow-sm font-medium
                               ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'}`}>
                              {msg.content}
                            </div>
                            
                            {msg.sources && msg.sources.length > 0 && (
                              <div className="mt-2 pl-2 border-l-2 border-gray-200 space-y-1.5 ml-2">
                                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">RAG Sourced Explicit Context Metrics:</p>
                                {msg.sources.map((src, i) => (
                                  <div key={i} className="text-[11px] text-gray-500 font-mono tracking-tight bg-white px-2 py-1 rounded-md border border-gray-100 shadow-sm">
                                    [<Clock className="w-2.5 h-2.5 inline mx-1 -mt-0.5"/> {Number(src.start_time).toFixed(1)}s - {Number(src.end_time).toFixed(1)}s] "{src.text.substring(0, 45)}..."
                                  </div>
                                ))}
                              </div>
                            )}
                         </div>
                       </div>
                     </div>
                   ))}
                   
                   {isChatLoading && (
                     <div className="flex justify-start">
                       <div className="max-w-[85%] flex flex-row">
                         <div className="shrink-0 w-8 h-8 rounded-full bg-white border border-gray-200 mr-3 flex items-center justify-center shadow-sm animate-pulse">
                            <Bot className="w-4 h-4 text-indigo-400" />
                         </div>
                         <div className="px-5 py-4 rounded-2xl bg-white border border-gray-100 text-indigo-400 text-[13px] font-bold flex items-center rounded-tl-sm shadow-sm">
                           <Loader2 className="w-4 h-4 animate-spin mr-3" /> Groq Vectors Scanning...
                         </div>
                       </div>
                     </div>
                   )}
                 </div>
               )}
             </div>
             
             {/* RAG Input Base */}
             <div className="p-4 bg-white border-t border-gray-100 shrink-0">
               <form onSubmit={sendChatMessage} className="relative max-w-3xl mx-auto flex">
                 <input
                   type="text"
                   className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-[14px] font-medium rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:outline-none block p-4 pr-16 shadow-inner transition-colors"
                   placeholder="Query Semantic Memory Vectors..."
                   value={chatInput}
                   onChange={(e) => setChatInput(e.target.value)}
                   disabled={isChatLoading}
                   autoFocus
                 />
                 <button
                   type="submit"
                   disabled={isChatLoading || !chatInput.trim()}
                   className="absolute inset-y-2 right-2 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-200 text-white rounded-xl shadow-sm flex items-center justify-center transition-all disabled:opacity-50"
                 >
                   <Send className="w-4 h-4 mr-1.5" /> <span className="text-xs font-bold uppercase tracking-wider">Execute</span>
                 </button>
               </form>
             </div>
             
          </div>
        )}

      </div>
    </div>
  );
};

export default MeetingDetails;
