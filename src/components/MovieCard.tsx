import React from 'react';
import { Clock, MapPin, Film, Languages, Check, AlertCircle, Star, Calendar } from 'lucide-react';
import { Movie } from '../types';
import { getEndTime } from '../utils/time';

interface MovieCardProps {
  movie: Movie;
  isSelected: boolean;
  onToggle: (movie: Movie) => void;
  disabled?: boolean;
  conflict?: boolean;
  showDate?: boolean;
}

export function MovieCard({ movie, isSelected, onToggle, disabled, conflict, showDate }: MovieCardProps) {
  const endTime = movie.duration ? getEndTime(movie.time, movie.duration) : null;

  return (
    <div 
      className={`
        relative flex flex-col p-4 rounded-xl border transition-all duration-200
        ${isSelected 
          ? 'bg-red-50 border-red-200 shadow-md' 
          : conflict
            ? 'bg-gray-50 border-gray-200 opacity-75'
            : 'bg-white border-gray-200 hover:border-red-200 hover:shadow-sm'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
      onClick={() => !disabled && onToggle(movie)}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className={`font-serif text-lg font-bold leading-tight ${isSelected ? 'text-red-800' : conflict ? 'text-gray-500' : 'text-gray-900'}`}>
          {movie.title}
        </h3>
        <div className={`
          flex items-center justify-center w-6 h-6 rounded-full border shrink-0 ml-2
          ${isSelected 
            ? 'bg-red-600 border-red-600 text-white' 
            : conflict
              ? 'bg-orange-100 border-orange-200 text-orange-500'
              : 'bg-white border-gray-300 text-transparent'
          }
        `}>
          {conflict && !isSelected ? <AlertCircle size={14} /> : <Check size={14} strokeWidth={3} />}
        </div>
      </div>

      <div className="space-y-1.5 text-sm text-gray-600">
        {showDate && (
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-red-500" />
            <span className="font-medium text-gray-900">{movie.date}</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Clock size={14} className={conflict ? "text-gray-400" : "text-red-500"} />
          <span className={`font-medium ${conflict ? 'text-gray-500' : 'text-gray-900'}`}>
            {movie.time} {endTime && `- ${endTime}`}
          </span>
          {movie.duration && (
            <>
              <span className="text-gray-400">|</span>
              <span>{movie.duration}</span>
            </>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <MapPin size={14} className={conflict ? "text-gray-400" : "text-red-500"} />
          <span>{movie.venue}</span>
          <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded text-gray-500">
            {movie.screen}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Languages size={14} className={conflict ? "text-gray-400" : "text-red-500"} />
          <span>{movie.language || 'TBA'}</span>
        </div>

        <div className="flex items-center gap-2">
          <Film size={14} className={conflict ? "text-gray-400" : "text-red-500"} />
          <span>{movie.genre || 'TBA'}</span>
        </div>
        
        {movie.specialEvent && (
          <div className={`mt-2 text-xs font-medium px-2 py-1 rounded inline-flex items-center gap-1.5 ${isSelected ? 'bg-red-100 text-red-800' : 'bg-purple-50 text-purple-700'}`}>
            <Star size={12} className={isSelected ? 'text-red-600' : 'text-purple-600'} />
            {movie.specialEvent}
          </div>
        )}

        {conflict && !isSelected && (
          <div className="mt-2 text-xs font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded inline-block">
            Time conflict with selection
          </div>
        )}
      </div>
    </div>
  );
}
