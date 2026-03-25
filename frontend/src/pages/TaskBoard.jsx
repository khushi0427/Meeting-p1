import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { CheckCircle, Clock, Calendar, Edit2, X, Save, FileAudio } from 'lucide-react';

const TaskBoard = () => {
  const { user } = useContext(AuthContext);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [filterSpeaker, setFilterSpeaker] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterMeeting, setFilterMeeting] = useState('All');

  // Inline Editing State
  const [editingTask, setEditingTask] = useState(null); // { meetingId, taskIndex, currentDeadline }
  const [newDeadline, setNewDeadline] = useState('');

  const fetchTasks = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/meetings', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      
      let allTasks = [];
      data.forEach(meeting => {
        if (meeting.action_items && meeting.action_items.length > 0) {
          meeting.action_items.forEach((task, idx) => {
            allTasks.push({
              ...task,
              meetingId: meeting._id,
              meetingTitle: meeting.title,
              taskIndex: idx
            });
          });
        }
      });
      
      setTasks(allTasks);
    } catch (error) {
      console.error('Error fetching tasks', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [user.token]);

  const updateTask = async (meetingId, taskIndex, updates) => {
    try {
      const { data } = await axios.patch(
        `http://localhost:5000/api/meetings/${meetingId}/tasks/${taskIndex}`,
        updates,
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      
      // Optimitically update UI
      setTasks(prev => prev.map(t => 
        (t.meetingId === meetingId && t.taskIndex === taskIndex) 
          ? { ...t, ...updates } 
          : t
      ));
      
      setEditingTask(null);
    } catch (error) {
      console.error('Error updating task', error);
      alert('Failed to update task');
    }
  };

  const handleStatusToggle = (task) => {
    const newStatus = task.status === 'done' ? 'pending' : 'done';
    updateTask(task.meetingId, task.taskIndex, { status: newStatus });
  };

  const startEditing = (task) => {
    setEditingTask({ meetingId: task.meetingId, taskIndex: task.taskIndex });
    setNewDeadline(task.deadline || '');
  };

  const saveDeadline = () => {
    updateTask(editingTask.meetingId, editingTask.taskIndex, { deadline: newDeadline });
  };

  // Derive filter dropdown options
  const uniqueSpeakers = [...new Set(tasks.map(t => t.assigned_to))].sort();
  const uniqueMeetings = [...new Set(tasks.map(t => t.meetingTitle))].sort();

  // Apply Filters
  const filteredTasks = tasks.filter(t => {
    const matchSpeaker = filterSpeaker === 'All' || t.assigned_to === filterSpeaker;
    const matchStatus = filterStatus === 'All' || (t.status || 'pending') === filterStatus.toLowerCase();
    const matchMeeting = filterMeeting === 'All' || t.meetingTitle === filterMeeting;
    return matchSpeaker && matchStatus && matchMeeting;
  });

  // Group by Speaker
  const groupedTasks = filteredTasks.reduce((acc, task) => {
    const spkr = task.assigned_to || 'Unassigned';
    if (!acc[spkr]) acc[spkr] = [];
    acc[spkr].push(task);
    return acc;
  }, {});

  if (loading) {
    return <div className="text-center py-20 text-gray-500">Loading tasks...</div>;
  }

  return (
    <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Task Board</h1>
        <p className="text-gray-500 mt-2">Manage all actionable commitments extracted across all your meetings.</p>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-wrap gap-4 mb-8">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Speaker</label>
          <select 
            className="w-full bg-gray-50 border border-gray-200 text-gray-700 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-sm font-medium"
            value={filterSpeaker} onChange={e => setFilterSpeaker(e.target.value)}
          >
            <option value="All">All Speakers</option>
            {uniqueSpeakers.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Status</label>
          <select 
            className="w-full bg-gray-50 border border-gray-200 text-gray-700 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-sm font-medium"
            value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Done">Done</option>
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Meeting Source</label>
          <select 
            className="w-full bg-gray-50 border border-gray-200 text-gray-700 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-sm font-medium"
            value={filterMeeting} onChange={e => setFilterMeeting(e.target.value)}
          >
            <option value="All">All Meetings</option>
            {uniqueMeetings.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>

      {/* Kanban / Grouped View */}
      {Object.keys(groupedTasks).length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
          <div className="mx-auto w-16 h-16 bg-indigo-50 text-indigo-200 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">No tasks found</h3>
          <p className="text-gray-500 text-sm">There are no action items matching your current filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
          {Object.entries(groupedTasks).sort().map(([speaker, speakerTasks]) => (
            <div key={speaker} className="bg-gray-50/50 rounded-2xl p-5 border border-gray-100">
              <div className="flex items-center justify-between mb-4 px-1">
                <h2 className="text-lg font-bold text-gray-900 flex items-center">
                  <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm mr-3">
                    {speaker.replace('Speaker ', 'S')}
                  </span>
                  {speaker}
                </h2>
                <span className="text-xs font-bold text-gray-400 bg-white px-2 py-1 rounded-md shadow-sm border border-gray-100">
                  {speakerTasks.length} {speakerTasks.length === 1 ? 'Task' : 'Tasks'}
                </span>
              </div>
              
              <div className="space-y-4">
                {speakerTasks.map((task) => {
                  const isDone = task.status === 'done';
                  const isEditing = editingTask?.meetingId === task.meetingId && editingTask?.taskIndex === task.taskIndex;
                  
                  return (
                    <div key={`${task.meetingId}-${task.taskIndex}`} 
                      className={`bg-white p-5 rounded-xl border shadow-sm transition-all duration-200 relative overflow-hidden group
                        ${isDone ? 'border-emerald-200 bg-emerald-50/10' : 'border-gray-200 hover:border-indigo-300 hover:shadow-md'}`}>
                      
                      {/* Priority strip */}
                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${isDone ? 'bg-emerald-400' : 'bg-orange-400'}`}></div>
                      
                      {/* Task Content */}
                      <div className={`text-[15px] font-medium leading-snug mb-3 ${isDone ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                        {task.task}
                      </div>
                      
                      {/* Meta Context */}
                      <Link to={`/meeting/${task.meetingId}`} className="inline-flex items-center text-xs font-medium text-gray-500 hover:text-indigo-600 mb-4 bg-gray-50 px-2 py-1 rounded-md transition-colors w-max max-w-full truncate">
                        <FileAudio className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                        <span className="truncate">{task.meetingTitle}</span>
                      </Link>
                      
                      {/* Controls Footer */}
                      <div className="flex items-center justify-between mt-1 pt-4 border-t border-gray-100">
                        
                        {/* Status Toggle */}
                        <button 
                          onClick={() => handleStatusToggle(task)}
                          className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold transition-colors
                            ${isDone ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-gray-100 text-gray-600 hover:bg-indigo-100 hover:text-indigo-700'}`}
                        >
                          {isDone ? (
                            <><CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Done</>
                          ) : (
                            <><Clock className="w-3.5 h-3.5 mr-1.5" /> Pending</>
                          )}
                        </button>
                        
                        {/* Deadline logic */}
                        <div className="flex items-center">
                          {isEditing ? (
                            <div className="flex items-center bg-white border border-indigo-300 rounded-md shadow-sm overflow-hidden z-10">
                              <input 
                                type="text" 
                                value={newDeadline}
                                onChange={e => setNewDeadline(e.target.value)}
                                className="w-24 text-xs px-2 py-1.5 outline-none"
                                placeholder="E.g. Friday"
                                autoFocus
                              />
                              <button onClick={saveDeadline} className="bg-indigo-50 text-indigo-700 p-1.5 hover:bg-indigo-100"><Save className="w-3.5 h-3.5"/></button>
                              <button onClick={() => setEditingTask(null)} className="bg-gray-50 text-gray-500 p-1.5 hover:bg-red-50 hover:text-red-500"><X className="w-3.5 h-3.5"/></button>
                            </div>
                          ) : (
                            <div className={`flex items-center text-xs font-medium cursor-pointer group-hover:bg-orange-50 px-2 py-1 rounded-md transition-colors
                              ${task.deadline && !isDone ? 'text-orange-600' : 'text-gray-400'}`}
                              onClick={() => startEditing(task)}
                            >
                              <Calendar className="w-3.5 h-3.5 mr-1.5" />
                              {task.deadline || <span className="text-gray-300 italic font-normal">No deadline</span>}
                              <Edit2 className="w-3 h-3 ml-1.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          )}
                        </div>
                        
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TaskBoard;
