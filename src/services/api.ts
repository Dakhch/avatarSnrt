// services/api.ts
const API_URL = 'http://localhost:8000/api';

export async function searchWords(query: string): Promise<WordInfo[]> {
  const response = await fetch(`${API_URL}/words/search?q=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error('Erreur recherche');
  return response.json();
}

export async function getAllWords(): Promise<WordInfo[]> {
  const response = await fetch(`${API_URL}/words`);
  if (!response.ok) throw new Error('Erreur chargement mots');
  return response.json();
}

export async function getKeypointsByWord(word: string): Promise<AnimationData> {
  const response = await fetch(`${API_URL}/keypoints/by-word`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word })
  });
  if (!response.ok) throw new Error(`Mot "${word}" non trouvé`);
  return response.json();
}

export async function getInfo(): Promise<any> {
  const response = await fetch(`${API_URL}/info`);
  return response.json();
}