export const parseTime = (timeStr: string): number => {
  if (!timeStr) return 0;
  const [time, period] = timeStr.split(' ');
  let [hours, minutes] = time.split(':').map(Number);
  
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  
  return hours * 60 + minutes;
};

export const parseDuration = (durationStr: string): number => {
  if (!durationStr) return 0;
  // Extract number from "86 min" or similar
  const match = durationStr.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
};

export const formatTime = (minutes: number): string => {
  let hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const period = hours >= 12 ? 'PM' : 'AM';
  
  if (hours > 12) hours -= 12;
  if (hours === 0) hours = 12;
  
  return `${hours}:${mins.toString().padStart(2, '0')} ${period}`;
};

export const getEndTime = (startTime: string, duration: string): string => {
  const startMinutes = parseTime(startTime);
  const durationMinutes = parseDuration(duration);
  return formatTime(startMinutes + durationMinutes);
};

export const doTimesOverlap = (
  start1: number, 
  end1: number, 
  start2: number, 
  end2: number
): boolean => {
  return Math.max(start1, start2) < Math.min(end1, end2);
};
