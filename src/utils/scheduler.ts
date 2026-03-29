import { Movie } from '../types';
import { parseTime, parseDuration } from './time';

// Helper to get travel time between venues in minutes
function getTravelTime(venue1: string, venue2: string): number {
  if (venue1 === venue2) return 0;

  const isAndheri = (v: string) => v.includes('Andheri W');
  const isJuhu = (v: string) => v.includes('Juhu');
  const isBKC = (v: string) => v.includes('BKC');

  // Both in Andheri (different malls)
  if (isAndheri(venue1) && isAndheri(venue2)) return 30;
  
  // Andheri <-> Juhu
  if ((isAndheri(venue1) && isJuhu(venue2)) || (isJuhu(venue1) && isAndheri(venue2))) return 45;
  
  // BKC <-> Juhu
  if ((isBKC(venue1) && isJuhu(venue2)) || (isJuhu(venue1) && isBKC(venue2))) return 45;
  
  // BKC <-> Andheri
  if ((isBKC(venue1) && isAndheri(venue2)) || (isAndheri(venue1) && isBKC(venue2))) return 60;

  // Default fallback for unknown locations
  return 60;
}

export function generateSchedule(plannedTitles: string[], allMovies: Movie[]): Movie[] | null {
  // 1. Get all screenings for the planned titles
  // Filter out movies without time or duration if necessary, but let's try to handle them.
  const relevantScreenings = allMovies.filter(m => plannedTitles.includes(m.title));

  // 2. Group by title
  const screeningsByTitle: Record<string, Movie[]> = {};
  plannedTitles.forEach(title => {
    screeningsByTitle[title] = relevantScreenings.filter(m => m.title === title);
  });

  // Check if any title has no screenings (shouldn't happen if selected from list, but good to check)
  for (const title of plannedTitles) {
    if (!screeningsByTitle[title] || screeningsByTitle[title].length === 0) {
      console.warn(`No screenings found for ${title}`);
      return null; // Cannot schedule if a movie has no screenings
    }
  }

  // 3. Sort titles by number of screenings (fewest options first) - Heuristic for backtracking
  const sortedTitles = [...plannedTitles].sort((a, b) => {
    return screeningsByTitle[a].length - screeningsByTitle[b].length;
  });

  // 4. Backtracking function
  function solve(index: number, currentSchedule: Movie[]): Movie[] | null {
    // Base case: all titles scheduled
    if (index === sortedTitles.length) {
      return currentSchedule;
    }

    const title = sortedTitles[index];
    const options = screeningsByTitle[title];

    // Try each screening option for this title
    for (const candidate of options) {
      // Check for conflicts with already scheduled movies
      const hasConflict = currentSchedule.some(existing => {
        // Only check overlap if on the same date
        if (existing.date !== candidate.date) return false;
        
        const start1 = parseTime(existing.time);
        const duration1 = existing.duration ? parseDuration(existing.duration) : 120; // Default 120 if missing
        const end1 = start1 + duration1;
        
        const start2 = parseTime(candidate.time);
        const duration2 = candidate.duration ? parseDuration(candidate.duration) : 120; // Default 120 if missing
        const end2 = start2 + duration2;

        const travelMinutes = getTravelTime(existing.venue, candidate.venue);

        // Check if they overlap including travel time
        // If existing is earlier: end1 + travel <= start2
        // If candidate is earlier: end2 + travel <= start1
        // If neither is true, they conflict
        const isSafe = (end1 + travelMinutes <= start2) || (end2 + travelMinutes <= start1);
        
        return !isSafe;
      });

      if (!hasConflict) {
        // Recursive step
        const result = solve(index + 1, [...currentSchedule, candidate]);
        if (result) {
          return result; // Found a valid schedule
        }
      }
    }

    // If no option works, backtrack
    return null;
  }

  return solve(0, []);
}
