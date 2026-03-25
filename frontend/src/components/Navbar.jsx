import { useContext, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Menu, X, LogOut, Video } from 'lucide-react';

const Navbar = () => {
  const { user, dispatch } = useContext(AuthContext);
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to log out?")) {
      dispatch({ type: 'LOGOUT' });
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white shadow-sm border-b border-gray-100 z-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center group">
               <div className="bg-indigo-600 p-2 rounded-xl mr-3 group-hover:scale-105 transition-transform shadow-sm">
                 <Video className="h-5 w-5 text-white" />
               </div>
               <span className="font-extrabold text-xl text-gray-900 tracking-tight">MeetingAI</span>
            </Link>
          </div>
          
          {user ? (
            <>
              {/* Desktop Menu */}
              <div className="hidden md:flex items-center space-x-6">
                <Link to="/" className={`px-4 py-2 rounded-xl text-[14px] font-bold transition-colors ${isActive('/') ? 'text-indigo-600 bg-indigo-50' : 'text-gray-600 hover:text-indigo-600 hover:bg-gray-50'}`}>Dashboard</Link>
                <Link to="/tasks" className={`px-4 py-2 rounded-xl text-[14px] font-bold transition-colors ${isActive('/tasks') ? 'text-indigo-600 bg-indigo-50' : 'text-gray-600 hover:text-indigo-600 hover:bg-gray-50'}`}>My Tasks</Link>
                <Link to="/create-meeting" className={`px-5 py-2.5 rounded-xl text-[14px] font-bold transition-all shadow-sm ${isActive('/create-meeting') ? 'bg-indigo-800 text-white shadow-md' : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-md hover:-translate-y-0.5'}`}>New Meeting</Link>
                
                <div className="flex items-center pl-6 border-l border-gray-200">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-100 to-indigo-50 text-indigo-700 font-bold flex items-center justify-center mr-3 shadow-sm border border-indigo-100">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <button onClick={handleLogout} className="text-gray-400 hover:text-rose-500 hover:bg-rose-50 p-2 rounded-full transition-colors group" title="Logout">
                    <LogOut className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </button>
                </div>
              </div>
              
              {/* Mobile Menu Button */}
              <div className="flex items-center md:hidden">
                <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-gray-500 hover:text-gray-900 p-2 rounded-xl bg-gray-50">
                  {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center space-x-4">
              <Link to="/login" className="text-gray-600 hover:text-indigo-600 font-bold px-4">Login</Link>
              <Link to="/register" className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-indigo-700 shadow-sm transition-all hover:-translate-y-0.5" >Get Started</Link>
            </div>
          )}
        </div>
      </div>
      
      {/* Mobile Menu Dropdown */}
      {user && mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-gray-100 absolute w-full left-0 z-40 shadow-xl shadow-indigo-900/5 animate-in slide-in-from-top-2">
          <div className="px-4 pt-3 pb-6 space-y-2">
            <Link onClick={() => setMobileMenuOpen(false)} to="/" className={`block px-4 py-3 rounded-xl text-base font-bold ${isActive('/') ? 'text-indigo-600 bg-indigo-50' : 'text-gray-600 hover:bg-gray-50'}`}>Dashboard</Link>
            <Link onClick={() => setMobileMenuOpen(false)} to="/tasks" className={`block px-4 py-3 rounded-xl text-base font-bold ${isActive('/tasks') ? 'text-indigo-600 bg-indigo-50' : 'text-gray-600 hover:bg-gray-50'}`}>My Tasks</Link>
            <Link onClick={() => setMobileMenuOpen(false)} to="/create-meeting" className={`block px-4 py-3 rounded-xl text-base font-bold text-center mt-4 ${isActive('/create-meeting') ? 'bg-indigo-700 text-white' : 'bg-indigo-600 text-white'}`}>Upload New Meeting</Link>
            <div className="border-t border-gray-100 mt-6 pt-6 pb-2">
              <div className="flex items-center px-4 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-100 to-indigo-50 border border-indigo-100 text-indigo-700 font-bold flex items-center justify-center mr-3">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="text-sm font-bold text-gray-900">{user.name}</div>
              </div>
              <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="block w-full text-left px-4 py-3 text-rose-600 font-bold hover:bg-rose-50 rounded-xl transition-colors">
                Secure Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
