// types/index.ts
export interface Keypoint {
  x: number;
  y: number;
  z: number;
}

export interface Frame {
  landmarks: Keypoint[];
}

export interface AnimationData {
  videoId: string;
  text: string;
  frames: Keypoint[][];
  totalFrames: number;
}

export interface WordInfo {
  video_ID: string;
  text: string;
}