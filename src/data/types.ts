export interface MemoryStat {
  label: string;
  value: string;
}

export interface MemoryPhoto {
  /** ใส่ path รูปจริงใน public/photos/... เช่น '/photos/jan-cafe.jpg' หรือใช้ภาพตัวอย่าง */
  url: string;
  caption?: string;
  /** ภาพสำรองกรณีรูปจริงยังไม่ได้วางหรือโหลดไม่สำเร็จ */
  fallbackSvg?: string;
}

export interface MemoryLink {
  label: string;
  url: string;
}

export interface MemoryChapter {
  id: string;
  periodLabel: string;
  title: string;
  floatingLabel: string;
  story: string;
  link?: MemoryLink;
  photos: MemoryPhoto[];
  stats?: MemoryStat[];
  accentColor: string;
  side?: 'left' | 'right';
}

export interface FinaleConfig {
  heading: string;
  subheading: string;
  message: string;
  signature: string;
  speechBubble: string;
}

export interface AppConfig {
  title: string;
  subtitle: string;
  yearLabel: string;
  startButtonText: string;
  /** ถ้าอยากใส่เพลง MP3 เอง ให้วางไฟล์ไว้ใน public/music.mp3 แล้วใส่ 'music.mp3' */
  bgmUrl?: string;
  /** YouTube Video ID สำหรับเปิดเพลงพื้นหลังผ่าน YouTube IFrame Player API */
  bgmYoutubeId?: string;
  chapters: MemoryChapter[];
  finale: FinaleConfig;
  summaryHighlights: MemoryStat[];
  summaryNote: string;
}

export type AppPhase = 'start' | 'walking' | 'finale';
