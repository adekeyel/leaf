export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      contact_messages: {
        Row: { id: string; name: string; email: string; subject: string; message: string; created_at: string }
        Insert: { id?: string; name: string; email: string; subject: string; message: string; created_at?: string }
        Update: { id?: string; name?: string; email?: string; subject?: string; message?: string; created_at?: string }
        Relationships: []
      }
      saved_jobs: {
        Row: { user_id: string; job_id: string; created_at: string }
        Insert: { user_id: string; job_id: string; created_at?: string }
        Update: { user_id?: string; job_id?: string; created_at?: string }
        Relationships: []
      }
      applications: {
        Row: {
          cv_id: string | null
          cv_snapshot: Json | null
          applicant_id: string
          cover_note: string | null
          created_at: string
          id: string
          job_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cv_id?: string | null
          cv_snapshot?: Json | null
          applicant_id: string
          cover_note?: string | null
          created_at?: string
          id?: string
          job_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          cv_id?: string | null
          cv_snapshot?: Json | null
          applicant_id?: string
          cover_note?: string | null
          created_at?: string
          id?: string
          job_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity: string | null
          entity_id: string | null
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: []
      }
      conversations: {
        Row: {
          candidate_id: string
          created_at: string
          employer_id: string
          id: string
          job_id: string | null
          last_message_at: string
          subject: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          created_at?: string
          employer_id: string
          id?: string
          job_id?: string | null
          last_message_at?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          employer_id?: string
          id?: string
          job_id?: string | null
          last_message_at?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      employee_events: {
        Row: {
          company_id: string
          created_at: string
          effective_date: string
          employee_id: string
          event_type: Database["public"]["Enums"]["lifecycle_event_type"]
          id: string
          notes: string | null
          rating: number | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          effective_date?: string
          employee_id: string
          event_type: Database["public"]["Enums"]["lifecycle_event_type"]
          id?: string
          notes?: string | null
          rating?: number | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          effective_date?: string
          employee_id?: string
          event_type?: Database["public"]["Enums"]["lifecycle_event_type"]
          id?: string
          notes?: string | null
          rating?: number | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_events_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          company_id: string
          country: string | null
          created_at: string
          currency: string
          department_id: string | null
          email: string | null
          employment_type: Database["public"]["Enums"]["employment_type"]
          end_date: string | null
          full_name: string
          id: string
          job_title: string
          pay_frequency: Database["public"]["Enums"]["pay_frequency"]
          salary_amount: number | null
          staffing_commission_rate: number
          start_date: string
          status: Database["public"]["Enums"]["employee_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          country?: string | null
          created_at?: string
          currency?: string
          department_id?: string | null
          email?: string | null
          employment_type?: Database["public"]["Enums"]["employment_type"]
          end_date?: string | null
          full_name: string
          id?: string
          job_title: string
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          salary_amount?: number | null
          staffing_commission_rate?: number
          start_date?: string
          status?: Database["public"]["Enums"]["employee_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          company_id?: string
          country?: string | null
          created_at?: string
          currency?: string
          department_id?: string | null
          email?: string | null
          employment_type?: Database["public"]["Enums"]["employment_type"]
          end_date?: string | null
          full_name?: string
          id?: string
          job_title?: string
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          salary_amount?: number | null
          staffing_commission_rate?: number
          start_date?: string
          status?: Database["public"]["Enums"]["employee_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      interviews: {
        Row: {
          application_id: string | null
          candidate_id: string
          created_at: string
          employer_id: string
          id: string
          job_id: string | null
          location: string | null
          meeting_url: string | null
          notes: string | null
          scheduled_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id?: string | null
          candidate_id: string
          created_at?: string
          employer_id: string
          id?: string
          job_id?: string | null
          location?: string | null
          meeting_url?: string | null
          notes?: string | null
          scheduled_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          application_id?: string | null
          candidate_id?: string
          created_at?: string
          employer_id?: string
          id?: string
          job_id?: string | null
          location?: string | null
          meeting_url?: string | null
          notes?: string | null
          scheduled_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interviews_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interviews_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          city: string | null
          company: string | null
          country: string | null
          created_at: string
          description: string | null
          education_required:
            | Database["public"]["Enums"]["education_level"]
            | null
          employer_id: string
          employment_type: Database["public"]["Enums"]["employment_type"]
          featured: boolean
          id: string
          industry: string | null
          languages: string[]
          location: string | null
          min_experience: number | null
          salary: string | null
          salary_currency: string
          salary_max: number | null
          salary_min: number | null
          state: string | null
          status: string
          tags: string[]
          title: string
          type: string | null
          updated_at: string
          work_mode: Database["public"]["Enums"]["work_mode"]
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          education_required?:
            | Database["public"]["Enums"]["education_level"]
            | null
          employer_id: string
          employment_type?: Database["public"]["Enums"]["employment_type"]
          featured?: boolean
          id?: string
          industry?: string | null
          languages?: string[]
          location?: string | null
          min_experience?: number | null
          salary?: string | null
          salary_currency?: string
          salary_max?: number | null
          salary_min?: number | null
          state?: string | null
          status?: string
          tags?: string[]
          title: string
          type?: string | null
          updated_at?: string
          work_mode?: Database["public"]["Enums"]["work_mode"]
        }
        Update: {
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          education_required?:
            | Database["public"]["Enums"]["education_level"]
            | null
          employer_id?: string
          employment_type?: Database["public"]["Enums"]["employment_type"]
          featured?: boolean
          id?: string
          industry?: string | null
          languages?: string[]
          location?: string | null
          min_experience?: number | null
          salary?: string | null
          salary_currency?: string
          salary_max?: number | null
          salary_min?: number | null
          state?: string | null
          status?: string
          tags?: string[]
          title?: string
          type?: string | null
          updated_at?: string
          work_mode?: Database["public"]["Enums"]["work_mode"]
        }
        Relationships: []
      }
      leave_requests: {
        Row: {
          company_id: string
          created_at: string
          employee_id: string
          end_date: string
          id: string
          leave_type: Database["public"]["Enums"]["leave_type"]
          reason: string | null
          requester_id: string | null
          review_note: string | null
          start_date: string
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          employee_id: string
          end_date: string
          id?: string
          leave_type?: Database["public"]["Enums"]["leave_type"]
          reason?: string | null
          requester_id?: string | null
          review_note?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          employee_id?: string
          end_date?: string
          id?: string
          leave_type?: Database["public"]["Enums"]["leave_type"]
          reason?: string | null
          requester_id?: string | null
          review_note?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string | null
        }
        Relationships: []
      }
      offers: {
        Row: {
          application_id: string | null
          candidate_id: string
          created_at: string
          currency: string
          employer_id: string
          employment_type: Database["public"]["Enums"]["employment_type"]
          id: string
          job_id: string | null
          job_title: string
          message: string | null
          pay_frequency: Database["public"]["Enums"]["pay_frequency"]
          responded_at: string | null
          salary_amount: number | null
          start_date: string | null
          status: Database["public"]["Enums"]["offer_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id?: string | null
          candidate_id: string
          created_at?: string
          currency?: string
          employer_id: string
          employment_type?: Database["public"]["Enums"]["employment_type"]
          id?: string
          job_id?: string | null
          job_title: string
          message?: string | null
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          responded_at?: string | null
          salary_amount?: number | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["offer_status"]
          updated_at?: string
        }
        Update: {
          application_id?: string | null
          candidate_id?: string
          created_at?: string
          currency?: string
          employer_id?: string
          employment_type?: Database["public"]["Enums"]["employment_type"]
          id?: string
          job_id?: string | null
          job_title?: string
          message?: string | null
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          responded_at?: string | null
          salary_amount?: number | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["offer_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          company_id: string
          created_at: string
          currency: string
          id: string
          pay_date: string
          pay_frequency: Database["public"]["Enums"]["pay_frequency"]
          period_label: string
          status: Database["public"]["Enums"]["payroll_status"]
          total_commission: number
          total_gross: number
          total_net: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          currency?: string
          id?: string
          pay_date: string
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          period_label: string
          status?: Database["public"]["Enums"]["payroll_status"]
          total_commission?: number
          total_gross?: number
          total_net?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          currency?: string
          id?: string
          pay_date?: string
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          period_label?: string
          status?: Database["public"]["Enums"]["payroll_status"]
          total_commission?: number
          total_gross?: number
          total_net?: number
          updated_at?: string
        }
        Relationships: []
      }
      payslips: {
        Row: {
          allowances: number
          bonus: number
          company_id: string
          created_at: string
          currency: string
          deductions: number
          employee_id: string
          gross_pay: number
          id: string
          net_pay: number
          overtime: number
          payroll_run_id: string
          staffing_commission: number
          tax: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          allowances?: number
          bonus?: number
          company_id: string
          created_at?: string
          currency?: string
          deductions?: number
          employee_id: string
          gross_pay?: number
          id?: string
          net_pay?: number
          overtime?: number
          payroll_run_id: string
          staffing_commission?: number
          tax?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          allowances?: number
          bonus?: number
          company_id?: string
          created_at?: string
          currency?: string
          deductions?: number
          employee_id?: string
          gross_pay?: number
          id?: string
          net_pay?: number
          overtime?: number
          payroll_run_id?: string
          staffing_commission?: number
          tax?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"]
          availability: string | null
          avatar_url: string | null
          bio: string | null
          cac_document_url: string | null
          cac_filename: string | null
          cac_rejection_reason: string | null
          cac_status: string
          cac_uploaded_at: string | null
          certifications: string[]
          company_name: string | null
          country: string | null
          created_at: string
          currency: string | null
          cv_filename: string | null
          cv_url: string | null
          education_level: Database["public"]["Enums"]["education_level"] | null
          email: string
          full_name: string | null
          headline: string | null
          id: string
          id_document_url: string | null
          id_filename: string | null
          id_rejection_reason: string | null
          id_status: Database["public"]["Enums"]["verification_status"]
          id_uploaded_at: string | null
          industry: string | null
          language: string | null
          languages: string[]
          location: string | null
          notification_prefs: NonNullable<Json>
          open_to: string | null
          phone: string | null
          privacy_prefs: NonNullable<Json>
          profile_status: string | null
          recent_employer: string | null
          salary_expectation: string | null
          skills: string[]
          subscription_tier: string
          suspended: boolean
          timezone: string | null
          trust_score: number
          updated_at: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"]
          availability?: string | null
          avatar_url?: string | null
          bio?: string | null
          cac_document_url?: string | null
          cac_filename?: string | null
          cac_rejection_reason?: string | null
          cac_status?: string
          cac_uploaded_at?: string | null
          certifications?: string[]
          company_name?: string | null
          country?: string | null
          created_at?: string
          currency?: string | null
          cv_filename?: string | null
          cv_url?: string | null
          education_level?:
            | Database["public"]["Enums"]["education_level"]
            | null
          email: string
          full_name?: string | null
          headline?: string | null
          id: string
          id_document_url?: string | null
          id_filename?: string | null
          id_rejection_reason?: string | null
          id_status?: Database["public"]["Enums"]["verification_status"]
          id_uploaded_at?: string | null
          industry?: string | null
          language?: string | null
          languages?: string[]
          location?: string | null
          notification_prefs?: NonNullable<Json>
          open_to?: string | null
          phone?: string | null
          privacy_prefs?: NonNullable<Json>
          profile_status?: string | null
          recent_employer?: string | null
          salary_expectation?: string | null
          skills?: string[]
          subscription_tier?: string
          suspended?: boolean
          timezone?: string | null
          trust_score?: number
          updated_at?: string
          years_experience?: number | null
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"]
          availability?: string | null
          avatar_url?: string | null
          bio?: string | null
          cac_document_url?: string | null
          cac_filename?: string | null
          cac_rejection_reason?: string | null
          cac_status?: string
          cac_uploaded_at?: string | null
          certifications?: string[]
          company_name?: string | null
          country?: string | null
          created_at?: string
          currency?: string | null
          cv_filename?: string | null
          cv_url?: string | null
          education_level?:
            | Database["public"]["Enums"]["education_level"]
            | null
          email?: string
          full_name?: string | null
          headline?: string | null
          id?: string
          id_document_url?: string | null
          id_filename?: string | null
          id_rejection_reason?: string | null
          id_status?: Database["public"]["Enums"]["verification_status"]
          id_uploaded_at?: string | null
          industry?: string | null
          language?: string | null
          languages?: string[]
          location?: string | null
          notification_prefs?: NonNullable<Json>
          open_to?: string | null
          phone?: string | null
          privacy_prefs?: NonNullable<Json>
          profile_status?: string | null
          recent_employer?: string | null
          salary_expectation?: string | null
          skills?: string[]
          subscription_tier?: string
          suspended?: boolean
          timezone?: string | null
          trust_score?: number
          updated_at?: string
          years_experience?: number | null
        }
        Relationships: []
      }
      recruiter_seats: {
        Row: {
          can_manage_candidates: boolean
          can_manage_payroll: boolean
          can_post_jobs: boolean
          company_id: string
          created_at: string
          email: string
          full_name: string | null
          id: string
          recruiter_id: string | null
          status: Database["public"]["Enums"]["seat_status"]
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          can_manage_candidates?: boolean
          can_manage_payroll?: boolean
          can_post_jobs?: boolean
          company_id: string
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          recruiter_id?: string | null
          status?: Database["public"]["Enums"]["seat_status"]
          title?: string | null
          updated_at?: string
        }
        Update: {
          can_manage_candidates?: boolean
          can_manage_payroll?: boolean
          can_post_jobs?: boolean
          company_id?: string
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          recruiter_id?: string | null
          status?: Database["public"]["Enums"]["seat_status"]
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_profile: {
        Args: { _target: string; _viewer: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      account_type: "talent" | "company"
      app_role: "super_admin" | "admin" | "employer" | "talent"
      education_level:
        | "none"
        | "primary"
        | "secondary"
        | "vocational"
        | "diploma"
        | "bachelor"
        | "master"
        | "phd"
        | "professional"
      employee_status:
        | "probation"
        | "active"
        | "on_leave"
        | "suspended"
        | "resigned"
        | "terminated"
      employment_type:
        | "full_time"
        | "part_time"
        | "contract"
        | "freelance"
        | "internship"
        | "apprenticeship"
        | "temporary"
        | "seasonal"
        | "gig"
        | "volunteer"
      leave_type:
        | "annual"
        | "sick"
        | "maternity"
        | "paternity"
        | "unpaid"
        | "compassionate"
        | "study"
      lifecycle_event_type:
        | "promotion"
        | "transfer"
        | "probation_update"
        | "disciplinary"
        | "performance_review"
        | "contract_change"
        | "resignation"
        | "termination"
        | "exit_interview"
      notification_type:
        | "system"
        | "application"
        | "interview"
        | "offer"
        | "message"
        | "payroll"
        | "verification"
        | "broadcast"
      offer_status: "sent" | "accepted" | "declined" | "withdrawn" | "expired"
      pay_frequency:
        | "hourly"
        | "daily"
        | "weekly"
        | "bi_weekly"
        | "monthly"
        | "contract"
      payroll_status:
        | "draft"
        | "pending_approval"
        | "approved"
        | "paid"
        | "cancelled"
      request_status: "pending" | "approved" | "rejected" | "cancelled"
      seat_status: "invited" | "active" | "revoked"
      verification_status: "not_submitted" | "pending" | "approved" | "rejected"
      work_mode: "onsite" | "remote" | "hybrid"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_type: ["talent", "company"],
      app_role: ["super_admin", "admin", "employer", "talent"],
      education_level: [
        "none",
        "primary",
        "secondary",
        "vocational",
        "diploma",
        "bachelor",
        "master",
        "phd",
        "professional",
      ],
      employee_status: [
        "probation",
        "active",
        "on_leave",
        "suspended",
        "resigned",
        "terminated",
      ],
      employment_type: [
        "full_time",
        "part_time",
        "contract",
        "freelance",
        "internship",
        "apprenticeship",
        "temporary",
        "seasonal",
        "gig",
        "volunteer",
      ],
      leave_type: [
        "annual",
        "sick",
        "maternity",
        "paternity",
        "unpaid",
        "compassionate",
        "study",
      ],
      lifecycle_event_type: [
        "promotion",
        "transfer",
        "probation_update",
        "disciplinary",
        "performance_review",
        "contract_change",
        "resignation",
        "termination",
        "exit_interview",
      ],
      notification_type: [
        "system",
        "application",
        "interview",
        "offer",
        "message",
        "payroll",
        "verification",
        "broadcast",
      ],
      offer_status: ["sent", "accepted", "declined", "withdrawn", "expired"],
      pay_frequency: [
        "hourly",
        "daily",
        "weekly",
        "bi_weekly",
        "monthly",
        "contract",
      ],
      payroll_status: [
        "draft",
        "pending_approval",
        "approved",
        "paid",
        "cancelled",
      ],
      request_status: ["pending", "approved", "rejected", "cancelled"],
      seat_status: ["invited", "active", "revoked"],
      verification_status: ["not_submitted", "pending", "approved", "rejected"],
      work_mode: ["onsite", "remote", "hybrid"],
    },
  },
} as const
