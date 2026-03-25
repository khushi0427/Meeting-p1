import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Calendar, Clock, Plus, Trash2, Search, Loader2, ArrowRight, Video, Target, CheckSquare, BarChart3, Presentation, Play } from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);
  
  // RAG State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const fetchMeetings = async () => {
      try {
        setLoading(true);
        const { data } = await axios.get('http://localhost:5000/api/meetings', {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        setMeetings(data);
      } catch (error) {
        toast.error("Network communication offline.");
      } finally {
        setLoading(false);
      }
    };
    if (user) fetchMeetings();
  }, [user]);

  const handleGlobalSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchResult(null);
    try {
      const { data } = await axios.post('http://localhost:5000/api/meetings/chat', 
        { question: searchQuery, meetingId: null },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setSearchResult(data);
      toast.success("Omnibar query finished");
    } catch (err) {
      toast.error('Global Semantic Search Offline');
      setSearchResult({ answer: "The Vector DB encountered an anomalous request mapping.", sources: [] });
    } finally {
      setIsSearching(false);
    }
  };

  const deleteMeeting = async (id) => {
    if(!window.confirm('Securely delete this meeting from all RAG arrays forever?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/meetings/${id}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setMeetings(meetings.filter(m => m._id !== id));
      toast.success("Audio wiped");
    } catch (error) {
      toast.error("Delete failed");
    }
  };

  const totalMeetings = meetings.length;
  const totalTasks = meetings.reduce((acc, m) => acc + (m.action_items?.length || 0), 0);
  const totalDecisions = meetings.reduce((acc, m) => acc + (m.decisions?.length || 0), 0);
  const recentMeetings = [...meetings].reverse().slice(0, 5);

  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      
      {/* RAG Global Semantic Omnibar */}
      <div className="mb-14 relative z-40">
        <form onSubmit={handleGlobalSearch} className="relative max-w-4xl mx-auto group">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-indigo-400 group-focus-within:text-indigo-600 transition-colors" />
          </div>
          <input
            type="text"
            className="block w-full pl-14 pr-32 py-5 bg-white border-2 border-indigo-50/80 rounded-[2rem] shadow-sm hover:shadow-md text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-400 transition-all text-base sm:text-lg font-medium"
            placeholder="Query your entire semantic meeting history instantly..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" disabled={isSearching} className="absolute inset-y-2.5 right-2.5 px-6 bg-indigo-600 text-white rounded-full text-sm font-bold tracking-wide hover:bg-indigo-700 transition-all flex items-center shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0">
            {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : "Scan Array"}
          </button>
        </form>

        {/* Omnibar Results Modal Expansion */}
        {searchResult && (
          <div className="max-w-4xl mx-auto mt-6 bg-white rounded-3xl p-8 shadow-2xl shadow-indigo-900/10 border border-indigo-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-5 border-b border-gray-100 pb-4">
              <h3 className="text-[13px] font-black text-indigo-600 flex items-center uppercase tracking-widest">
                <BarChart3 className="w-4 h-4 mr-2" /> Artificial Output Response
              </h3>
              <button onClick={() => setSearchResult(null)} className="text-gray-400 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-lg text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 transition-colors">Dismiss Window</button>
            </div>
            
            <p className="text-gray-900 text-[16px] leading-loose font-medium mb-6 bg-indigo-50/30 p-5 rounded-2xl">{searchResult.answer}</p>
            
            {searchResult.sources?.length > 0 && (
              <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-4">Embedded Vector Citations Maps:</span>
                <div className="space-y-3">
                  {searchResult.sources.map((src, i) => (
                    <Link key={i} to={`/meeting/${src.meeting_id}`} className="block bg-white p-4 rounded-xl border border-gray-200 hover:border-indigo-400 hover:shadow-md transition-all group/src relative overflow-hidden">
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-400 group-hover/src:bg-indigo-600 transition-colors"></div>
                      <div className="flex items-center justify-between ml-2">
                        <span className="text-[13px] font-black text-gray-900 group-hover/src:text-indigo-700 transition-colors flex items-center"><Presentation className="w-3.5 h-3.5 mr-2 text-indigo-400" /> {src.meeting_title}</span>
                        <div className="flex items-center text-gray-400 group-hover/src:text-indigo-500 transition-colors text-[10px] font-bold bg-gray-50 px-2 py-1 rounded border border-gray-100">
                          <Clock className="w-3 h-3 mr-1" /> {Number(src.start_time).toFixed(1)}s - {Number(src.end_time).toFixed(1)}s <ArrowRight className="w-3 h-3 ml-2" />
                        </div>
                      </div>
                      <div className="text-[12px] text-gray-500 font-medium leading-snug mt-2.5 truncate ml-2">"{src.text}"</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="animate-pulse space-y-8">
           <div className="h-32 bg-gray-200 rounded-3xl w-full"></div>
           <div className="h-8 bg-gray-200 rounded w-1/4"></div>
           <div className="space-y-4"><div className="h-24 bg-gray-200 rounded-2xl w-full"></div><div className="h-24 bg-gray-200 rounded-2xl w-full"></div></div>
        </div>
      ) : (
        <>
          {/* Aggregated Stats Array */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center mr-5 shrink-0">
                <Video className="w-7 h-7 text-indigo-600" />
              </div>
              <div>
                <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Total Uploads</p>
                <h3 className="text-3xl font-black text-gray-900 tracking-tight">{totalMeetings}</h3>
              </div>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 flex items-center justify-center mr-5 shrink-0">
                <Target className="w-7 h-7 text-orange-600" />
              </div>
              <div>
                <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Parsed Action Items</p>
                <h3 className="text-3xl font-black text-gray-900 tracking-tight">{totalTasks}</h3>
              </div>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mr-5 shrink-0">
                <CheckSquare className="w-7 h-7 text-emerald-600" />
              </div>
              <div>
                <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Decisions Tracked</p>
                <h3 className="text-3xl font-black text-gray-900 tracking-tight">{totalDecisions}</h3>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-end mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight mb-1">Recent Intelligence</h2>
              <p className="text-sm font-medium text-gray-500">Your most recently parsed LLM audio sessions securely natively listed.</p>
            </div>
            <Link to="/create-meeting" className="hidden sm:inline-flex items-center px-5 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-bold shadow-sm hover:bg-indigo-600 transition-colors hover:shadow-md hover:-translate-y-0.5 duration-200">
               <Plus className="w-4 h-4 mr-1.5" /> Upload File
            </Link>
          </div>

          {/* Meeting List Architecture */}
          {meetings.length === 0 ? (
            <div className="text-center py-28 bg-white rounded-[2rem] shadow-sm border border-gray-100 border-dashed animate-in fade-in slide-in-from-bottom-4">
              <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                 <Video className="h-10 w-10 text-indigo-300" />
              </div>
              <h3 className="text-xl font-extrabold text-gray-900">No pipelines generated</h3>
              <p className="mt-2 text-gray-500 font-medium max-w-sm mx-auto">Upload an audio structure immediately to kick off your first transcribed map!</p>
              <Link to="/create-meeting" className="mt-6 inline-flex items-center px-6 py-3 bg-indigo-600 text-white rounded-xl text-[14px] font-bold hover:bg-indigo-700 shadow-md transition-all hover:-translate-y-1">
                 Process First Meeting Now <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
               <ul className="divide-y divide-gray-50">
                 {recentMeetings.map((meeting) => {
                   
                   let duration = 0;
                   if (meeting.segments && meeting.segments.length > 0) {
                     const lastSec = meeting.segments[meeting.segments.length-1].end;
                     duration = Math.round(lastSec / 60);
                   }

                   return (
                     <li key={meeting._id} className="p-6 hover:bg-indigo-50/30 transition-colors group flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start">
                           <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center mr-5 shrink-0 border border-indigo-100/50 group-hover:scale-110 transition-transform">
                             <Play className="w-5 h-5 text-indigo-500 ml-1" />
                           </div>
                           <div>
                             <Link to={`/meeting/${meeting._id}`} className="text-lg font-bold text-gray-900 hover:text-indigo-600 transition-colors flex items-center mb-1">
                               {meeting.title}
                             </Link>
                             <div className="flex flex-wrap items-center text-[12px] font-semibold text-gray-400 gap-x-4 gap-y-2">
                               <span className="flex items-center"><Calendar className="w-3.5 h-3.5 mr-1" /> {new Date(meeting.createdAt).toLocaleDateString()}</span>
                               {duration > 0 && <span className="flex items-center text-gray-400"><Clock className="w-3.5 h-3.5 mr-1" /> {duration} min run</span>}
                               
                               {meeting.sentiment ? (
                                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider 
                                   ${meeting.sentiment === 'positive' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                                     meeting.sentiment === 'negative' ? 'bg-rose-100 text-rose-700 border border-rose-200' :
                                     'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                                     {meeting.sentiment}
                                  </span>
                               ) : (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-500 border border-indigo-100">Analyzing...</span>
                               )}
                             </div>
                           </div>
                        </div>

                        <div className="flex items-center space-x-3 ml-17 sm:ml-0">
                           <Link to={`/meeting/${meeting._id}`} className="px-4 py-2 bg-white border border-gray-200 hover:border-indigo-300 hover:text-indigo-700 text-gray-600 rounded-xl text-[12px] font-bold shadow-sm transition-all sm:opacity-0 sm:group-hover:opacity-100">
                             View Intel
                           </Link>
                           <button onClick={() => deleteMeeting(meeting._id)} className="p-2 bg-white border border-gray-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-gray-400 rounded-xl shadow-sm transition-all sm:opacity-0 sm:group-hover:opacity-100">
                             <Trash2 className="w-4 h-4" />
                           </button>
                        </div>
                     </li>
                   )
                 })}
               </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
};
export default Dashboard;
