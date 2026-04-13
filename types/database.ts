export interface Profile {
  id: string;
  email: string;
  full_name: string;
  specialization: string;
  hospital_id: string | null;
  role: 'user' | 'moderator' | 'admin';
  verification_status: 'unverified' | 'pending' | 'approved' | 'rejected';
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Hospital {
  id: string;
  name: string;
  city: string;
  address: string;
  created_at: string;
}

export interface VerificationDocument {
  id: string;
  user_id: string;
  document_url: string;
  document_type: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at: string | null;
}

export interface Post {
  id: string;
  author_id: string;
  title: string;
  content: string;
  specialization: string;
  hospital_id: string | null;
  is_global: boolean;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface Chat {
  id: string;
  type: 'direct' | 'group';
  name: string | null;
  hospital_id: string | null;
  created_at: string;
}

export interface ChatMember {
  id: string;
  chat_id: string;
  user_id: string;
  joined_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  author_id: string;
  content: string;
  created_at: string;
}

export interface CalculatorDrug {
  id: string;
  drug_name: string;
  generic_name: string;
  age_range: string;
  dose_per_kg: string;
  frequency: string;
  max_dose: string;
  max_daily_dose: string;
  notes: string;
  source: string;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_item_id: string | null;
  reported_item_type: 'post' | 'comment' | 'message' | 'user';
  reason: string;
  status: 'open' | 'in_review' | 'resolved' | 'dismissed';
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, any> | null;
  created_at: string;
}

export interface SubscriptionUsage {
  id: string;
  user_id: string;
  action_type: 'post' | 'comment' | 'message';
  created_at: string;
}
