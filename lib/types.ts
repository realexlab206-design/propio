export type ChallengeStatus =
  | 'draft'
  | 'upcoming'
  | 'registrations_open'
  | 'in_progress'
  | 'evaluating'
  | 'finished'
  | 'archived';

export type ProjectStatus =
  | 'draft'
  | 'submitted'
  | 'in_review'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export type EvaluationMode = 'jury' | 'community' | 'hybrid' | 'none';

export interface ChallengeSettings {
  challenge_id: string;
  min_team_members: number;
  max_team_members: number;
  allow_individual: boolean;
  max_projects_per_participant: number;
  allow_edit_before_close: boolean;
  allow_member_removal: boolean;
  project_visibility_before: 'hidden' | 'visible';
  project_visibility_after: 'hidden' | 'visible';
  evaluation_mode: EvaluationMode;
}

export interface Challenge {
  id: string;
  title: string;
  slug: string;
  description: string;
  theme: string;
  visual_url?: string | null;
  rules: string[];
  criteria: Array<{ name: string; weight: number }>;
  prizes: string[];
  faq: Array<{ question: string; answer: string }>;
  capacity?: number | null;
  status: ChallengeStatus;
  registration_opens_at: string;
  starts_at: string;
  submission_deadline: string;
  evaluation_starts_at: string;
  evaluation_ends_at: string;
  results_announced_at?: string | null;
  timezone: string;
  challenge_settings?: ChallengeSettings;
}

export interface Project {
  id: string;
  challenge_id: string;
  team_id?: string | null;
  user_id?: string | null;
  created_by: string;
  title: string;
  slug: string;
  slogan: string;
  description: string;
  problem: string;
  solution: string;
  features: string[];
  technologies: string[];
  media: Array<{ type: string; url: string }>;
  demo_url?: string | null;
  source_url?: string | null;
  status: ProjectStatus;
  submitted_at?: string | null;
  created_at: string;
  challenges?: Challenge;
  votes?: number;
}

export interface ProjectVersion {
  id: string;
  project_id: string;
  version: number;
  payload: Record<string, unknown>;
  status: string;
  submitted_at: string;
}

export interface Profile {
  id: string;
  username?: string | null;
  display_name: string;
  avatar_url?: string | null;
  bio: string;
  privacy?: { profile: boolean; projects: boolean };
  role: 'participant' | 'jury' | 'moderator' | 'admin';
}

export interface Team {
  id: string;
  challenge_id: string;
  name: string;
  slug: string;
  description: string;
  captain_id: string;
  members?: Array<{ user_id: string; role: 'captain' | 'member' }>;
}

export interface ArenaNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  read_at?: string | null;
  created_at: string;
}

export interface DataResult<T> {
  data: T;
  demo: boolean;
  error?: string;
}

export interface ActionState {
  error?: string;
  success?: string;
}
