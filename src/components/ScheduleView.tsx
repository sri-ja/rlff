import React, { useState, useMemo } from 'react';
import { Calendar, Download, FileText, Trash2, X, Film, Search, Plus } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Movie, DATES } from '../types';
import { MOVIES } from '../data/movies';
import { MovieCard } from './MovieCard';
import { parseTime, parseDuration, doTimesOverlap, getEndTime } from '../utils/time';
import { generateSchedule } from '../utils/scheduler';

export function ScheduleView() {
  const [viewMode, setViewMode] = useState<'date' | 'screen' | 'planner'>('date');
  const [selectedDate, setSelectedDate] = useState(DATES[0].value);
  const [selectedScreen, setSelectedScreen] = useState<string>('');
  const [selectedMovies, setSelectedMovies] = useState<Movie[]>([]);
  const [plannedMovies, setPlannedMovies] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [plannerQuery, setPlannerQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Extract unique screens
  const screens = useMemo(() => {
    const uniqueScreens = new Set<string>();
    MOVIES.forEach(m => uniqueScreens.add(`${m.venue} - ${m.screen}`));
    return Array.from(uniqueScreens).sort();
  }, []);

  // Extract unique movie titles
  const allMovieTitles = useMemo(() => {
    const titles = new Set<string>();
    MOVIES.forEach(m => titles.add(m.title));
    return Array.from(titles).sort();
  }, []);

  // Set default screen when switching to screen view
  useMemo(() => {
    if (viewMode === 'screen' && !selectedScreen && screens.length > 0) {
      setSelectedScreen(screens[0]);
    }
  }, [viewMode, screens, selectedScreen]);

  const filteredMovies = useMemo(() => {
    if (searchQuery) {
      return MOVIES.filter(m => m.title.toLowerCase().includes(searchQuery.toLowerCase())).sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTime(a.time) - parseTime(b.time);
      });
    }

    if (viewMode === 'date') {
      return MOVIES.filter(m => m.date === selectedDate).sort((a, b) => {
        return parseTime(a.time) - parseTime(b.time);
      });
    } else if (viewMode === 'screen') {
      return MOVIES.filter(m => `${m.venue} - ${m.screen}` === selectedScreen).sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTime(a.time) - parseTime(b.time);
      });
    } else {
      // Planner mode: show screenings for selected movies
      return MOVIES.filter(m => plannedMovies.includes(m.title)).sort((a, b) => {
        if (a.title !== b.title) return a.title.localeCompare(b.title);
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTime(a.time) - parseTime(b.time);
      });
    }
  }, [selectedDate, selectedScreen, viewMode, plannedMovies]);

  // Check for conflicts with selected movies
  const checkConflict = (movie: Movie) => {
    // Don't check against itself or movies on different dates
    if (selectedMovies.some(m => m.id === movie.id)) return false;
    
    const movieStart = parseTime(movie.time);
    const movieEnd = movieStart + parseDuration(movie.duration);

    return selectedMovies.some(selected => {
      if (selected.date !== movie.date) return false;
      
      const selectedStart = parseTime(selected.time);
      const selectedEnd = selectedStart + parseDuration(selected.duration);
      
      return doTimesOverlap(movieStart, movieEnd, selectedStart, selectedEnd);
    });
  };

  const toggleMovie = (movie: Movie) => {
    setSelectedMovies(prev => {
      const exists = prev.find(m => m.id === movie.id);
      if (exists) {
        return prev.filter(m => m.id !== movie.id);
      } else {
        return [...prev, movie];
      }
    });
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(211, 47, 47); // Red
    doc.text('Red Lorry Film Festival Schedule', 14, 20);
    
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, 30);

    // Selected Movies Table
    const tableData = selectedMovies
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTime(a.time) - parseTime(b.time);
      })
      .map(m => [
        m.date,
        `${m.time} - ${getEndTime(m.time, m.duration)}`,
        m.title + (m.specialEvent ? `\n[${m.specialEvent}]` : ''),
        m.venue + ' (' + m.screen + ')',
        m.duration
      ]);

    autoTable(doc, {
      startY: 40,
      head: [['Date', 'Time', 'Movie', 'Venue', 'Duration']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [211, 47, 47] },
    });

    // Notes
    if (notes.trim()) {
      const finalY = (doc as any).lastAutoTable.finalY || 40;
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text('My Notes:', 14, finalY + 15);
      doc.setFontSize(10);
      doc.setTextColor(80);
      
      const splitNotes = doc.splitTextToSize(notes, 180);
      doc.text(splitNotes, 14, finalY + 25);
    }

    doc.save('my-film-schedule.pdf');
  };

  return (
    <div className="flex h-screen bg-[#F5F5F0] overflow-hidden">
      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between shrink-0 z-10 gap-4">
          <div>
            <h1 className="text-2xl font-serif font-bold text-red-700 flex items-center gap-2">
              <Film className="text-red-600" />
              Red Lorry Film Festival
            </h1>
            <p className="text-sm text-gray-500 mt-1">Select movies to build your schedule</p>
          </div>
          
          <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
            <div className="relative flex-1 md:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search schedule..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full md:w-64 pl-9 pr-8 py-1.5 rounded-full border border-gray-300 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex bg-gray-100 p-1 rounded-lg shrink-0">
              <button
                onClick={() => setViewMode('date')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${viewMode === 'date' ? 'bg-white text-red-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                By Date
              </button>
              <button
                onClick={() => setViewMode('screen')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${viewMode === 'screen' ? 'bg-white text-red-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                By Screen
              </button>
              <button
                onClick={() => setViewMode('planner')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${viewMode === 'planner' ? 'bg-white text-red-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Planner
              </button>
            </div>

            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="relative p-2 rounded-lg hover:bg-gray-100 lg:hidden"
            >
              <FileText size={24} />
              {selectedMovies.length > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-600 rounded-full border-2 border-white"></span>
              )}
            </button>
          </div>
        </header>

        {/* Filters */}
        <div className={`bg-white border-b border-gray-200 px-6 py-2 flex gap-2 shrink-0 items-center ${viewMode === 'date' ? 'overflow-x-auto' : ''}`}>
          {viewMode === 'date' ? (
            DATES.map(date => (
              <button
                key={date.value}
                onClick={() => setSelectedDate(date.value)}
                className={`
                  px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors
                  ${selectedDate === date.value 
                    ? 'bg-red-600 text-white shadow-sm' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }
                `}
              >
                {date.label}
              </button>
            ))
          ) : viewMode === 'screen' ? (
            <select
              value={selectedScreen}
              onChange={(e) => setSelectedScreen(e.target.value)}
              className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium bg-white focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none w-full md:w-auto"
            >
              {screens.map(screen => (
                <option key={screen} value={screen}>{screen}</option>
              ))}
            </select>
          ) : (
            <div className="flex items-center gap-2 w-full max-w-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="Search movies to add..."
                  value={plannerQuery}
                  onChange={(e) => setPlannerQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                />
                {plannerQuery && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                    {allMovieTitles
                      .filter(t => t.toLowerCase().includes(plannerQuery.toLowerCase()) && !plannedMovies.includes(t))
                      .map(title => (
                        <button
                          key={title}
                          onClick={() => {
                            setPlannedMovies(prev => [...prev, title]);
                            setPlannerQuery('');
                          }}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center justify-between"
                        >
                          <span>{title}</span>
                          <Plus size={14} className="text-gray-400" />
                        </button>
                      ))}
                    {allMovieTitles.filter(t => t.toLowerCase().includes(plannerQuery.toLowerCase()) && !plannedMovies.includes(t)).length === 0 && (
                      <div className="px-4 py-2 text-sm text-gray-400">No movies found</div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 max-w-md">
                {plannedMovies.map(title => (
                  <div key={title} className="flex items-center gap-1 bg-red-50 text-red-700 px-2 py-1 rounded-full text-xs whitespace-nowrap border border-red-100">
                    <span>{title}</span>
                    <button 
                      onClick={() => setPlannedMovies(prev => prev.filter(t => t !== title))}
                      className="hover:text-red-900"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
              {plannedMovies.length > 0 && (
                <button
                  onClick={() => {
                    const schedule = generateSchedule(plannedMovies, MOVIES);
                    if (schedule) {
                      setSelectedMovies(schedule);
                      alert('Schedule generated successfully!');
                    } else {
                      alert('Unable to find a conflict-free schedule for all selected movies.');
                    }
                  }}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors whitespace-nowrap shadow-sm"
                >
                  Auto-Schedule
                </button>
              )}
            </div>
          )}
        </div>


        {/* Scrollable Movie List */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-5xl mx-auto space-y-8">
            {filteredMovies.length > 0 ? (
              (() => {
                const elements = [];
                let lastGroup = '';
                let lastGroupLabel = '';
                
                // Group movies by hour while maintaining sort order
                let currentGroup: Movie[] = [];
                
                filteredMovies.forEach((movie, index) => {
                  let groupKey = '';
                  let groupLabel = '';

                  if (viewMode === 'date' && !searchQuery) {
                    const [time, period] = movie.time.split(' ');
                    const hour = time.split(':')[0];
                    groupKey = `${hour} ${period}`;
                    groupLabel = groupKey;
                  } else if (viewMode === 'screen' || searchQuery) {
                    groupKey = movie.date;
                    const dateObj = DATES.find(d => d.value === movie.date);
                    groupLabel = dateObj ? dateObj.label : movie.date;
                  } else {
                    // Planner mode: group by title, but we want to show all screenings for a title together
                    // Actually, if we group by title, we can just show the title as header
                    groupKey = movie.title;
                    groupLabel = movie.title;
                  }
                  
                  if (groupKey !== lastGroup) {
                    // Render previous group if exists
                    if (currentGroup.length > 0) {
                      elements.push(
                        <div key={lastGroup} className="relative pl-8 border-l-2 border-red-100 pb-8 last:pb-0 last:border-l-0">
                          <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-red-100 border-2 border-red-400"></div>
                          <h2 className="text-lg font-bold text-gray-400 mb-4 uppercase tracking-wider">{lastGroupLabel}</h2>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {currentGroup.map(m => (
                              <MovieCard
                                key={m.id}
                                movie={m}
                                isSelected={selectedMovies.some(sm => sm.id === m.id)}
                                onToggle={toggleMovie}
                                conflict={checkConflict(m)}
                                showDate={viewMode === 'planner' || viewMode === 'screen' || !!searchQuery}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    }
                    currentGroup = [movie];
                    lastGroup = groupKey;
                    lastGroupLabel = groupLabel;
                  } else {
                    currentGroup.push(movie);
                  }
                  
                  // Handle last group
                  if (index === filteredMovies.length - 1) {
                    elements.push(
                      <div key={lastGroup} className="relative pl-8 border-l-2 border-red-100 pb-0 last:border-l-0">
                        <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-red-100 border-2 border-red-400"></div>
                        <h2 className="text-lg font-bold text-gray-400 mb-4 uppercase tracking-wider">{lastGroupLabel}</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {currentGroup.map(m => (
                            <MovieCard
                              key={m.id}
                              movie={m}
                              isSelected={selectedMovies.some(sm => sm.id === m.id)}
                              onToggle={toggleMovie}
                              conflict={checkConflict(m)}
                              showDate={viewMode === 'planner' || viewMode === 'screen' || !!searchQuery}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  }
                });
                
                return elements;
              })()
            ) : (
              <div className="text-center py-20 text-gray-400">
                {viewMode === 'planner' && !searchQuery ? (
                  <>
                    <p className="text-lg font-medium text-gray-500 mb-2">Your planner is empty</p>
                    <p>Search and add movies above to see their showtimes.</p>
                  </>
                ) : (
                  <p>No movies found.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar (Desktop: Always visible, Mobile: Slide-over) */}
      <div className={`
        fixed inset-y-0 right-0 w-96 bg-white border-l border-gray-200 shadow-xl transform transition-transform duration-300 z-20
        ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}
        lg:relative lg:translate-x-0 lg:w-80 xl:w-96 flex flex-col
      `}>
        <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <h2 className="font-serif font-bold text-lg text-gray-800 flex items-center gap-2">
            <FileText size={18} />
            My Schedule
          </h2>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-1 hover:bg-gray-200 rounded">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {selectedMovies.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-sm">
              <Calendar size={48} className="mx-auto mb-3 opacity-20" />
              <p>No movies selected yet.</p>
              <p>Click on a movie card to add it.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedMovies.map(movie => (
                <div key={movie.id} className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-sm relative group">
                  <button 
                    onClick={() => toggleMovie(movie)}
                    className="absolute top-2 right-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={14} />
                  </button>
                  <div className="font-bold text-gray-800 pr-6">
                    {movie.title}
                    {movie.specialEvent && (
                      <span className="ml-2 inline-block w-2 h-2 bg-purple-500 rounded-full" title={movie.specialEvent}></span>
                    )}
                  </div>
                  <div className="text-gray-500 text-xs mt-1 flex items-center gap-2">
                    <span className="font-medium text-red-600">{movie.date.slice(5)}</span>
                    <span>•</span>
                    <span>{movie.time}</span>
                  </div>
                  <div className="text-gray-400 text-xs mt-0.5 truncate">{movie.venue}</div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-gray-100">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Personal Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes about friends joining, dinner plans, etc..."
              className="w-full h-32 p-3 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
            />
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={downloadPDF}
            disabled={selectedMovies.length === 0}
            className={`
              w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-bold text-sm transition-all
              ${selectedMovies.length === 0 
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                : 'bg-red-600 text-white hover:bg-red-700 shadow-md hover:shadow-lg'
              }
            `}
          >
            <Download size={18} />
            Download Schedule
          </button>
        </div>
      </div>
    </div>
  );
}
