import { useState, useRef, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { UploadCloud, FileAudio, X, Loader2, CheckCircle2, ArrowRight, Video } from 'lucide-react';
import toast from 'react-hot-toast';

const CreateMeeting = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  const fileInputRef = useRef(null);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type.startsWith('audio/') || droppedFile.type.startsWith('video/')) {
        setFile(droppedFile);
      } else {
        toast.error("Format denied. Please provide standard Audio/Video streams exclusively.");
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("Title parameter is missing.");
    if (!file) return toast.error("Algorithm missing physical file logic.");

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('audio', file);

    setLoading(true);
    let toastId = toast.loading("Uploading securely to standard Mongoose Arrays...");

    try {
      const { data } = await axios.post('http://localhost:5000/api/meetings', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${user.token}`,
        },
      });

      toast.success("Push Complete! Neural Models spinning up now...", { id: toastId, duration: 3000 });
      navigate(`/meeting/${data._id}`);
    } catch (error) {
      toast.error('Network Interruption. Storage array mapping failed.', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 max-w-4xl mx-auto px-4 sm:px-6">
      
      <div className="text-center mb-10">
         <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm border border-indigo-100/50">
           <UploadCloud className="w-8 h-8 text-indigo-600" />
         </div>
         <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight mb-3">Initialize Intelligence</h1>
         <p className="text-gray-500 font-medium max-w-xl mx-auto text-[15px] leading-relaxed">
           Provide raw audio. Our AssemblyAI + LLaMA 3 algorithms will automatically extract semantic memory metrics.
         </p>
      </div>

      <div className="bg-white rounded-[2rem] shadow-xl shadow-indigo-900/5 border border-gray-100 overflow-hidden">
        <form onSubmit={handleSubmit} className="p-8 sm:p-10">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            <div>
              <label className="block text-[13px] font-black uppercase tracking-wider text-gray-700 mb-2">Meeting Title</label>
              <input
                type="text"
                required
                className="w-full px-5 py-4 border-2 border-gray-100 rounded-2xl shadow-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-semibold text-gray-900 placeholder-gray-400 outline-none"
                placeholder="Product Strategy Sync Q3..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </div>
            <div>
              <label className="block text-[13px] font-black uppercase tracking-wider text-gray-700 mb-2">Metadata Context (Optional)</label>
              <input
                type="text"
                className="w-full px-5 py-4 border-2 border-gray-100 rounded-2xl shadow-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-semibold text-gray-900 placeholder-gray-400 outline-none"
                placeholder="Briefly describe participants or goals..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="mb-10">
            <label className="block text-[13px] font-black uppercase tracking-wider text-gray-700 mb-3">Media Upload Zone</label>
            
            {!file ? (
              <div 
                className={`border-3 border-dashed rounded-[2rem] p-12 text-center transition-all cursor-pointer relative overflow-hidden
                  ${isDragging ? 'border-indigo-500 bg-indigo-50 scale-[1.01]' : 'border-gray-200 hover:border-indigo-400 hover:bg-gray-50'}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept="audio/*,video/*" 
                  className="hidden" 
                />
                
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 transition-transform duration-300
                  ${isDragging ? 'bg-indigo-600 text-white scale-110 shadow-lg' : 'bg-white border-2 border-gray-100 text-gray-400 shadow-sm'}`}>
                  <Video className="w-8 h-8" />
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-2">Drag & Drop Media</h3>
                <p className="text-gray-500 font-medium text-[15px]">Wait! Or mathematically <span className="text-indigo-600 font-bold decoration-2 group-hover:underline">browse files dynamically</span>.</p>
                <div className="mt-4 flex items-center justify-center gap-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">
                  <span className="flex items-center"><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> MP3</span>
                  <span className="flex items-center"><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> MP4</span>
                  <span className="flex items-center"><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> WAV</span>
                </div>
              </div>
            ) : (
              <div className="bg-indigo-50/50 border-2 border-indigo-200 rounded-[2rem] p-8 relative flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center">
                   <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-indigo-100 shrink-0 mr-6">
                     <FileAudio className="w-8 h-8 text-indigo-600" />
                   </div>
                   <div>
                     <h4 className="text-lg font-bold text-gray-900 truncate max-w-xs sm:max-w-md mb-1">{file.name}</h4>
                     <p className="text-[13px] font-black uppercase tracking-widest text-indigo-500">{(file.size / (1024 * 1024)).toFixed(2)} MB Physical Volume</p>
                   </div>
                </div>
                
                <button 
                  type="button" 
                  onClick={removeFile}
                  className="shrink-0 p-3 bg-white border border-rose-100 text-rose-500 rounded-xl hover:bg-rose-50 hover:text-rose-600 font-bold transition-colors shadow-sm"
                  title="Remove Local Instance"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-6 border-t border-gray-100">
            <Link to="/" className="text-[14px] font-bold text-gray-500 hover:text-gray-900 transition-colors">
              Cancel Protocol
            </Link>
            
            <button
              type="submit"
              disabled={loading || !file}
              className="inline-flex items-center justify-center px-8 py-4 bg-indigo-600 text-white rounded-2xl text-[15px] font-black hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/30 transition-all disabled:opacity-50 disabled:hover:bg-indigo-600 disabled:hover:translate-y-0 shadow-md hover:shadow-lg hover:-translate-y-0.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Transferring Arrays...
                </>
              ) : (
                <>
                  Execute Processing <ArrowRight className="w-5 h-5 ml-2" />
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default CreateMeeting;
