export interface Project {
  id: string;
  name: string;
  path: string;
  source: 'local' | 'git';
  createdAt: string;
  languages: string[];
  frameworks: string[];
  tags?: string[];
  packageManager?: string;
  suggestedRunner?: string;
  suggestedCommand?: string;
}
