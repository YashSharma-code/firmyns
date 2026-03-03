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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          company_id: string
          created_at: string
          entity_id: string | null
          entity_label: string | null
          entity_type: string
          id: string
          ip_address: string | null
          metadata: Json | null
          user_id: string
        }
        Insert: {
          action: string
          company_id: string
          created_at?: string
          entity_id?: string | null
          entity_label?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          user_id: string
        }
        Update: {
          action?: string
          company_id?: string
          created_at?: string
          entity_id?: string | null
          entity_label?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      approvals: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          comment: string | null
          company_id: string
          created_at: string
          entity_id: string
          entity_type: Database["public"]["Enums"]["document_entity"]
          id: string
          requested_by: string | null
          status: Database["public"]["Enums"]["approval_status"]
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          comment?: string | null
          company_id: string
          created_at?: string
          entity_id: string
          entity_type: Database["public"]["Enums"]["document_entity"]
          id?: string
          requested_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          comment?: string | null
          company_id?: string
          created_at?: string
          entity_id?: string
          entity_type?: Database["public"]["Enums"]["document_entity"]
          id?: string
          requested_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
        }
        Relationships: [
          {
            foreignKeyName: "approvals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          assigned_to_employee_id: string | null
          category: string | null
          company_id: string
          created_at: string
          custodian: string | null
          depreciation_method: string | null
          id: string
          location: string | null
          name: string
          notes: string | null
          project_id: string | null
          purchase_date: string | null
          purchase_value: number | null
          salvage_value: number | null
          serial_number: string | null
          useful_life_years: number | null
          warranty_upto: string | null
        }
        Insert: {
          assigned_to_employee_id?: string | null
          category?: string | null
          company_id: string
          created_at?: string
          custodian?: string | null
          depreciation_method?: string | null
          id?: string
          location?: string | null
          name: string
          notes?: string | null
          project_id?: string | null
          purchase_date?: string | null
          purchase_value?: number | null
          salvage_value?: number | null
          serial_number?: string | null
          useful_life_years?: number | null
          warranty_upto?: string | null
        }
        Update: {
          assigned_to_employee_id?: string | null
          category?: string | null
          company_id?: string
          created_at?: string
          custodian?: string | null
          depreciation_method?: string | null
          id?: string
          location?: string | null
          name?: string
          notes?: string | null
          project_id?: string | null
          purchase_date?: string | null
          purchase_value?: number | null
          salvage_value?: number | null
          serial_number?: string | null
          useful_life_years?: number | null
          warranty_upto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_assigned_to_employee_id_fkey"
            columns: ["assigned_to_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          company_id: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: Json
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          company_id: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          company_id?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_accounts: {
        Row: {
          account_name: string
          account_number: string | null
          bank_name: string | null
          company_id: string
          created_at: string
          current_balance: number
          id: string
          ifsc: string | null
          is_primary: boolean
          opening_balance: number
        }
        Insert: {
          account_name: string
          account_number?: string | null
          bank_name?: string | null
          company_id: string
          created_at?: string
          current_balance?: number
          id?: string
          ifsc?: string | null
          is_primary?: boolean
          opening_balance?: number
        }
        Update: {
          account_name?: string
          account_number?: string | null
          bank_name?: string | null
          company_id?: string
          created_at?: string
          current_balance?: number
          id?: string
          ifsc?: string | null
          is_primary?: boolean
          opening_balance?: number
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_transactions: {
        Row: {
          balance: number
          bank_account_id: string
          company_id: string
          created_at: string
          credit: number
          debit: number
          description: string | null
          id: string
          is_reconciled: boolean
          reconciled_entity_id: string | null
          reconciled_entity_type: string | null
          reference: string | null
          transaction_date: string
        }
        Insert: {
          balance?: number
          bank_account_id: string
          company_id: string
          created_at?: string
          credit?: number
          debit?: number
          description?: string | null
          id?: string
          is_reconciled?: boolean
          reconciled_entity_id?: string | null
          reconciled_entity_type?: string | null
          reference?: string | null
          transaction_date?: string
        }
        Update: {
          balance?: number
          bank_account_id?: string
          company_id?: string
          created_at?: string
          credit?: number
          debit?: number
          description?: string | null
          id?: string
          is_reconciled?: boolean
          reconciled_entity_id?: string | null
          reconciled_entity_type?: string | null
          reference?: string | null
          transaction_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_transactions_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_transactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      board_meetings: {
        Row: {
          agenda: string | null
          attendees: string[] | null
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          location: string | null
          meeting_date: string
          meeting_time: string | null
          meeting_type: string
          minutes_path: string | null
          reminder_days: number | null
          resolution_text: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          agenda?: string | null
          attendees?: string[] | null
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          location?: string | null
          meeting_date: string
          meeting_time?: string | null
          meeting_type?: string
          minutes_path?: string | null
          reminder_days?: number | null
          resolution_text?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          agenda?: string | null
          attendees?: string[] | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          location?: string | null
          meeting_date?: string
          meeting_time?: string | null
          meeting_type?: string
          minutes_path?: string | null
          reminder_days?: number | null
          resolution_text?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "board_meetings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      business_locations: {
        Row: {
          company_id: string
          contact_email: string | null
          contact_person: string | null
          contact_phone: string | null
          created_at: string
          full_address: string | null
          gst_filing_frequency: string | null
          gst_jurisdiction: string | null
          gst_registration_date: string | null
          gst_registration_type: string | null
          gst_username: string | null
          gstin: string | null
          id: string
          is_active: boolean
          is_primary_registered: boolean
          location_name: string
          location_type: string
          state: string | null
          state_code: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string
          full_address?: string | null
          gst_filing_frequency?: string | null
          gst_jurisdiction?: string | null
          gst_registration_date?: string | null
          gst_registration_type?: string | null
          gst_username?: string | null
          gstin?: string | null
          id?: string
          is_active?: boolean
          is_primary_registered?: boolean
          location_name: string
          location_type?: string
          state?: string | null
          state_code?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string
          full_address?: string | null
          gst_filing_frequency?: string | null
          gst_jurisdiction?: string | null
          gst_registration_date?: string | null
          gst_registration_type?: string | null
          gst_username?: string | null
          gstin?: string | null
          id?: string
          is_active?: boolean
          is_primary_registered?: boolean
          location_name?: string
          location_type?: string
          state?: string | null
          state_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_locations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      cap_table_entries: {
        Row: {
          company_id: string
          created_at: string
          date: string | null
          funding_round_id: string | null
          id: string
          investment_amount: number | null
          notes: string | null
          percentage: number | null
          share_type: string | null
          shareholder_name: string
          shareholder_type: string | null
          shares: number
        }
        Insert: {
          company_id: string
          created_at?: string
          date?: string | null
          funding_round_id?: string | null
          id?: string
          investment_amount?: number | null
          notes?: string | null
          percentage?: number | null
          share_type?: string | null
          shareholder_name: string
          shareholder_type?: string | null
          shares?: number
        }
        Update: {
          company_id?: string
          created_at?: string
          date?: string | null
          funding_round_id?: string | null
          id?: string
          investment_amount?: number | null
          notes?: string | null
          percentage?: number | null
          share_type?: string | null
          shareholder_name?: string
          shareholder_type?: string | null
          shares?: number
        }
        Relationships: [
          {
            foreignKeyName: "cap_table_entries_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cap_table_entries_funding_round_id_fkey"
            columns: ["funding_round_id"]
            isOneToOne: false
            referencedRelation: "funding_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      change_log: {
        Row: {
          changed_at: string
          changed_by: string | null
          company_id: string
          entity_id: string
          entity_type: string
          field_name: string
          id: string
          new_value: string | null
          old_value: string | null
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          company_id: string
          entity_id: string
          entity_type: string
          field_name: string
          id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          company_id?: string
          entity_id?: string
          entity_type?: string
          field_name?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "change_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_of_accounts: {
        Row: {
          account_code: string
          account_name: string
          account_type: string
          company_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          parent_id: string | null
        }
        Insert: {
          account_code: string
          account_name: string
          account_type?: string
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          parent_id?: string | null
        }
        Update: {
          account_code?: string
          account_name?: string
          account_type?: string
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chart_of_accounts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chart_of_accounts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          address: string | null
          approved_at: string | null
          approved_by: string | null
          cin: string | null
          compliance_seeded: boolean | null
          corporate_office_address: string | null
          created_at: string
          currency: string
          email: string | null
          employee_range: string | null
          entity_type: string | null
          financial_year_start_month: number
          food_related: boolean | null
          gst_registered: boolean | null
          gst_state: string | null
          gstin: string | null
          handles_chemicals: boolean | null
          has_csr_grant: boolean | null
          id: string
          industry_type: string | null
          letterhead_url: string | null
          logo_url: string | null
          max_users: number
          name: string
          onboarding_status: string
          pan: string | null
          pays_salaries: boolean | null
          phone: string | null
          registered_address: string | null
          registration_state: string | null
          signature_block: string | null
          trade_name: string | null
          updated_at: string
          uses_machinery: boolean | null
          website: string | null
        }
        Insert: {
          address?: string | null
          approved_at?: string | null
          approved_by?: string | null
          cin?: string | null
          compliance_seeded?: boolean | null
          corporate_office_address?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          employee_range?: string | null
          entity_type?: string | null
          financial_year_start_month?: number
          food_related?: boolean | null
          gst_registered?: boolean | null
          gst_state?: string | null
          gstin?: string | null
          handles_chemicals?: boolean | null
          has_csr_grant?: boolean | null
          id?: string
          industry_type?: string | null
          letterhead_url?: string | null
          logo_url?: string | null
          max_users?: number
          name: string
          onboarding_status?: string
          pan?: string | null
          pays_salaries?: boolean | null
          phone?: string | null
          registered_address?: string | null
          registration_state?: string | null
          signature_block?: string | null
          trade_name?: string | null
          updated_at?: string
          uses_machinery?: boolean | null
          website?: string | null
        }
        Update: {
          address?: string | null
          approved_at?: string | null
          approved_by?: string | null
          cin?: string | null
          compliance_seeded?: boolean | null
          corporate_office_address?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          employee_range?: string | null
          entity_type?: string | null
          financial_year_start_month?: number
          food_related?: boolean | null
          gst_registered?: boolean | null
          gst_state?: string | null
          gstin?: string | null
          handles_chemicals?: boolean | null
          has_csr_grant?: boolean | null
          id?: string
          industry_type?: string | null
          letterhead_url?: string | null
          logo_url?: string | null
          max_users?: number
          name?: string
          onboarding_status?: string
          pan?: string | null
          pays_salaries?: boolean | null
          phone?: string | null
          registered_address?: string | null
          registration_state?: string | null
          signature_block?: string | null
          trade_name?: string | null
          updated_at?: string
          uses_machinery?: boolean | null
          website?: string | null
        }
        Relationships: []
      }
      company_branches: {
        Row: {
          address: string | null
          branch_name: string
          city: string | null
          company_id: string
          created_at: string
          id: string
          is_active: boolean | null
          pincode: string | null
          state: string | null
        }
        Insert: {
          address?: string | null
          branch_name: string
          city?: string | null
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          pincode?: string | null
          state?: string | null
        }
        Update: {
          address?: string | null
          branch_name?: string
          city?: string | null
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          pincode?: string | null
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_branches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_credits: {
        Row: {
          company_id: string
          created_at: string | null
          credit_type: string
          credits_total: number
          credits_used: number
          id: string
          period_end: string
          period_start: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          credit_type: string
          credits_total?: number
          credits_used?: number
          id?: string
          period_end: string
          period_start: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          credit_type?: string
          credits_total?: number
          credits_used?: number
          id?: string
          period_end?: string
          period_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_credits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_embeddings: {
        Row: {
          company_id: string
          created_at: string
          embedding_hash: string | null
          embedding_type: string
          id: string
          impact_text: string | null
          innovation_text: string | null
          problem_text: string | null
          solution_text: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          embedding_hash?: string | null
          embedding_type?: string
          id?: string
          impact_text?: string | null
          innovation_text?: string | null
          problem_text?: string | null
          solution_text?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          embedding_hash?: string | null
          embedding_type?: string
          id?: string
          impact_text?: string | null
          innovation_text?: string | null
          problem_text?: string | null
          solution_text?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_embeddings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_grant_match_scores: {
        Row: {
          ai_why_matched: string[] | null
          ai_why_not_higher: string[] | null
          company_id: string
          created_at: string
          deadline_urgency: number | null
          doc_readiness: number | null
          effort_score: number | null
          effort_vs_reward: number | null
          eligibility_confidence: number | null
          expected_value_score: number | null
          id: string
          impact_alignment: number | null
          match_confidence: string | null
          match_id: string
          narrative_fit: number | null
          penalties: Json | null
          registration_readiness: number | null
          reward_score: number | null
          scheme_id: string
          sector_theme_fit: number | null
          stage_ticket_fit: number | null
          tech_innovation: number | null
          total_score: number | null
          venture_profile_completeness: number | null
        }
        Insert: {
          ai_why_matched?: string[] | null
          ai_why_not_higher?: string[] | null
          company_id: string
          created_at?: string
          deadline_urgency?: number | null
          doc_readiness?: number | null
          effort_score?: number | null
          effort_vs_reward?: number | null
          eligibility_confidence?: number | null
          expected_value_score?: number | null
          id?: string
          impact_alignment?: number | null
          match_confidence?: string | null
          match_id: string
          narrative_fit?: number | null
          penalties?: Json | null
          registration_readiness?: number | null
          reward_score?: number | null
          scheme_id: string
          sector_theme_fit?: number | null
          stage_ticket_fit?: number | null
          tech_innovation?: number | null
          total_score?: number | null
          venture_profile_completeness?: number | null
        }
        Update: {
          ai_why_matched?: string[] | null
          ai_why_not_higher?: string[] | null
          company_id?: string
          created_at?: string
          deadline_urgency?: number | null
          doc_readiness?: number | null
          effort_score?: number | null
          effort_vs_reward?: number | null
          eligibility_confidence?: number | null
          expected_value_score?: number | null
          id?: string
          impact_alignment?: number | null
          match_confidence?: string | null
          match_id?: string
          narrative_fit?: number | null
          penalties?: Json | null
          registration_readiness?: number | null
          reward_score?: number | null
          scheme_id?: string
          sector_theme_fit?: number | null
          stage_ticket_fit?: number | null
          tech_innovation?: number | null
          total_score?: number | null
          venture_profile_completeness?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "company_grant_match_scores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_grant_match_scores_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "company_grant_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_grant_match_scores_scheme_id_fkey"
            columns: ["scheme_id"]
            isOneToOne: false
            referencedRelation: "grant_schemes"
            referencedColumns: ["id"]
          },
        ]
      }
      company_grant_matches: {
        Row: {
          applied_at: string | null
          company_id: string
          created_at: string | null
          eligibility_gaps: Json | null
          fit_score: number | null
          grant_scheme_id: string
          hard_filter_passed: boolean | null
          id: string
          match_reasons: Json | null
          saved_at: string | null
          scoring_breakdown: Json | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          applied_at?: string | null
          company_id: string
          created_at?: string | null
          eligibility_gaps?: Json | null
          fit_score?: number | null
          grant_scheme_id: string
          hard_filter_passed?: boolean | null
          id?: string
          match_reasons?: Json | null
          saved_at?: string | null
          scoring_breakdown?: Json | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          applied_at?: string | null
          company_id?: string
          created_at?: string | null
          eligibility_gaps?: Json | null
          fit_score?: number | null
          grant_scheme_id?: string
          hard_filter_passed?: boolean | null
          id?: string
          match_reasons?: Json | null
          saved_at?: string | null
          scoring_breakdown?: Json | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_grant_matches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_grant_matches_grant_scheme_id_fkey"
            columns: ["grant_scheme_id"]
            isOneToOne: false
            referencedRelation: "grant_schemes"
            referencedColumns: ["id"]
          },
        ]
      }
      company_profiles: {
        Row: {
          business_model: string | null
          climate_impact: boolean | null
          company_id: string
          competitive_landscape: string | null
          csr1_status: string | null
          differentiation: string | null
          dpiit_status: string | null
          employee_band: string | null
          export_oriented: boolean | null
          funding_stage_detail: string | null
          gstin_status: string | null
          id: string
          incorporation_date: string | null
          legal_type: string | null
          market_notes: string | null
          moat_notes: string | null
          msme_udyam_status: string | null
          ngo_darpan: string | null
          problem_statement: string | null
          registration_state: string | null
          revenue_band: string | null
          revenue_model_detail: string | null
          rural_focus: boolean | null
          sam: number | null
          sector: string | null
          sector_tags: string[] | null
          social_impact: string | null
          solution_description: string | null
          som: number | null
          stage: string | null
          tam: number | null
          target_customers: string | null
          technology_description: string | null
          trl_level: number | null
          updated_at: string
          updated_by: string | null
          use_case_examples: string | null
          value_proposition: string | null
          website: string | null
          women_led: boolean | null
        }
        Insert: {
          business_model?: string | null
          climate_impact?: boolean | null
          company_id: string
          competitive_landscape?: string | null
          csr1_status?: string | null
          differentiation?: string | null
          dpiit_status?: string | null
          employee_band?: string | null
          export_oriented?: boolean | null
          funding_stage_detail?: string | null
          gstin_status?: string | null
          id?: string
          incorporation_date?: string | null
          legal_type?: string | null
          market_notes?: string | null
          moat_notes?: string | null
          msme_udyam_status?: string | null
          ngo_darpan?: string | null
          problem_statement?: string | null
          registration_state?: string | null
          revenue_band?: string | null
          revenue_model_detail?: string | null
          rural_focus?: boolean | null
          sam?: number | null
          sector?: string | null
          sector_tags?: string[] | null
          social_impact?: string | null
          solution_description?: string | null
          som?: number | null
          stage?: string | null
          tam?: number | null
          target_customers?: string | null
          technology_description?: string | null
          trl_level?: number | null
          updated_at?: string
          updated_by?: string | null
          use_case_examples?: string | null
          value_proposition?: string | null
          website?: string | null
          women_led?: boolean | null
        }
        Update: {
          business_model?: string | null
          climate_impact?: boolean | null
          company_id?: string
          competitive_landscape?: string | null
          csr1_status?: string | null
          differentiation?: string | null
          dpiit_status?: string | null
          employee_band?: string | null
          export_oriented?: boolean | null
          funding_stage_detail?: string | null
          gstin_status?: string | null
          id?: string
          incorporation_date?: string | null
          legal_type?: string | null
          market_notes?: string | null
          moat_notes?: string | null
          msme_udyam_status?: string | null
          ngo_darpan?: string | null
          problem_statement?: string | null
          registration_state?: string | null
          revenue_band?: string | null
          revenue_model_detail?: string | null
          rural_focus?: boolean | null
          sam?: number | null
          sector?: string | null
          sector_tags?: string[] | null
          social_impact?: string | null
          solution_description?: string | null
          som?: number | null
          stage?: string | null
          tam?: number | null
          target_customers?: string | null
          technology_description?: string | null
          trl_level?: number | null
          updated_at?: string
          updated_by?: string | null
          use_case_examples?: string | null
          value_proposition?: string | null
          website?: string | null
          women_led?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "company_profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_subscriptions: {
        Row: {
          company_id: string
          created_at: string | null
          expires_at: string | null
          id: string
          is_early_adopter: boolean | null
          plan_id: string
          started_at: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_early_adopter?: boolean | null
          plan_id: string
          started_at?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_early_adopter?: boolean | null
          plan_id?: string
          started_at?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_subscriptions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      company_users: {
        Row: {
          approval_status: string
          company_id: string
          consent_completed: boolean
          created_at: string
          id: string
          is_active: boolean
          onboarding_completed: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          approval_status?: string
          company_id: string
          consent_completed?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          onboarding_completed?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          approval_status?: string
          company_id?: string
          consent_completed?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          onboarding_completed?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_users_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      comparative_statements: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          company_id: string
          created_at: string
          id: string
          justification: string | null
          policy_threshold: number
          purchase_request_id: string
          required_quotes: number
          status: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          company_id: string
          created_at?: string
          id?: string
          justification?: string | null
          policy_threshold?: number
          purchase_request_id: string
          required_quotes?: number
          status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          company_id?: string
          created_at?: string
          id?: string
          justification?: string | null
          policy_threshold?: number
          purchase_request_id?: string
          required_quotes?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "comparative_statements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comparative_statements_purchase_request_id_fkey"
            columns: ["purchase_request_id"]
            isOneToOne: true
            referencedRelation: "purchase_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_completions: {
        Row: {
          company_id: string
          completed_on: string
          compliance_item_id: string
          created_at: string
          document_id: string | null
          id: string
          remarks: string | null
        }
        Insert: {
          company_id: string
          completed_on?: string
          compliance_item_id: string
          created_at?: string
          document_id?: string | null
          id?: string
          remarks?: string | null
        }
        Update: {
          company_id?: string
          completed_on?: string
          compliance_item_id?: string
          created_at?: string
          document_id?: string | null
          id?: string
          remarks?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_completions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_completions_compliance_item_id_fkey"
            columns: ["compliance_item_id"]
            isOneToOne: false
            referencedRelation: "compliance_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_completions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_items: {
        Row: {
          category: string
          company_id: string
          created_at: string
          due_date: string
          frequency: string | null
          gstin: string | null
          id: string
          location_id: string | null
          location_name: string | null
          name: string
          notes: string | null
          penalty_note: string | null
          project_id: string | null
          status: string
        }
        Insert: {
          category: string
          company_id: string
          created_at?: string
          due_date: string
          frequency?: string | null
          gstin?: string | null
          id?: string
          location_id?: string | null
          location_name?: string | null
          name: string
          notes?: string | null
          penalty_note?: string | null
          project_id?: string | null
          status?: string
        }
        Update: {
          category?: string
          company_id?: string
          created_at?: string
          due_date?: string
          frequency?: string | null
          gstin?: string | null
          id?: string
          location_id?: string | null
          location_name?: string | null
          name?: string
          notes?: string | null
          penalty_note?: string | null
          project_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_items_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_templates: {
        Row: {
          category: string
          compliance_name: string
          created_at: string
          description: string | null
          due_rule: string
          employee_range: string | null
          entity_type: string
          frequency: string
          gst_required: boolean
          id: string
          legal_form_name: string
          penalty_note: string | null
          state: string | null
        }
        Insert: {
          category?: string
          compliance_name: string
          created_at?: string
          description?: string | null
          due_rule: string
          employee_range?: string | null
          entity_type: string
          frequency?: string
          gst_required?: boolean
          id?: string
          legal_form_name: string
          penalty_note?: string | null
          state?: string | null
        }
        Update: {
          category?: string
          compliance_name?: string
          created_at?: string
          description?: string | null
          due_rule?: string
          employee_range?: string | null
          entity_type?: string
          frequency?: string
          gst_required?: boolean
          id?: string
          legal_form_name?: string
          penalty_note?: string | null
          state?: string | null
        }
        Relationships: []
      }
      consent_logs: {
        Row: {
          accepted: boolean
          accepted_at: string
          company_id: string | null
          id: string
          ip_address: string | null
          policy_type: string
          policy_version_id: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          accepted?: boolean
          accepted_at?: string
          company_id?: string | null
          id?: string
          ip_address?: string | null
          policy_type: string
          policy_version_id: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accepted?: boolean
          accepted_at?: string
          company_id?: string | null
          id?: string
          ip_address?: string | null
          policy_type?: string
          policy_version_id?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consent_logs_policy_version_id_fkey"
            columns: ["policy_version_id"]
            isOneToOne: false
            referencedRelation: "policy_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          address: string | null
          bank_account: string | null
          company_id: string
          created_at: string
          email: string | null
          gstin: string | null
          id: string
          ifsc: string | null
          msme: boolean | null
          name: string
          pan: string | null
          phone: string | null
          tds_applicable: boolean | null
          tds_rate: number | null
          tds_section: string | null
          type: Database["public"]["Enums"]["contact_type"]
          updated_at: string
        }
        Insert: {
          address?: string | null
          bank_account?: string | null
          company_id: string
          created_at?: string
          email?: string | null
          gstin?: string | null
          id?: string
          ifsc?: string | null
          msme?: boolean | null
          name: string
          pan?: string | null
          phone?: string | null
          tds_applicable?: boolean | null
          tds_rate?: number | null
          tds_section?: string | null
          type: Database["public"]["Enums"]["contact_type"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          bank_account?: string | null
          company_id?: string
          created_at?: string
          email?: string | null
          gstin?: string | null
          id?: string
          ifsc?: string | null
          msme?: boolean | null
          name?: string
          pan?: string | null
          phone?: string | null
          tds_applicable?: boolean | null
          tds_rate?: number | null
          tds_section?: string | null
          type?: Database["public"]["Enums"]["contact_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts_register: {
        Row: {
          company_id: string
          contract_party: string
          contract_type: string
          created_at: string
          deliverables: string | null
          document_path: string | null
          end_date: string | null
          id: string
          ip_ownership: boolean | null
          nda_signed: boolean | null
          notes: string | null
          payment_terms: string | null
          project_id: string | null
          renewal_alert_days: number | null
          services_provided: string | null
          start_date: string | null
          status: string | null
          title: string
          value: number | null
          vendor_type: string | null
        }
        Insert: {
          company_id: string
          contract_party: string
          contract_type: string
          created_at?: string
          deliverables?: string | null
          document_path?: string | null
          end_date?: string | null
          id?: string
          ip_ownership?: boolean | null
          nda_signed?: boolean | null
          notes?: string | null
          payment_terms?: string | null
          project_id?: string | null
          renewal_alert_days?: number | null
          services_provided?: string | null
          start_date?: string | null
          status?: string | null
          title: string
          value?: number | null
          vendor_type?: string | null
        }
        Update: {
          company_id?: string
          contract_party?: string
          contract_type?: string
          created_at?: string
          deliverables?: string | null
          document_path?: string | null
          end_date?: string | null
          id?: string
          ip_ownership?: boolean | null
          nda_signed?: boolean | null
          notes?: string | null
          payment_terms?: string | null
          project_id?: string | null
          renewal_alert_days?: number | null
          services_provided?: string | null
          start_date?: string | null
          status?: string | null
          title?: string
          value?: number | null
          vendor_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contracts_register_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_register_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      convertible_instruments: {
        Row: {
          agreement_document_id: string | null
          company_id: string
          conversion_trigger: string | null
          converted_at: string | null
          converted_round_id: string | null
          converted_share_price: number | null
          converted_shares: number | null
          created_at: string
          discount_percentage: number | null
          id: string
          instrument_type: string
          interest_rate: number | null
          investment_amount: number
          investment_date: string | null
          investor_name: string
          maturity_date: string | null
          notes: string | null
          status: string
          updated_at: string
          valuation_cap: number | null
        }
        Insert: {
          agreement_document_id?: string | null
          company_id: string
          conversion_trigger?: string | null
          converted_at?: string | null
          converted_round_id?: string | null
          converted_share_price?: number | null
          converted_shares?: number | null
          created_at?: string
          discount_percentage?: number | null
          id?: string
          instrument_type: string
          interest_rate?: number | null
          investment_amount?: number
          investment_date?: string | null
          investor_name: string
          maturity_date?: string | null
          notes?: string | null
          status?: string
          updated_at?: string
          valuation_cap?: number | null
        }
        Update: {
          agreement_document_id?: string | null
          company_id?: string
          conversion_trigger?: string | null
          converted_at?: string | null
          converted_round_id?: string | null
          converted_share_price?: number | null
          converted_shares?: number | null
          created_at?: string
          discount_percentage?: number | null
          id?: string
          instrument_type?: string
          interest_rate?: number | null
          investment_amount?: number
          investment_date?: string | null
          investor_name?: string
          maturity_date?: string | null
          notes?: string | null
          status?: string
          updated_at?: string
          valuation_cap?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "convertible_instruments_agreement_document_id_fkey"
            columns: ["agreement_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convertible_instruments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convertible_instruments_converted_round_id_fkey"
            columns: ["converted_round_id"]
            isOneToOne: false
            referencedRelation: "funding_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_usage_log: {
        Row: {
          action: string
          company_id: string
          created_at: string | null
          credits_consumed: number
          description: string | null
          id: string
          user_id: string
        }
        Insert: {
          action: string
          company_id: string
          created_at?: string | null
          credits_consumed?: number
          description?: string | null
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          company_id?: string
          created_at?: string | null
          credits_consumed?: number
          description?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_usage_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      csr_budget_heads: {
        Row: {
          approved_amount: number
          company_id: string
          created_at: string
          grant_id: string
          head_name: string
          id: string
          notes: string | null
        }
        Insert: {
          approved_amount?: number
          company_id: string
          created_at?: string
          grant_id: string
          head_name: string
          id?: string
          notes?: string | null
        }
        Update: {
          approved_amount?: number
          company_id?: string
          created_at?: string
          grant_id?: string
          head_name?: string
          id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "csr_budget_heads_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "csr_budget_heads_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "csr_grants"
            referencedColumns: ["id"]
          },
        ]
      }
      csr_grants: {
        Row: {
          agreement_ref: string | null
          company_id: string
          created_at: string
          discount_rate: number | null
          end_date: string | null
          funding_agency: string | null
          grant_category: string | null
          grant_name: string
          id: string
          monthly_burn: number | null
          next_report_date: string | null
          notes: string | null
          project_id: string | null
          reporting_cadence: string | null
          sanction_date: string | null
          sanctioned_amount: number
          start_date: string | null
          status: string
          uc_soe_due_date: string | null
          uc_soe_required: boolean | null
          uc_soe_status: string | null
          updated_at: string
        }
        Insert: {
          agreement_ref?: string | null
          company_id: string
          created_at?: string
          discount_rate?: number | null
          end_date?: string | null
          funding_agency?: string | null
          grant_category?: string | null
          grant_name: string
          id?: string
          monthly_burn?: number | null
          next_report_date?: string | null
          notes?: string | null
          project_id?: string | null
          reporting_cadence?: string | null
          sanction_date?: string | null
          sanctioned_amount?: number
          start_date?: string | null
          status?: string
          uc_soe_due_date?: string | null
          uc_soe_required?: boolean | null
          uc_soe_status?: string | null
          updated_at?: string
        }
        Update: {
          agreement_ref?: string | null
          company_id?: string
          created_at?: string
          discount_rate?: number | null
          end_date?: string | null
          funding_agency?: string | null
          grant_category?: string | null
          grant_name?: string
          id?: string
          monthly_burn?: number | null
          next_report_date?: string | null
          notes?: string | null
          project_id?: string | null
          reporting_cadence?: string | null
          sanction_date?: string | null
          sanctioned_amount?: number
          start_date?: string | null
          status?: string
          uc_soe_due_date?: string | null
          uc_soe_required?: boolean | null
          uc_soe_status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "csr_grants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "csr_grants_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      csr_tranches: {
        Row: {
          amount: number
          company_id: string
          conditions_checklist: Json | null
          conditions_completed: number | null
          conditions_total: number | null
          created_at: string
          expected_date: string | null
          grant_id: string
          id: string
          notes: string | null
          proofs_required: number | null
          proofs_uploaded: number | null
          received_date: string
          reference: string | null
          risk_haircut: number | null
          risk_status: string | null
          tranche_name: string | null
          tranche_number: number
          uc_soe_status: string | null
        }
        Insert: {
          amount?: number
          company_id: string
          conditions_checklist?: Json | null
          conditions_completed?: number | null
          conditions_total?: number | null
          created_at?: string
          expected_date?: string | null
          grant_id: string
          id?: string
          notes?: string | null
          proofs_required?: number | null
          proofs_uploaded?: number | null
          received_date?: string
          reference?: string | null
          risk_haircut?: number | null
          risk_status?: string | null
          tranche_name?: string | null
          tranche_number?: number
          uc_soe_status?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          conditions_checklist?: Json | null
          conditions_completed?: number | null
          conditions_total?: number | null
          created_at?: string
          expected_date?: string | null
          grant_id?: string
          id?: string
          notes?: string | null
          proofs_required?: number | null
          proofs_uploaded?: number | null
          received_date?: string
          reference?: string | null
          risk_haircut?: number | null
          risk_status?: string | null
          tranche_name?: string | null
          tranche_number?: number
          uc_soe_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "csr_tranches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "csr_tranches_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "csr_grants"
            referencedColumns: ["id"]
          },
        ]
      }
      data_retention_config: {
        Row: {
          auto_purge_enabled: boolean
          company_id: string
          created_at: string
          id: string
          last_purge_at: string | null
          retention_days: number
          updated_at: string
        }
        Insert: {
          auto_purge_enabled?: boolean
          company_id: string
          created_at?: string
          id?: string
          last_purge_at?: string | null
          retention_days?: number
          updated_at?: string
        }
        Update: {
          auto_purge_enabled?: boolean
          company_id?: string
          created_at?: string
          id?: string
          last_purge_at?: string | null
          retention_days?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_retention_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      data_room_access_log: {
        Row: {
          accessed_at: string
          company_id: string
          data_room_id: string
          id: string
          investor_email: string | null
          investor_name: string | null
          sections_viewed: string[] | null
        }
        Insert: {
          accessed_at?: string
          company_id: string
          data_room_id: string
          id?: string
          investor_email?: string | null
          investor_name?: string | null
          sections_viewed?: string[] | null
        }
        Update: {
          accessed_at?: string
          company_id?: string
          data_room_id?: string
          id?: string
          investor_email?: string | null
          investor_name?: string | null
          sections_viewed?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "data_room_access_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "data_room_access_log_data_room_id_fkey"
            columns: ["data_room_id"]
            isOneToOne: false
            referencedRelation: "data_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      data_rooms: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          share_token: string | null
          title: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          share_token?: string | null
          title?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          share_token?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_rooms_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      data_sharing_consents: {
        Row: {
          can_export: boolean | null
          can_view: boolean | null
          company_id: string
          created_at: string | null
          granted_at: string | null
          granted_by: string
          granted_to_role_type: string
          granted_to_user_id: string
          id: string
          is_active: boolean | null
          module: string
          notes: string | null
          revoked_at: string | null
        }
        Insert: {
          can_export?: boolean | null
          can_view?: boolean | null
          company_id: string
          created_at?: string | null
          granted_at?: string | null
          granted_by: string
          granted_to_role_type: string
          granted_to_user_id: string
          id?: string
          is_active?: boolean | null
          module: string
          notes?: string | null
          revoked_at?: string | null
        }
        Update: {
          can_export?: boolean | null
          can_view?: boolean | null
          company_id?: string
          created_at?: string | null
          granted_at?: string | null
          granted_by?: string
          granted_to_role_type?: string
          granted_to_user_id?: string
          id?: string
          is_active?: boolean | null
          module?: string
          notes?: string | null
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "data_sharing_consents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      dd_checklist_status: {
        Row: {
          company_id: string
          created_at: string
          document_id: string | null
          expiry_date: string | null
          id: string
          item_key: string
          owner_user_id: string | null
          remarks: string | null
          reviewer_user_id: string | null
          status: string
          updated_at: string
          uploaded_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          document_id?: string | null
          expiry_date?: string | null
          id?: string
          item_key: string
          owner_user_id?: string | null
          remarks?: string | null
          reviewer_user_id?: string | null
          status?: string
          updated_at?: string
          uploaded_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          document_id?: string | null
          expiry_date?: string | null
          id?: string
          item_key?: string
          owner_user_id?: string | null
          remarks?: string | null
          reviewer_user_id?: string | null
          status?: string
          updated_at?: string
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dd_checklist_status_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dd_checklist_status_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      decision_log: {
        Row: {
          category: string
          company_id: string
          created_at: string
          created_by: string
          decision_date: string
          decision_text: string
          document_id: string | null
          id: string
          involved_people: string[] | null
          project_id: string | null
          updated_at: string
        }
        Insert: {
          category?: string
          company_id: string
          created_at?: string
          created_by: string
          decision_date?: string
          decision_text: string
          document_id?: string | null
          id?: string
          involved_people?: string[] | null
          project_id?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          company_id?: string
          created_at?: string
          created_by?: string
          decision_date?: string
          decision_text?: string
          document_id?: string | null
          id?: string
          involved_people?: string[] | null
          project_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "decision_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "decision_log_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "decision_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      decision_notes: {
        Row: {
          company_id: string
          content: string
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          id: string
          note_type: string
        }
        Insert: {
          company_id: string
          content: string
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          id?: string
          note_type?: string
        }
        Update: {
          company_id?: string
          content?: string
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          note_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "decision_notes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      document_access_log: {
        Row: {
          action: string
          audit_reason: string | null
          company_id: string
          created_at: string
          document_id: string
          id: string
          ip_address: string | null
          user_id: string
        }
        Insert: {
          action: string
          audit_reason?: string | null
          company_id: string
          created_at?: string
          document_id: string
          id?: string
          ip_address?: string | null
          user_id: string
        }
        Update: {
          action?: string
          audit_reason?: string | null
          company_id?: string
          created_at?: string
          document_id?: string
          id?: string
          ip_address?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_access_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_access_log_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_links: {
        Row: {
          company_id: string
          created_at: string
          document_id: string
          id: string
          required_document_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          document_id: string
          id?: string
          required_document_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          document_id?: string
          id?: string
          required_document_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_links_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_links_required_document_id_fkey"
            columns: ["required_document_id"]
            isOneToOne: false
            referencedRelation: "required_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          category: string | null
          company_id: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          entity_id: string | null
          entity_type: Database["public"]["Enums"]["document_entity"]
          file_name: string | null
          file_path: string
          id: string
          is_confidential: boolean
          is_deleted: boolean
          mime_type: string | null
          notes: string | null
          parent_document_id: string | null
          permanent_delete_after: string | null
          uploaded_by: string | null
          version: number
          visibility: Database["public"]["Enums"]["doc_visibility"]
        }
        Insert: {
          category?: string | null
          company_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          entity_id?: string | null
          entity_type: Database["public"]["Enums"]["document_entity"]
          file_name?: string | null
          file_path: string
          id?: string
          is_confidential?: boolean
          is_deleted?: boolean
          mime_type?: string | null
          notes?: string | null
          parent_document_id?: string | null
          permanent_delete_after?: string | null
          uploaded_by?: string | null
          version?: number
          visibility?: Database["public"]["Enums"]["doc_visibility"]
        }
        Update: {
          category?: string | null
          company_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          entity_id?: string | null
          entity_type?: Database["public"]["Enums"]["document_entity"]
          file_name?: string | null
          file_path?: string
          id?: string
          is_confidential?: boolean
          is_deleted?: boolean
          mime_type?: string | null
          notes?: string | null
          parent_document_id?: string | null
          permanent_delete_after?: string | null
          uploaded_by?: string | null
          version?: number
          visibility?: Database["public"]["Enums"]["doc_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_parent_document_id_fkey"
            columns: ["parent_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      download_log: {
        Row: {
          action: string
          company_id: string
          created_at: string
          entity_id: string | null
          entity_type: string
          file_name: string | null
          id: string
          ip_address: string | null
          user_id: string
        }
        Insert: {
          action?: string
          company_id: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          file_name?: string | null
          id?: string
          ip_address?: string | null
          user_id: string
        }
        Update: {
          action?: string
          company_id?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          file_name?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          account_holder_name: string | null
          address: string | null
          bank_account: string | null
          bank_branch: string | null
          bank_name: string | null
          basic_salary: number | null
          company_id: string
          created_at: string
          department: string | null
          designation: string | null
          email: string | null
          employee_code: string | null
          employment_category: string | null
          employment_type: string | null
          esi_enabled: boolean | null
          esop_eligible: boolean | null
          exit_date: string | null
          hra: number | null
          id: string
          ifsc: string | null
          join_date: string | null
          monthly_salary: number
          name: string
          offer_letter_path: string | null
          pan: string | null
          pf_enabled: boolean | null
          phone: string | null
          primary_project_id: string | null
          probation_end_date: string | null
          professional_tax: number | null
          reporting_manager: string | null
          special_allowance: number | null
          status: string
          tds_rate: number | null
          uan: string | null
          updated_at: string
          upi_id: string | null
        }
        Insert: {
          account_holder_name?: string | null
          address?: string | null
          bank_account?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          basic_salary?: number | null
          company_id: string
          created_at?: string
          department?: string | null
          designation?: string | null
          email?: string | null
          employee_code?: string | null
          employment_category?: string | null
          employment_type?: string | null
          esi_enabled?: boolean | null
          esop_eligible?: boolean | null
          exit_date?: string | null
          hra?: number | null
          id?: string
          ifsc?: string | null
          join_date?: string | null
          monthly_salary?: number
          name: string
          offer_letter_path?: string | null
          pan?: string | null
          pf_enabled?: boolean | null
          phone?: string | null
          primary_project_id?: string | null
          probation_end_date?: string | null
          professional_tax?: number | null
          reporting_manager?: string | null
          special_allowance?: number | null
          status?: string
          tds_rate?: number | null
          uan?: string | null
          updated_at?: string
          upi_id?: string | null
        }
        Update: {
          account_holder_name?: string | null
          address?: string | null
          bank_account?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          basic_salary?: number | null
          company_id?: string
          created_at?: string
          department?: string | null
          designation?: string | null
          email?: string | null
          employee_code?: string | null
          employment_category?: string | null
          employment_type?: string | null
          esi_enabled?: boolean | null
          esop_eligible?: boolean | null
          exit_date?: string | null
          hra?: number | null
          id?: string
          ifsc?: string | null
          join_date?: string | null
          monthly_salary?: number
          name?: string
          offer_letter_path?: string | null
          pan?: string | null
          pf_enabled?: boolean | null
          phone?: string | null
          primary_project_id?: string | null
          probation_end_date?: string | null
          professional_tax?: number | null
          reporting_manager?: string | null
          special_allowance?: number | null
          status?: string
          tds_rate?: number | null
          uan?: string | null
          updated_at?: string
          upi_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_primary_project_id_fkey"
            columns: ["primary_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      equity_events: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          event_date: string
          event_type: string
          id: string
          linked_document_id: string | null
          linked_esop_grant_id: string | null
          linked_funding_round_id: string | null
          notes: string | null
          percentage_change: number | null
          share_price: number | null
          shares_cancelled: number
          shares_issued: number
          stakeholder_name: string
          stakeholder_type: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          event_date: string
          event_type: string
          id?: string
          linked_document_id?: string | null
          linked_esop_grant_id?: string | null
          linked_funding_round_id?: string | null
          notes?: string | null
          percentage_change?: number | null
          share_price?: number | null
          shares_cancelled?: number
          shares_issued?: number
          stakeholder_name: string
          stakeholder_type?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          event_date?: string
          event_type?: string
          id?: string
          linked_document_id?: string | null
          linked_esop_grant_id?: string | null
          linked_funding_round_id?: string | null
          notes?: string | null
          percentage_change?: number | null
          share_price?: number | null
          shares_cancelled?: number
          shares_issued?: number
          stakeholder_name?: string
          stakeholder_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equity_events_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equity_events_linked_document_id_fkey"
            columns: ["linked_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equity_events_linked_esop_grant_id_fkey"
            columns: ["linked_esop_grant_id"]
            isOneToOne: false
            referencedRelation: "esop_grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equity_events_linked_funding_round_id_fkey"
            columns: ["linked_funding_round_id"]
            isOneToOne: false
            referencedRelation: "funding_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      esop_grants: {
        Row: {
          cliff_months: number | null
          company_id: string
          created_at: string
          employee_id: string | null
          employee_name: string
          exercised: number | null
          grant_date: string
          id: string
          options_granted: number
          status: string | null
          strike_price: number | null
          vesting_months: number | null
          vesting_schedule: string | null
          vesting_start: string | null
        }
        Insert: {
          cliff_months?: number | null
          company_id: string
          created_at?: string
          employee_id?: string | null
          employee_name: string
          exercised?: number | null
          grant_date: string
          id?: string
          options_granted?: number
          status?: string | null
          strike_price?: number | null
          vesting_months?: number | null
          vesting_schedule?: string | null
          vesting_start?: string | null
        }
        Update: {
          cliff_months?: number | null
          company_id?: string
          created_at?: string
          employee_id?: string | null
          employee_name?: string
          exercised?: number | null
          grant_date?: string
          id?: string
          options_granted?: number
          status?: string | null
          strike_price?: number | null
          vesting_months?: number | null
          vesting_schedule?: string | null
          vesting_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "esop_grants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "esop_grants_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      ewaybills: {
        Row: {
          company_id: string
          created_at: string
          distance_km: number | null
          eway_bill_number: string | null
          from_place: string | null
          generated_date: string | null
          id: string
          invoice_id: string | null
          notes: string | null
          project_id: string | null
          supply_type: string | null
          to_place: string | null
          transporter_id: string | null
          transporter_name: string | null
          valid_upto: string | null
          vehicle_number: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          distance_km?: number | null
          eway_bill_number?: string | null
          from_place?: string | null
          generated_date?: string | null
          id?: string
          invoice_id?: string | null
          notes?: string | null
          project_id?: string | null
          supply_type?: string | null
          to_place?: string | null
          transporter_id?: string | null
          transporter_name?: string | null
          valid_upto?: string | null
          vehicle_number?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          distance_km?: number | null
          eway_bill_number?: string | null
          from_place?: string | null
          generated_date?: string | null
          id?: string
          invoice_id?: string | null
          notes?: string | null
          project_id?: string | null
          supply_type?: string | null
          to_place?: string | null
          transporter_id?: string | null
          transporter_name?: string | null
          valid_upto?: string | null
          vehicle_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ewaybills_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ewaybills_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ewaybills_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_categories_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_payments: {
        Row: {
          amount: number
          bank_account_id: string | null
          budget_head_id: string | null
          company_id: string
          created_at: string
          expense_id: string | null
          id: string
          is_voided: boolean
          method: string | null
          notes: string | null
          payment_date: string
          payment_type: string
          project_id: string | null
          proof_document_id: string | null
          reference: string | null
          vendor_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          amount: number
          bank_account_id?: string | null
          budget_head_id?: string | null
          company_id: string
          created_at?: string
          expense_id?: string | null
          id?: string
          is_voided?: boolean
          method?: string | null
          notes?: string | null
          payment_date?: string
          payment_type?: string
          project_id?: string | null
          proof_document_id?: string | null
          reference?: string | null
          vendor_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          bank_account_id?: string | null
          budget_head_id?: string | null
          company_id?: string
          created_at?: string
          expense_id?: string | null
          id?: string
          is_voided?: boolean
          method?: string | null
          notes?: string | null
          payment_date?: string
          payment_type?: string
          project_id?: string | null
          proof_document_id?: string | null
          reference?: string | null
          vendor_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expense_payments_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_budget_head_id_fkey"
            columns: ["budget_head_id"]
            isOneToOne: false
            referencedRelation: "project_budget_heads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_proof_document_id_fkey"
            columns: ["proof_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_payments_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          account_id: string | null
          amount: number
          approved_at: string | null
          approved_by: string | null
          budget_head_id: string | null
          category_id: string | null
          cgst_amount: number | null
          company_id: string
          created_at: string
          created_by: string | null
          csr_budget_head_id: string | null
          csr_grant_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          due_date: string | null
          eway_bill_date: string | null
          eway_bill_number: string | null
          eway_bill_valid_until: string | null
          expense_date: string
          gst_amount: number | null
          gst_rate: number | null
          gst_type: string | null
          hsn_sac: string | null
          id: string
          igst_amount: number | null
          invoice_number: string | null
          is_capital: boolean | null
          is_deleted: boolean
          is_voided: boolean
          milestone_id: string | null
          paid_amount: number
          payment_bank_account_id: string | null
          payment_date: string | null
          payment_method: string | null
          payment_mode: string | null
          payment_proof_document_id: string | null
          payment_ref: string | null
          place_of_supply: string | null
          project_id: string
          proof_document_id: string | null
          purpose_note: string | null
          retention_amount: number | null
          retention_due_date: string | null
          retention_percentage: number | null
          retention_status: string | null
          reversal_of_id: string | null
          sgst_amount: number | null
          status: Database["public"]["Enums"]["expense_status"]
          transaction_ref: string | null
          updated_at: string
          vendor_gstin: string | null
          vendor_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          account_id?: string | null
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          budget_head_id?: string | null
          category_id?: string | null
          cgst_amount?: number | null
          company_id: string
          created_at?: string
          created_by?: string | null
          csr_budget_head_id?: string | null
          csr_grant_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          due_date?: string | null
          eway_bill_date?: string | null
          eway_bill_number?: string | null
          eway_bill_valid_until?: string | null
          expense_date?: string
          gst_amount?: number | null
          gst_rate?: number | null
          gst_type?: string | null
          hsn_sac?: string | null
          id?: string
          igst_amount?: number | null
          invoice_number?: string | null
          is_capital?: boolean | null
          is_deleted?: boolean
          is_voided?: boolean
          milestone_id?: string | null
          paid_amount?: number
          payment_bank_account_id?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_mode?: string | null
          payment_proof_document_id?: string | null
          payment_ref?: string | null
          place_of_supply?: string | null
          project_id: string
          proof_document_id?: string | null
          purpose_note?: string | null
          retention_amount?: number | null
          retention_due_date?: string | null
          retention_percentage?: number | null
          retention_status?: string | null
          reversal_of_id?: string | null
          sgst_amount?: number | null
          status?: Database["public"]["Enums"]["expense_status"]
          transaction_ref?: string | null
          updated_at?: string
          vendor_gstin?: string | null
          vendor_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          budget_head_id?: string | null
          category_id?: string | null
          cgst_amount?: number | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          csr_budget_head_id?: string | null
          csr_grant_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          due_date?: string | null
          eway_bill_date?: string | null
          eway_bill_number?: string | null
          eway_bill_valid_until?: string | null
          expense_date?: string
          gst_amount?: number | null
          gst_rate?: number | null
          gst_type?: string | null
          hsn_sac?: string | null
          id?: string
          igst_amount?: number | null
          invoice_number?: string | null
          is_capital?: boolean | null
          is_deleted?: boolean
          is_voided?: boolean
          milestone_id?: string | null
          paid_amount?: number
          payment_bank_account_id?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_mode?: string | null
          payment_proof_document_id?: string | null
          payment_ref?: string | null
          place_of_supply?: string | null
          project_id?: string
          proof_document_id?: string | null
          purpose_note?: string | null
          retention_amount?: number | null
          retention_due_date?: string | null
          retention_percentage?: number | null
          retention_status?: string | null
          reversal_of_id?: string | null
          sgst_amount?: number | null
          status?: Database["public"]["Enums"]["expense_status"]
          transaction_ref?: string | null
          updated_at?: string
          vendor_gstin?: string | null
          vendor_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_budget_head_id_fkey"
            columns: ["budget_head_id"]
            isOneToOne: false
            referencedRelation: "project_budget_heads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "expense_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_csr_budget_head_id_fkey"
            columns: ["csr_budget_head_id"]
            isOneToOne: false
            referencedRelation: "csr_budget_heads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_csr_grant_id_fkey"
            columns: ["csr_grant_id"]
            isOneToOne: false
            referencedRelation: "csr_grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_payment_bank_account_id_fkey"
            columns: ["payment_bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_payment_proof_document_id_fkey"
            columns: ["payment_proof_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_proof_document_id_fkey"
            columns: ["proof_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_reversal_of_id_fkey"
            columns: ["reversal_of_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      external_contributors: {
        Row: {
          agreement_document_id: string | null
          cliff_months: number | null
          company_id: string
          contributor_type: string
          created_at: string
          email: string | null
          end_date: string | null
          equity_percentage_promised: number | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          role_description: string | null
          start_date: string | null
          updated_at: string
          vesting_duration_months: number | null
          vesting_frequency: string | null
          vesting_start_date: string | null
        }
        Insert: {
          agreement_document_id?: string | null
          cliff_months?: number | null
          company_id: string
          contributor_type: string
          created_at?: string
          email?: string | null
          end_date?: string | null
          equity_percentage_promised?: number | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          role_description?: string | null
          start_date?: string | null
          updated_at?: string
          vesting_duration_months?: number | null
          vesting_frequency?: string | null
          vesting_start_date?: string | null
        }
        Update: {
          agreement_document_id?: string | null
          cliff_months?: number | null
          company_id?: string
          contributor_type?: string
          created_at?: string
          email?: string | null
          end_date?: string | null
          equity_percentage_promised?: number | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          role_description?: string | null
          start_date?: string | null
          updated_at?: string
          vesting_duration_months?: number | null
          vesting_frequency?: string | null
          vesting_start_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "external_contributors_agreement_document_id_fkey"
            columns: ["agreement_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_contributors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      founder_agreements: {
        Row: {
          cliff_months: number | null
          company_id: string
          created_at: string
          document_path: string | null
          equity_percent: number | null
          founder_name: string
          id: string
          role: string | null
          total_shares: number | null
          vesting_months: number | null
          vesting_schedule: string | null
          vesting_start: string | null
        }
        Insert: {
          cliff_months?: number | null
          company_id: string
          created_at?: string
          document_path?: string | null
          equity_percent?: number | null
          founder_name: string
          id?: string
          role?: string | null
          total_shares?: number | null
          vesting_months?: number | null
          vesting_schedule?: string | null
          vesting_start?: string | null
        }
        Update: {
          cliff_months?: number | null
          company_id?: string
          created_at?: string
          document_path?: string | null
          equity_percent?: number | null
          founder_name?: string
          id?: string
          role?: string | null
          total_shares?: number | null
          vesting_months?: number | null
          vesting_schedule?: string | null
          vesting_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "founder_agreements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      founder_profiles: {
        Row: {
          bio: string | null
          company_id: string
          created_at: string | null
          display_order: number | null
          domain_expertise: string[] | null
          education: string | null
          email: string | null
          employee_id: string | null
          equity_percentage: number | null
          full_name: string
          id: string
          is_active: boolean | null
          joined_date: string | null
          linkedin_url: string | null
          phone: string | null
          photo_url: string | null
          prior_exits: string | null
          prior_experience: string | null
          responsibilities: string | null
          role_category: string | null
          skill_tags: string[] | null
          title: string | null
          updated_at: string | null
          vesting_status: string | null
        }
        Insert: {
          bio?: string | null
          company_id: string
          created_at?: string | null
          display_order?: number | null
          domain_expertise?: string[] | null
          education?: string | null
          email?: string | null
          employee_id?: string | null
          equity_percentage?: number | null
          full_name: string
          id?: string
          is_active?: boolean | null
          joined_date?: string | null
          linkedin_url?: string | null
          phone?: string | null
          photo_url?: string | null
          prior_exits?: string | null
          prior_experience?: string | null
          responsibilities?: string | null
          role_category?: string | null
          skill_tags?: string[] | null
          title?: string | null
          updated_at?: string | null
          vesting_status?: string | null
        }
        Update: {
          bio?: string | null
          company_id?: string
          created_at?: string | null
          display_order?: number | null
          domain_expertise?: string[] | null
          education?: string | null
          email?: string | null
          employee_id?: string | null
          equity_percentage?: number | null
          full_name?: string
          id?: string
          is_active?: boolean | null
          joined_date?: string | null
          linkedin_url?: string | null
          phone?: string | null
          photo_url?: string | null
          prior_exits?: string | null
          prior_experience?: string | null
          responsibilities?: string | null
          role_category?: string | null
          skill_tags?: string[] | null
          title?: string | null
          updated_at?: string | null
          vesting_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "founder_profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "founder_profiles_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      funding_rounds: {
        Row: {
          amount_raised: number | null
          company_id: string
          created_at: string
          date: string | null
          id: string
          is_non_dilutive: boolean | null
          notes: string | null
          post_money_valuation: number | null
          pre_money_valuation: number | null
          round_name: string
          round_type: string | null
        }
        Insert: {
          amount_raised?: number | null
          company_id: string
          created_at?: string
          date?: string | null
          id?: string
          is_non_dilutive?: boolean | null
          notes?: string | null
          post_money_valuation?: number | null
          pre_money_valuation?: number | null
          round_name: string
          round_type?: string | null
        }
        Update: {
          amount_raised?: number | null
          company_id?: string
          created_at?: string
          date?: string | null
          id?: string
          is_non_dilutive?: boolean | null
          notes?: string | null
          post_money_valuation?: number | null
          pre_money_valuation?: number | null
          round_name?: string
          round_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funding_rounds_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      grant_gap_tasks: {
        Row: {
          action_label: string | null
          company_id: string
          completed_at: string | null
          created_at: string
          description: string | null
          difficulty: string | null
          gap_type: string
          id: string
          is_completed: boolean | null
          match_id: string
          priority: string | null
          score_lift: number | null
          time_estimate: string | null
          title: string
        }
        Insert: {
          action_label?: string | null
          company_id: string
          completed_at?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          gap_type: string
          id?: string
          is_completed?: boolean | null
          match_id: string
          priority?: string | null
          score_lift?: number | null
          time_estimate?: string | null
          title: string
        }
        Update: {
          action_label?: string | null
          company_id?: string
          completed_at?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          gap_type?: string
          id?: string
          is_completed?: boolean | null
          match_id?: string
          priority?: string | null
          score_lift?: number | null
          time_estimate?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "grant_gap_tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grant_gap_tasks_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "company_grant_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      grant_schemes: {
        Row: {
          application_frequency: string | null
          central_or_state: string
          cofunding_required: boolean | null
          created_at: string | null
          deadline_date: string | null
          deadline_type: string | null
          description: string | null
          eligibility_summary: string | null
          funding_type: string | null
          id: string
          is_active: boolean | null
          issuer: string
          last_verified_at: string | null
          legal_types: string[] | null
          matching_ratio: string | null
          max_company_age_months: number | null
          max_ticket_size: number | null
          max_turnover: number | null
          min_company_age_months: number | null
          min_turnover: number | null
          name: string
          reporting_intensity_score: number | null
          required_documents: string[] | null
          required_registrations: string[] | null
          sector_tags: string[] | null
          source_pdf_path: string | null
          source_url: string | null
          states: string[] | null
          updated_at: string | null
        }
        Insert: {
          application_frequency?: string | null
          central_or_state?: string
          cofunding_required?: boolean | null
          created_at?: string | null
          deadline_date?: string | null
          deadline_type?: string | null
          description?: string | null
          eligibility_summary?: string | null
          funding_type?: string | null
          id?: string
          is_active?: boolean | null
          issuer: string
          last_verified_at?: string | null
          legal_types?: string[] | null
          matching_ratio?: string | null
          max_company_age_months?: number | null
          max_ticket_size?: number | null
          max_turnover?: number | null
          min_company_age_months?: number | null
          min_turnover?: number | null
          name: string
          reporting_intensity_score?: number | null
          required_documents?: string[] | null
          required_registrations?: string[] | null
          sector_tags?: string[] | null
          source_pdf_path?: string | null
          source_url?: string | null
          states?: string[] | null
          updated_at?: string | null
        }
        Update: {
          application_frequency?: string | null
          central_or_state?: string
          cofunding_required?: boolean | null
          created_at?: string | null
          deadline_date?: string | null
          deadline_type?: string | null
          description?: string | null
          eligibility_summary?: string | null
          funding_type?: string | null
          id?: string
          is_active?: boolean | null
          issuer?: string
          last_verified_at?: string | null
          legal_types?: string[] | null
          matching_ratio?: string | null
          max_company_age_months?: number | null
          max_ticket_size?: number | null
          max_turnover?: number | null
          min_company_age_months?: number | null
          min_turnover?: number | null
          name?: string
          reporting_intensity_score?: number | null
          required_documents?: string[] | null
          required_registrations?: string[] | null
          sector_tags?: string[] | null
          source_pdf_path?: string | null
          source_url?: string | null
          states?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      grant_tranches: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          grant_id: string
          id: string
          program_id: string | null
          received_amount: number
          received_date: string | null
          status: string
          title: string
          tranche_name: string | null
          tranche_number: number
          updated_at: string
          utilization_deadline: string | null
        }
        Insert: {
          amount?: number
          company_id: string
          created_at?: string
          grant_id: string
          id?: string
          program_id?: string | null
          received_amount?: number
          received_date?: string | null
          status?: string
          title?: string
          tranche_name?: string | null
          tranche_number?: number
          updated_at?: string
          utilization_deadline?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          grant_id?: string
          id?: string
          program_id?: string | null
          received_amount?: number
          received_date?: string | null
          status?: string
          title?: string
          tranche_name?: string | null
          tranche_number?: number
          updated_at?: string
          utilization_deadline?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grant_tranches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grant_tranches_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grant_tranches_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "incubation_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      grants: {
        Row: {
          company_id: string
          created_at: string
          donor_name: string | null
          end_date: string | null
          grant_name: string
          id: string
          notes: string | null
          project_id: string
          sanctioned_amount: number
          start_date: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          donor_name?: string | null
          end_date?: string | null
          grant_name: string
          id?: string
          notes?: string | null
          project_id: string
          sanctioned_amount?: number
          start_date?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          donor_name?: string | null
          end_date?: string | null
          grant_name?: string
          id?: string
          notes?: string | null
          project_id?: string
          sanctioned_amount?: number
          start_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grants_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      incubation_programs: {
        Row: {
          application_deadline: string | null
          created_at: string
          description: string | null
          id: string
          managed_by_company_id: string | null
          managed_by_user_id: string | null
          name: string
          organization_name: string
          program_type: string
          status: string
          updated_at: string
        }
        Insert: {
          application_deadline?: string | null
          created_at?: string
          description?: string | null
          id?: string
          managed_by_company_id?: string | null
          managed_by_user_id?: string | null
          name: string
          organization_name: string
          program_type?: string
          status?: string
          updated_at?: string
        }
        Update: {
          application_deadline?: string | null
          created_at?: string
          description?: string | null
          id?: string
          managed_by_company_id?: string | null
          managed_by_user_id?: string | null
          name?: string
          organization_name?: string
          program_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incubation_programs_managed_by_company_id_fkey"
            columns: ["managed_by_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      incubator_feedback: {
        Row: {
          company_id: string
          content: string
          created_at: string
          feedback_type: string
          id: string
          is_visible_to_startup: boolean
          program_application_id: string
          reviewer_user_id: string
        }
        Insert: {
          company_id: string
          content: string
          created_at?: string
          feedback_type?: string
          id?: string
          is_visible_to_startup?: boolean
          program_application_id: string
          reviewer_user_id: string
        }
        Update: {
          company_id?: string
          content?: string
          created_at?: string
          feedback_type?: string
          id?: string
          is_visible_to_startup?: boolean
          program_application_id?: string
          reviewer_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incubator_feedback_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incubator_feedback_program_application_id_fkey"
            columns: ["program_application_id"]
            isOneToOne: false
            referencedRelation: "program_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      innovation_register: {
        Row: {
          company_id: string
          contributors: string[] | null
          created_at: string
          date_created: string
          description: string | null
          drawings_path: string | null
          id: string
          innovation_title: string
          lab_notes_path: string | null
          project_id: string | null
          prototype_status: string | null
          repository_link: string | null
        }
        Insert: {
          company_id: string
          contributors?: string[] | null
          created_at?: string
          date_created?: string
          description?: string | null
          drawings_path?: string | null
          id?: string
          innovation_title: string
          lab_notes_path?: string | null
          project_id?: string | null
          prototype_status?: string | null
          repository_link?: string | null
        }
        Update: {
          company_id?: string
          contributors?: string[] | null
          created_at?: string
          date_created?: string
          description?: string | null
          drawings_path?: string | null
          id?: string
          innovation_title?: string
          lab_notes_path?: string | null
          project_id?: string | null
          prototype_status?: string | null
          repository_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "innovation_register_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "innovation_register_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_readiness_reports: {
        Row: {
          company_id: string
          content: Json
          expires_at: string | null
          generated_at: string
          generated_by: string | null
          id: string
          pdf_path: string | null
          period_end: string | null
          period_start: string | null
          readiness_tech_id: string | null
          report_title: string
          share_scope: Database["public"]["Enums"]["share_scope"]
          share_token: string | null
          snapshot_id: string | null
          status: Database["public"]["Enums"]["report_status"]
        }
        Insert: {
          company_id: string
          content?: Json
          expires_at?: string | null
          generated_at?: string
          generated_by?: string | null
          id?: string
          pdf_path?: string | null
          period_end?: string | null
          period_start?: string | null
          readiness_tech_id?: string | null
          report_title?: string
          share_scope?: Database["public"]["Enums"]["share_scope"]
          share_token?: string | null
          snapshot_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Update: {
          company_id?: string
          content?: Json
          expires_at?: string | null
          generated_at?: string
          generated_by?: string | null
          id?: string
          pdf_path?: string | null
          period_end?: string | null
          period_start?: string | null
          readiness_tech_id?: string | null
          report_title?: string
          share_scope?: Database["public"]["Enums"]["share_scope"]
          share_token?: string | null
          snapshot_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Relationships: [
          {
            foreignKeyName: "investment_readiness_reports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "investment_readiness_reports_readiness_tech_id_fkey"
            columns: ["readiness_tech_id"]
            isOneToOne: false
            referencedRelation: "readiness_tech"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "investment_readiness_reports_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "readiness_brl_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      investor_interests: {
        Row: {
          access_approved: boolean
          company_id: string
          created_at: string
          document_access_requested: boolean
          id: string
          interest_level: string
          investor_user_id: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          access_approved?: boolean
          company_id: string
          created_at?: string
          document_access_requested?: boolean
          id?: string
          interest_level?: string
          investor_user_id: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          access_approved?: boolean
          company_id?: string
          created_at?: string
          document_access_requested?: boolean
          id?: string
          interest_level?: string
          investor_user_id?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "investor_interests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          company_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          status: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          company_id: string
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          company_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          company_id: string
          created_at: string
          description: string
          gst_amount: number
          gst_rate: number
          hsn_sac: string | null
          id: string
          invoice_id: string
          line_total: number
          quantity: number
          rate: number
          taxable_value: number
        }
        Insert: {
          company_id: string
          created_at?: string
          description: string
          gst_amount?: number
          gst_rate?: number
          hsn_sac?: string | null
          id?: string
          invoice_id: string
          line_total?: number
          quantity?: number
          rate?: number
          taxable_value?: number
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string
          gst_amount?: number
          gst_rate?: number
          hsn_sac?: string | null
          id?: string
          invoice_id?: string
          line_total?: number
          quantity?: number
          rate?: number
          taxable_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_payments: {
        Row: {
          amount: number
          bank_account_id: string | null
          company_id: string
          created_at: string
          id: string
          invoice_id: string
          is_voided: boolean
          notes: string | null
          payment_date: string
          payment_mode: string | null
          reference: string | null
        }
        Insert: {
          amount?: number
          bank_account_id?: string | null
          company_id: string
          created_at?: string
          id?: string
          invoice_id: string
          is_voided?: boolean
          notes?: string | null
          payment_date?: string
          payment_mode?: string | null
          reference?: string | null
        }
        Update: {
          amount?: number
          bank_account_id?: string | null
          company_id?: string
          created_at?: string
          id?: string
          invoice_id?: string
          is_voided?: boolean
          notes?: string | null
          payment_date?: string
          payment_mode?: string | null
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_payments_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_payments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          buyer_gstin: string | null
          cgst_amount: number | null
          company_id: string
          created_at: string
          customer_id: string
          deleted_at: string | null
          deleted_by: string | null
          distance_km: number | null
          due_date: string | null
          eway_bill_date: string | null
          eway_bill_number: string | null
          eway_bill_status: string | null
          eway_bill_validity: string | null
          gst_amount: number
          gst_type: string | null
          id: string
          igst_amount: number | null
          invoice_date: string
          invoice_number: string
          is_deleted: boolean
          is_voided: boolean
          location_id: string | null
          paid_amount: number
          place_of_supply: string | null
          project_id: string
          seller_gstin: string | null
          sgst_amount: number | null
          status: string
          taxable_value: number
          total_amount: number
          transporter_id: string | null
          updated_at: string
          vehicle_number: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          buyer_gstin?: string | null
          cgst_amount?: number | null
          company_id: string
          created_at?: string
          customer_id: string
          deleted_at?: string | null
          deleted_by?: string | null
          distance_km?: number | null
          due_date?: string | null
          eway_bill_date?: string | null
          eway_bill_number?: string | null
          eway_bill_status?: string | null
          eway_bill_validity?: string | null
          gst_amount?: number
          gst_type?: string | null
          id?: string
          igst_amount?: number | null
          invoice_date?: string
          invoice_number: string
          is_deleted?: boolean
          is_voided?: boolean
          location_id?: string | null
          paid_amount?: number
          place_of_supply?: string | null
          project_id: string
          seller_gstin?: string | null
          sgst_amount?: number | null
          status?: string
          taxable_value?: number
          total_amount?: number
          transporter_id?: string | null
          updated_at?: string
          vehicle_number?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          buyer_gstin?: string | null
          cgst_amount?: number | null
          company_id?: string
          created_at?: string
          customer_id?: string
          deleted_at?: string | null
          deleted_by?: string | null
          distance_km?: number | null
          due_date?: string | null
          eway_bill_date?: string | null
          eway_bill_number?: string | null
          eway_bill_status?: string | null
          eway_bill_validity?: string | null
          gst_amount?: number
          gst_type?: string | null
          id?: string
          igst_amount?: number | null
          invoice_date?: string
          invoice_number?: string
          is_deleted?: boolean
          is_voided?: boolean
          location_id?: string | null
          paid_amount?: number
          place_of_supply?: string | null
          project_id?: string
          seller_gstin?: string | null
          sgst_amount?: number | null
          status?: string
          taxable_value?: number
          total_amount?: number
          transporter_id?: string | null
          updated_at?: string
          vehicle_number?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_assets: {
        Row: {
          application_number: string | null
          company_id: string
          created_at: string
          filing_date: string | null
          id: string
          ip_type: Database["public"]["Enums"]["ip_type"]
          jurisdiction: string | null
          notes: string | null
          owner: string | null
          project_id: string | null
          status: string | null
          title: string
          updated_at: string
        }
        Insert: {
          application_number?: string | null
          company_id: string
          created_at?: string
          filing_date?: string | null
          id?: string
          ip_type: Database["public"]["Enums"]["ip_type"]
          jurisdiction?: string | null
          notes?: string | null
          owner?: string | null
          project_id?: string | null
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          application_number?: string | null
          company_id?: string
          created_at?: string
          filing_date?: string | null
          id?: string
          ip_type?: Database["public"]["Enums"]["ip_type"]
          jurisdiction?: string | null
          notes?: string | null
          owner?: string | null
          project_id?: string | null
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ip_assets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ip_assets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_evidence: {
        Row: {
          company_id: string
          created_at: string
          document_id: string
          id: string
          ip_asset_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          document_id: string
          id?: string
          ip_asset_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          document_id?: string
          id?: string
          ip_asset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ip_evidence_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ip_evidence_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ip_evidence_ip_asset_id_fkey"
            columns: ["ip_asset_id"]
            isOneToOne: false
            referencedRelation: "ip_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          company_id: string
          created_at: string
          hsn_sac: string | null
          id: string
          name: string
          sku: string | null
          uom: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          hsn_sac?: string | null
          id?: string
          name: string
          sku?: string | null
          uom?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          hsn_sac?: string | null
          id?: string
          name?: string
          sku?: string | null
          uom?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      key_agreements: {
        Row: {
          agreement_type: string
          company_id: string
          created_at: string | null
          document_id: string | null
          document_path: string | null
          execution_date: string | null
          expiry_date: string | null
          id: string
          is_critical: boolean | null
          key_terms: string | null
          notes: string | null
          parties: string[] | null
          signed_by: string[] | null
          status: string | null
          title: string
          updated_at: string | null
          uploaded_by: string | null
        }
        Insert: {
          agreement_type: string
          company_id: string
          created_at?: string | null
          document_id?: string | null
          document_path?: string | null
          execution_date?: string | null
          expiry_date?: string | null
          id?: string
          is_critical?: boolean | null
          key_terms?: string | null
          notes?: string | null
          parties?: string[] | null
          signed_by?: string[] | null
          status?: string | null
          title: string
          updated_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          agreement_type?: string
          company_id?: string
          created_at?: string | null
          document_id?: string | null
          document_path?: string | null
          execution_date?: string | null
          expiry_date?: string | null
          id?: string
          is_critical?: boolean | null
          key_terms?: string | null
          notes?: string | null
          parties?: string[] | null
          signed_by?: string[] | null
          status?: string | null
          title?: string
          updated_at?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "key_agreements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "key_agreements_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      leases: {
        Row: {
          billing_cycle: string | null
          company_id: string
          contract_value: number | null
          created_at: string
          end_date: string | null
          escalation_percentage: number | null
          id: string
          lease_type: string
          lessor_name: string
          location_id: string | null
          next_due_date: string | null
          notes: string | null
          payment_mode: string | null
          project_id: string | null
          rent_amount: number | null
          security_deposit: number | null
          start_date: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          billing_cycle?: string | null
          company_id: string
          contract_value?: number | null
          created_at?: string
          end_date?: string | null
          escalation_percentage?: number | null
          id?: string
          lease_type?: string
          lessor_name: string
          location_id?: string | null
          next_due_date?: string | null
          notes?: string | null
          payment_mode?: string | null
          project_id?: string | null
          rent_amount?: number | null
          security_deposit?: number | null
          start_date?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          billing_cycle?: string | null
          company_id?: string
          contract_value?: number | null
          created_at?: string
          end_date?: string | null
          escalation_percentage?: number | null
          id?: string
          lease_type?: string
          lessor_name?: string
          location_id?: string | null
          next_due_date?: string | null
          notes?: string | null
          payment_mode?: string | null
          project_id?: string | null
          rent_amount?: number | null
          security_deposit?: number | null
          start_date?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leases_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leases_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      license_knowledge_base: {
        Row: {
          applicability_type: string
          applicable_entity_types: string[] | null
          applicable_industry_tags: string[] | null
          applicable_states: string[] | null
          application_steps: string[] | null
          authority_url: string | null
          ca_cs_recommended: boolean | null
          category: string
          conditions: Json | null
          created_at: string
          employee_threshold_max: number | null
          employee_threshold_min: number | null
          fee_range_max: number | null
          fee_range_min: number | null
          id: string
          is_active: boolean | null
          issuing_authority: string | null
          legal_basis: string | null
          license_name: string
          processing_time_days: number | null
          renewal_rules: string | null
          required_documents: string[] | null
          short_name: string | null
          updated_at: string
          validity_years: number | null
        }
        Insert: {
          applicability_type?: string
          applicable_entity_types?: string[] | null
          applicable_industry_tags?: string[] | null
          applicable_states?: string[] | null
          application_steps?: string[] | null
          authority_url?: string | null
          ca_cs_recommended?: boolean | null
          category?: string
          conditions?: Json | null
          created_at?: string
          employee_threshold_max?: number | null
          employee_threshold_min?: number | null
          fee_range_max?: number | null
          fee_range_min?: number | null
          id?: string
          is_active?: boolean | null
          issuing_authority?: string | null
          legal_basis?: string | null
          license_name: string
          processing_time_days?: number | null
          renewal_rules?: string | null
          required_documents?: string[] | null
          short_name?: string | null
          updated_at?: string
          validity_years?: number | null
        }
        Update: {
          applicability_type?: string
          applicable_entity_types?: string[] | null
          applicable_industry_tags?: string[] | null
          applicable_states?: string[] | null
          application_steps?: string[] | null
          authority_url?: string | null
          ca_cs_recommended?: boolean | null
          category?: string
          conditions?: Json | null
          created_at?: string
          employee_threshold_max?: number | null
          employee_threshold_min?: number | null
          fee_range_max?: number | null
          fee_range_min?: number | null
          id?: string
          is_active?: boolean | null
          issuing_authority?: string | null
          legal_basis?: string | null
          license_name?: string
          processing_time_days?: number | null
          renewal_rules?: string | null
          required_documents?: string[] | null
          short_name?: string | null
          updated_at?: string
          validity_years?: number | null
        }
        Relationships: []
      }
      licensing_agreements: {
        Row: {
          company_id: string
          created_at: string
          end_date: string | null
          id: string
          ip_asset_id: string | null
          is_exclusive: boolean | null
          licensed_from: string | null
          licensed_to: string | null
          notes: string | null
          payment_schedule: string | null
          royalty_percentage: number | null
          start_date: string | null
          value: number | null
        }
        Insert: {
          company_id: string
          created_at?: string
          end_date?: string | null
          id?: string
          ip_asset_id?: string | null
          is_exclusive?: boolean | null
          licensed_from?: string | null
          licensed_to?: string | null
          notes?: string | null
          payment_schedule?: string | null
          royalty_percentage?: number | null
          start_date?: string | null
          value?: number | null
        }
        Update: {
          company_id?: string
          created_at?: string
          end_date?: string | null
          id?: string
          ip_asset_id?: string | null
          is_exclusive?: boolean | null
          licensed_from?: string | null
          licensed_to?: string | null
          notes?: string | null
          payment_schedule?: string | null
          royalty_percentage?: number | null
          start_date?: string | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "licensing_agreements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licensing_agreements_ip_asset_id_fkey"
            columns: ["ip_asset_id"]
            isOneToOne: false
            referencedRelation: "ip_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      match_outcomes: {
        Row: {
          company_id: string
          event_at: string
          event_type: string
          id: string
          match_id: string
          metadata: Json | null
          scheme_id: string
        }
        Insert: {
          company_id: string
          event_at?: string
          event_type: string
          id?: string
          match_id: string
          metadata?: Json | null
          scheme_id: string
        }
        Update: {
          company_id?: string
          event_at?: string
          event_type?: string
          id?: string
          match_id?: string
          metadata?: Json | null
          scheme_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_outcomes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_outcomes_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "company_grant_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_outcomes_scheme_id_fkey"
            columns: ["scheme_id"]
            isOneToOne: false
            referencedRelation: "grant_schemes"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_followups: {
        Row: {
          assigned_to: string | null
          company_id: string
          completed_at: string | null
          created_at: string
          due_date: string | null
          id: string
          is_completed: boolean
          meeting_note_id: string
          title: string
        }
        Insert: {
          assigned_to?: string | null
          company_id: string
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean
          meeting_note_id: string
          title: string
        }
        Update: {
          assigned_to?: string | null
          company_id?: string
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean
          meeting_note_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_followups_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_followups_meeting_note_id_fkey"
            columns: ["meeting_note_id"]
            isOneToOne: false
            referencedRelation: "meeting_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_notes: {
        Row: {
          company_id: string
          created_at: string
          created_by: string
          id: string
          key_decisions: string | null
          meeting_date: string
          meeting_type: string
          meeting_with: string
          project_id: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by: string
          id?: string
          key_decisions?: string | null
          meeting_date?: string
          meeting_type?: string
          meeting_with: string
          project_id?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string
          id?: string
          key_decisions?: string | null
          meeting_date?: string
          meeting_type?: string
          meeting_with?: string
          project_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_notes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_notes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          company_id: string
          completion_date: string | null
          completion_percent: number
          created_at: string
          depends_on: string | null
          description: string | null
          due_date: string | null
          end_date: string | null
          end_quarter: string | null
          expected_deliverable: string | null
          grant_id: string | null
          id: string
          owner: string | null
          project_id: string
          remarks: string | null
          required_documents: string | null
          review_meeting_date: string | null
          start_date: string | null
          start_quarter: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          company_id: string
          completion_date?: string | null
          completion_percent?: number
          created_at?: string
          depends_on?: string | null
          description?: string | null
          due_date?: string | null
          end_date?: string | null
          end_quarter?: string | null
          expected_deliverable?: string | null
          grant_id?: string | null
          id?: string
          owner?: string | null
          project_id: string
          remarks?: string | null
          required_documents?: string | null
          review_meeting_date?: string | null
          start_date?: string | null
          start_quarter?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          completion_date?: string | null
          completion_percent?: number
          created_at?: string
          depends_on?: string | null
          description?: string | null
          due_date?: string | null
          end_date?: string | null
          end_quarter?: string | null
          expected_deliverable?: string | null
          grant_id?: string | null
          id?: string
          owner?: string | null
          project_id?: string
          remarks?: string | null
          required_documents?: string | null
          review_meeting_date?: string | null
          start_date?: string | null
          start_quarter?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_depends_on_fkey"
            columns: ["depends_on"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      module_permissions: {
        Row: {
          can_approve: boolean | null
          can_create: boolean | null
          can_export: boolean | null
          can_read: boolean | null
          id: string
          module: string
          role: string
        }
        Insert: {
          can_approve?: boolean | null
          can_create?: boolean | null
          can_export?: boolean | null
          can_read?: boolean | null
          id?: string
          module: string
          role: string
        }
        Update: {
          can_approve?: boolean | null
          can_create?: boolean | null
          can_export?: boolean | null
          can_read?: boolean | null
          id?: string
          module?: string
          role?: string
        }
        Relationships: []
      }
      notification_log: {
        Row: {
          category: string
          channel: string
          company_id: string
          id: string
          message: string
          sent_at: string
          status: string
          user_id: string
        }
        Insert: {
          category: string
          channel?: string
          company_id: string
          id?: string
          message: string
          sent_at?: string
          status?: string
          user_id: string
        }
        Update: {
          category?: string
          channel?: string
          company_id?: string
          id?: string
          message?: string
          sent_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          company_id: string
          created_at: string
          id: string
          muted_categories: string[] | null
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
          whatsapp_number: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          muted_categories?: string[] | null
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean
          whatsapp_number?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          muted_categories?: string[] | null
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_progress: {
        Row: {
          company_id: string
          completed_steps: Json | null
          created_at: string
          id: string
          is_completed: boolean | null
          is_dismissed: boolean | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          completed_steps?: Json | null
          created_at?: string
          id?: string
          is_completed?: boolean | null
          is_dismissed?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          completed_steps?: Json | null
          created_at?: string
          id?: string
          is_completed?: boolean | null
          is_dismissed?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_progress_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      oss_dependencies: {
        Row: {
          commercial_use_allowed: boolean | null
          company_id: string
          created_at: string
          id: string
          library_name: string
          license_type: string
          notes: string | null
          project_id: string | null
          risk_flag: string | null
          version: string | null
        }
        Insert: {
          commercial_use_allowed?: boolean | null
          company_id: string
          created_at?: string
          id?: string
          library_name: string
          license_type: string
          notes?: string | null
          project_id?: string | null
          risk_flag?: string | null
          version?: string | null
        }
        Update: {
          commercial_use_allowed?: boolean | null
          company_id?: string
          created_at?: string
          id?: string
          library_name?: string
          license_type?: string
          notes?: string | null
          project_id?: string | null
          risk_flag?: string | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "oss_dependencies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oss_dependencies_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_acknowledgements: {
        Row: {
          alert_days: number
          bank_reference: string | null
          company_id: string
          confirmation_deadline: string | null
          confirmation_token: string | null
          confirmed_at: string | null
          confirmed_by_name: string | null
          created_at: string
          expense_id: string | null
          expense_payment_id: string
          grant_id: string | null
          id: string
          invoice_date: string | null
          invoice_number: string | null
          payment_amount: number
          payment_date: string
          payment_mode: string | null
          po_reference: string | null
          project_id: string | null
          receipt_document_id: string | null
          status: string
          tranche_id: string | null
          updated_at: string
          vendor_id: string | null
        }
        Insert: {
          alert_days?: number
          bank_reference?: string | null
          company_id: string
          confirmation_deadline?: string | null
          confirmation_token?: string | null
          confirmed_at?: string | null
          confirmed_by_name?: string | null
          created_at?: string
          expense_id?: string | null
          expense_payment_id: string
          grant_id?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          payment_amount?: number
          payment_date: string
          payment_mode?: string | null
          po_reference?: string | null
          project_id?: string | null
          receipt_document_id?: string | null
          status?: string
          tranche_id?: string | null
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          alert_days?: number
          bank_reference?: string | null
          company_id?: string
          confirmation_deadline?: string | null
          confirmation_token?: string | null
          confirmed_at?: string | null
          confirmed_by_name?: string | null
          created_at?: string
          expense_id?: string | null
          expense_payment_id?: string
          grant_id?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          payment_amount?: number
          payment_date?: string
          payment_mode?: string | null
          po_reference?: string | null
          project_id?: string | null
          receipt_document_id?: string | null
          status?: string
          tranche_id?: string | null
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_acknowledgements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_acknowledgements_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_acknowledgements_expense_payment_id_fkey"
            columns: ["expense_payment_id"]
            isOneToOne: false
            referencedRelation: "expense_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_acknowledgements_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "csr_grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_acknowledgements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_acknowledgements_receipt_document_id_fkey"
            columns: ["receipt_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_acknowledgements_tranche_id_fkey"
            columns: ["tranche_id"]
            isOneToOne: false
            referencedRelation: "csr_tranches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_acknowledgements_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          id: string
          invoice_id: string | null
          method: string | null
          payment_date: string
          reference: string | null
        }
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          id?: string
          invoice_id?: string | null
          method?: string | null
          payment_date?: string
          reference?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          id?: string
          invoice_id?: string | null
          method?: string | null
          payment_date?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          auto_prepared: boolean | null
          company_id: string
          created_at: string
          created_by: string | null
          finalized_at: string | null
          finalized_by: string | null
          id: string
          increment_check_done: boolean | null
          payroll_month: string
          prepared_at: string | null
          status: string
        }
        Insert: {
          auto_prepared?: boolean | null
          company_id: string
          created_at?: string
          created_by?: string | null
          finalized_at?: string | null
          finalized_by?: string | null
          id?: string
          increment_check_done?: boolean | null
          payroll_month: string
          prepared_at?: string | null
          status?: string
        }
        Update: {
          auto_prepared?: boolean | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          finalized_at?: string | null
          finalized_by?: string | null
          id?: string
          increment_check_done?: boolean | null
          payroll_month?: string
          prepared_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_runs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      payslips: {
        Row: {
          company_id: string
          created_at: string
          deductions: number
          employee_id: string
          generated_pdf_path: string | null
          gross: number
          id: string
          net_pay: number
          payroll_run_id: string
          project_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          deductions?: number
          employee_id: string
          generated_pdf_path?: string | null
          gross?: number
          id?: string
          net_pay?: number
          payroll_run_id: string
          project_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          deductions?: number
          employee_id?: string
          generated_pdf_path?: string | null
          gross?: number
          id?: string
          net_pay?: number
          payroll_run_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payslips_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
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
          {
            foreignKeyName: "payslips_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_transactions: {
        Row: {
          amount: number
          company_id: string
          confirmed_at: string | null
          confirmed_by: string | null
          confirmed_category: string | null
          counterparty: string | null
          created_at: string
          description: string | null
          direction: string
          id: string
          is_recurring: boolean | null
          linked_expense_id: string | null
          linked_invoice_id: string | null
          linked_project_id: string | null
          raw_text: string | null
          recurring_label: string | null
          reference: string | null
          source: string
          status: string
          transaction_date: string | null
        }
        Insert: {
          amount?: number
          company_id: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          confirmed_category?: string | null
          counterparty?: string | null
          created_at?: string
          description?: string | null
          direction?: string
          id?: string
          is_recurring?: boolean | null
          linked_expense_id?: string | null
          linked_invoice_id?: string | null
          linked_project_id?: string | null
          raw_text?: string | null
          recurring_label?: string | null
          reference?: string | null
          source?: string
          status?: string
          transaction_date?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          confirmed_category?: string | null
          counterparty?: string | null
          created_at?: string
          description?: string | null
          direction?: string
          id?: string
          is_recurring?: boolean | null
          linked_expense_id?: string | null
          linked_invoice_id?: string | null
          linked_project_id?: string | null
          raw_text?: string | null
          recurring_label?: string | null
          reference?: string | null
          source?: string
          status?: string
          transaction_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pending_transactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_transactions_linked_expense_id_fkey"
            columns: ["linked_expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_transactions_linked_invoice_id_fkey"
            columns: ["linked_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_transactions_linked_project_id_fkey"
            columns: ["linked_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          description: string | null
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      platform_usage_log: {
        Row: {
          company_id: string
          created_at: string
          event_detail: string | null
          event_type: string
          id: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          event_detail?: string | null
          event_type: string
          id?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          event_detail?: string | null
          event_type?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_usage_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      po_payment_stages: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          due_condition: string | null
          id: string
          paid_amount: number
          paid_date: string | null
          payment_ref: string | null
          percentage: number
          purchase_order_id: string
          stage_name: string
          stage_order: number
          status: string
        }
        Insert: {
          amount?: number
          company_id: string
          created_at?: string
          due_condition?: string | null
          id?: string
          paid_amount?: number
          paid_date?: string | null
          payment_ref?: string | null
          percentage?: number
          purchase_order_id: string
          stage_name: string
          stage_order?: number
          status?: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          due_condition?: string | null
          id?: string
          paid_amount?: number
          paid_date?: string | null
          payment_ref?: string | null
          percentage?: number
          purchase_order_id?: string
          stage_name?: string
          stage_order?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "po_payment_stages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "po_payment_stages_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_versions: {
        Row: {
          content: string
          created_at: string
          effective_from: string
          id: string
          is_current: boolean
          policy_type: string
          title: string
          version: string
        }
        Insert: {
          content: string
          created_at?: string
          effective_from?: string
          id?: string
          is_current?: boolean
          policy_type: string
          title: string
          version: string
        }
        Update: {
          content?: string
          created_at?: string
          effective_from?: string
          id?: string
          is_current?: boolean
          policy_type?: string
          title?: string
          version?: string
        }
        Relationships: []
      }
      program_applications: {
        Row: {
          applied_by: string
          company_id: string
          created_at: string
          id: string
          program_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          updated_at: string
        }
        Insert: {
          applied_by: string
          company_id: string
          created_at?: string
          id?: string
          program_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          applied_by?: string
          company_id?: string
          created_at?: string
          id?: string
          program_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_applications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_applications_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "incubation_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      project_budget_heads: {
        Row: {
          budget_amount: number
          company_id: string
          created_at: string
          head_name: string
          id: string
          project_id: string
        }
        Insert: {
          budget_amount?: number
          company_id: string
          created_at?: string
          head_name: string
          id?: string
          project_id: string
        }
        Update: {
          budget_amount?: number
          company_id?: string
          created_at?: string
          head_name?: string
          id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_budget_heads_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_budget_heads_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          budget_total: number
          code: string | null
          company_id: string
          created_at: string
          duration_months: number | null
          end_date: string | null
          funding_source: string | null
          funding_type: string | null
          id: string
          name: string
          parent_project_id: string | null
          start_date: string | null
          status: string
          type: Database["public"]["Enums"]["project_type"]
          updated_at: string
        }
        Insert: {
          budget_total?: number
          code?: string | null
          company_id: string
          created_at?: string
          duration_months?: number | null
          end_date?: string | null
          funding_source?: string | null
          funding_type?: string | null
          id?: string
          name: string
          parent_project_id?: string | null
          start_date?: string | null
          status?: string
          type?: Database["public"]["Enums"]["project_type"]
          updated_at?: string
        }
        Update: {
          budget_total?: number
          code?: string | null
          company_id?: string
          created_at?: string
          duration_months?: number | null
          end_date?: string | null
          funding_source?: string | null
          funding_type?: string | null
          id?: string
          name?: string
          parent_project_id?: string | null
          start_date?: string | null
          status?: string
          type?: Database["public"]["Enums"]["project_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_parent_project_id_fkey"
            columns: ["parent_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          expected_delivery: string | null
          gst_amount: number
          id: string
          po_date: string
          po_number: string
          project_id: string
          purchase_request_id: string | null
          status: string
          total_amount: number
          vendor_id: string
          vendor_quotation_id: string | null
        }
        Insert: {
          amount?: number
          company_id: string
          created_at?: string
          expected_delivery?: string | null
          gst_amount?: number
          id?: string
          po_date?: string
          po_number: string
          project_id: string
          purchase_request_id?: string | null
          status?: string
          total_amount?: number
          vendor_id: string
          vendor_quotation_id?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          expected_delivery?: string | null
          gst_amount?: number
          id?: string
          po_date?: string
          po_number?: string
          project_id?: string
          purchase_request_id?: string | null
          status?: string
          total_amount?: number
          vendor_id?: string
          vendor_quotation_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_purchase_request_id_fkey"
            columns: ["purchase_request_id"]
            isOneToOne: false
            referencedRelation: "purchase_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_vendor_quotation_id_fkey"
            columns: ["vendor_quotation_id"]
            isOneToOne: false
            referencedRelation: "vendor_quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_requests: {
        Row: {
          budget_head_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          estimated_value: number
          id: string
          milestone_id: string | null
          project_id: string
          required_by: string | null
          status: string
          title: string
        }
        Insert: {
          budget_head_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          estimated_value?: number
          id?: string
          milestone_id?: string | null
          project_id: string
          required_by?: string | null
          status?: string
          title: string
        }
        Update: {
          budget_head_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          estimated_value?: number
          id?: string
          milestone_id?: string | null
          project_id?: string
          required_by?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_requests_budget_head_id_fkey"
            columns: ["budget_head_id"]
            isOneToOne: false
            referencedRelation: "project_budget_heads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_requests_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      readiness_brl_snapshots: {
        Row: {
          brl_estimated_high: number
          brl_estimated_low: number
          company_id: string
          computed_at: string
          computed_by: string | null
          created_at: string
          id: string
          inputs: Json
          period_end: string
          period_start: string
          project_id: string | null
          rationale: Json
          score_discipline: number
          score_governance: number
          score_ops: number
          score_revenue: number
          score_total: number
        }
        Insert: {
          brl_estimated_high: number
          brl_estimated_low: number
          company_id: string
          computed_at?: string
          computed_by?: string | null
          created_at?: string
          id?: string
          inputs?: Json
          period_end: string
          period_start: string
          project_id?: string | null
          rationale?: Json
          score_discipline: number
          score_governance: number
          score_ops: number
          score_revenue: number
          score_total: number
        }
        Update: {
          brl_estimated_high?: number
          brl_estimated_low?: number
          company_id?: string
          computed_at?: string
          computed_by?: string | null
          created_at?: string
          id?: string
          inputs?: Json
          period_end?: string
          period_start?: string
          project_id?: string | null
          rationale?: Json
          score_discipline?: number
          score_governance?: number
          score_ops?: number
          score_revenue?: number
          score_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "readiness_brl_snapshots_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "readiness_brl_snapshots_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      readiness_reports: {
        Row: {
          company_id: string
          created_at: string
          expires_at: string | null
          generated_by: string | null
          id: string
          is_active: boolean
          readiness_score: number
          report_data: Json
          share_token: string | null
          title: string
        }
        Insert: {
          company_id: string
          created_at?: string
          expires_at?: string | null
          generated_by?: string | null
          id?: string
          is_active?: boolean
          readiness_score?: number
          report_data?: Json
          share_token?: string | null
          title?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          expires_at?: string | null
          generated_by?: string | null
          id?: string
          is_active?: boolean
          readiness_score?: number
          report_data?: Json
          share_token?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "readiness_reports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      readiness_scores: {
        Row: {
          company_id: string
          compliance_score: number | null
          computed_at: string
          details: Json | null
          finance_score: number | null
          governance_score: number | null
          id: string
          operations_score: number | null
          score: number
          technology_score: number | null
        }
        Insert: {
          company_id: string
          compliance_score?: number | null
          computed_at?: string
          details?: Json | null
          finance_score?: number | null
          governance_score?: number | null
          id?: string
          operations_score?: number | null
          score?: number
          technology_score?: number | null
        }
        Update: {
          company_id?: string
          compliance_score?: number | null
          computed_at?: string
          details?: Json | null
          finance_score?: number | null
          governance_score?: number | null
          id?: string
          operations_score?: number | null
          score?: number
          technology_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "readiness_scores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      readiness_signals: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: Json
          severity: string
          signal_code: string
          snapshot_id: string
          title: string
        }
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
          severity?: string
          signal_code: string
          snapshot_id: string
          title: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
          severity?: string
          signal_code?: string
          snapshot_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "readiness_signals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "readiness_signals_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "readiness_brl_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      readiness_tech: {
        Row: {
          company_id: string
          created_at: string
          declared_at: string
          declared_by: string | null
          id: string
          notes: string | null
          project_id: string | null
          status: Database["public"]["Enums"]["evidence_status"]
          trl_level: number
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          declared_at?: string
          declared_by?: string | null
          id?: string
          notes?: string | null
          project_id?: string | null
          status?: Database["public"]["Enums"]["evidence_status"]
          trl_level: number
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          declared_at?: string
          declared_by?: string | null
          id?: string
          notes?: string | null
          project_id?: string | null
          status?: Database["public"]["Enums"]["evidence_status"]
          trl_level?: number
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "readiness_tech_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "readiness_tech_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      readiness_tech_evidence: {
        Row: {
          company_id: string
          created_at: string
          document_id: string
          evidence_type: string | null
          id: string
          readiness_tech_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          document_id: string
          evidence_type?: string | null
          id?: string
          readiness_tech_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          document_id?: string
          evidence_type?: string | null
          id?: string
          readiness_tech_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "readiness_tech_evidence_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "readiness_tech_evidence_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "readiness_tech_evidence_readiness_tech_id_fkey"
            columns: ["readiness_tech_id"]
            isOneToOne: false
            referencedRelation: "readiness_tech"
            referencedColumns: ["id"]
          },
        ]
      }
      regulatory_licenses: {
        Row: {
          company_id: string
          created_at: string
          document_path: string | null
          documents_uploaded: Json | null
          estimated_timeline_days: number | null
          expiry_date: string | null
          id: string
          is_mandatory: boolean
          issue_date: string | null
          issuing_authority: string | null
          license_category: string
          license_name: string
          license_number: string | null
          location_id: string | null
          notes: string | null
          renewal_due_date: string | null
          required_documents: Json | null
          status: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          document_path?: string | null
          documents_uploaded?: Json | null
          estimated_timeline_days?: number | null
          expiry_date?: string | null
          id?: string
          is_mandatory?: boolean
          issue_date?: string | null
          issuing_authority?: string | null
          license_category?: string
          license_name: string
          license_number?: string | null
          location_id?: string | null
          notes?: string | null
          renewal_due_date?: string | null
          required_documents?: Json | null
          status?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          document_path?: string | null
          documents_uploaded?: Json | null
          estimated_timeline_days?: number | null
          expiry_date?: string | null
          id?: string
          is_mandatory?: boolean
          issue_date?: string | null
          issuing_authority?: string | null
          license_category?: string
          license_name?: string
          license_number?: string | null
          location_id?: string | null
          notes?: string | null
          renewal_due_date?: string | null
          required_documents?: Json | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regulatory_licenses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regulatory_licenses_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      reimbursement_claims: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          budget_head_id: string | null
          category: string
          claim_date: string
          company_id: string
          created_at: string
          description: string | null
          employee_id: string
          id: string
          paid_date: string | null
          payment_ref: string | null
          project_id: string | null
          receipt_document_id: string | null
          status: string
          travel_request_id: string | null
        }
        Insert: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          budget_head_id?: string | null
          category?: string
          claim_date?: string
          company_id: string
          created_at?: string
          description?: string | null
          employee_id: string
          id?: string
          paid_date?: string | null
          payment_ref?: string | null
          project_id?: string | null
          receipt_document_id?: string | null
          status?: string
          travel_request_id?: string | null
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          budget_head_id?: string | null
          category?: string
          claim_date?: string
          company_id?: string
          created_at?: string
          description?: string | null
          employee_id?: string
          id?: string
          paid_date?: string | null
          payment_ref?: string | null
          project_id?: string | null
          receipt_document_id?: string | null
          status?: string
          travel_request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reimbursement_claims_budget_head_id_fkey"
            columns: ["budget_head_id"]
            isOneToOne: false
            referencedRelation: "project_budget_heads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reimbursement_claims_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reimbursement_claims_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reimbursement_claims_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reimbursement_claims_receipt_document_id_fkey"
            columns: ["receipt_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reimbursement_claims_travel_request_id_fkey"
            columns: ["travel_request_id"]
            isOneToOne: false
            referencedRelation: "travel_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      required_documents: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          entity_id: string
          entity_type: string
          id: string
          is_mandatory: boolean
          project_id: string
          title: string
        }
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          entity_id: string
          entity_type: string
          id?: string
          is_mandatory?: boolean
          project_id: string
          title: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          is_mandatory?: boolean
          project_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "required_documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "required_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      risk_register: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          id: string
          impact: string | null
          mitigation_plan: string | null
          owner: string | null
          probability: string | null
          project_id: string | null
          risk_type: string
          status: string | null
          title: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          impact?: string | null
          mitigation_plan?: string | null
          owner?: string | null
          probability?: string | null
          project_id?: string | null
          risk_type: string
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          impact?: string | null
          mitigation_plan?: string | null
          owner?: string | null
          probability?: string | null
          project_id?: string | null
          risk_type?: string
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "risk_register_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "risk_register_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_components: {
        Row: {
          amount: number
          company_id: string
          component_name: string
          component_type: string
          created_at: string
          employee_id: string
          id: string
          is_taxable: boolean
          percentage_of_basic: number | null
        }
        Insert: {
          amount?: number
          company_id: string
          component_name: string
          component_type?: string
          created_at?: string
          employee_id: string
          id?: string
          is_taxable?: boolean
          percentage_of_basic?: number | null
        }
        Update: {
          amount?: number
          company_id?: string
          component_name?: string
          component_type?: string
          created_at?: string
          employee_id?: string
          id?: string
          is_taxable?: boolean
          percentage_of_basic?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "salary_components_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_components_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_revisions: {
        Row: {
          approved_by: string | null
          company_id: string
          created_at: string
          effective_date: string
          employee_id: string
          id: string
          is_applied: boolean
          new_basic: number | null
          new_hra: number | null
          new_salary: number
          new_special_allowance: number | null
          previous_basic: number | null
          previous_hra: number | null
          previous_salary: number
          previous_special_allowance: number | null
          reason: string | null
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          company_id: string
          created_at?: string
          effective_date: string
          employee_id: string
          id?: string
          is_applied?: boolean
          new_basic?: number | null
          new_hra?: number | null
          new_salary?: number
          new_special_allowance?: number | null
          previous_basic?: number | null
          previous_hra?: number | null
          previous_salary?: number
          previous_special_allowance?: number | null
          reason?: string | null
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          company_id?: string
          created_at?: string
          effective_date?: string
          employee_id?: string
          id?: string
          is_applied?: boolean
          new_basic?: number | null
          new_hra?: number | null
          new_salary?: number
          new_special_allowance?: number | null
          previous_basic?: number | null
          previous_hra?: number | null
          previous_salary?: number
          previous_special_allowance?: number | null
          reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "salary_revisions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_revisions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_quotation_items: {
        Row: {
          company_id: string
          created_at: string
          description: string
          gst_amount: number
          gst_rate: number
          hsn_sac: string | null
          id: string
          line_total: number
          quantity: number
          quotation_id: string
          rate: number
          taxable_value: number
        }
        Insert: {
          company_id: string
          created_at?: string
          description: string
          gst_amount?: number
          gst_rate?: number
          hsn_sac?: string | null
          id?: string
          line_total?: number
          quantity?: number
          quotation_id: string
          rate?: number
          taxable_value?: number
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string
          gst_amount?: number
          gst_rate?: number
          hsn_sac?: string | null
          id?: string
          line_total?: number
          quantity?: number
          quotation_id?: string
          rate?: number
          taxable_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_quotation_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_quotation_items_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "sales_quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_quotations: {
        Row: {
          company_id: string
          converted_invoice_id: string | null
          created_at: string
          customer_id: string
          gst_amount: number
          id: string
          notes: string | null
          project_id: string
          quotation_date: string
          quotation_number: string
          status: string
          taxable_value: number
          total_amount: number
          updated_at: string
          valid_until: string | null
        }
        Insert: {
          company_id: string
          converted_invoice_id?: string | null
          created_at?: string
          customer_id: string
          gst_amount?: number
          id?: string
          notes?: string | null
          project_id: string
          quotation_date?: string
          quotation_number: string
          status?: string
          taxable_value?: number
          total_amount?: number
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          company_id?: string
          converted_invoice_id?: string | null
          created_at?: string
          customer_id?: string
          gst_amount?: number
          id?: string
          notes?: string | null
          project_id?: string
          quotation_date?: string
          quotation_number?: string
          status?: string
          taxable_value?: number
          total_amount?: number
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_quotations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_quotations_converted_invoice_id_fkey"
            columns: ["converted_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_quotations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_quotations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      scheme_embeddings: {
        Row: {
          activities_text: string | null
          beneficiaries_text: string | null
          created_at: string
          embedding_hash: string | null
          embedding_type: string
          exclusions_text: string | null
          id: string
          objectives_text: string | null
          scheme_id: string
          updated_at: string
        }
        Insert: {
          activities_text?: string | null
          beneficiaries_text?: string | null
          created_at?: string
          embedding_hash?: string | null
          embedding_type?: string
          exclusions_text?: string | null
          id?: string
          objectives_text?: string | null
          scheme_id: string
          updated_at?: string
        }
        Update: {
          activities_text?: string | null
          beneficiaries_text?: string | null
          created_at?: string
          embedding_hash?: string | null
          embedding_type?: string
          exclusions_text?: string | null
          id?: string
          objectives_text?: string | null
          scheme_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheme_embeddings_scheme_id_fkey"
            columns: ["scheme_id"]
            isOneToOne: false
            referencedRelation: "grant_schemes"
            referencedColumns: ["id"]
          },
        ]
      }
      scoped_access: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          scope_type: string
          scope_value: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          scope_type: string
          scope_value: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          scope_type?: string
          scope_value?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scoped_access_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      security_incidents: {
        Row: {
          affected_systems: string | null
          affected_users_count: number | null
          cert_in_reference: string | null
          company_id: string
          created_at: string
          description: string | null
          discovery_time: string
          id: string
          incident_type: string
          reported_by: string
          reported_to_cert_in: boolean | null
          resolution_notes: string | null
          resolved_at: string | null
          severity: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          affected_systems?: string | null
          affected_users_count?: number | null
          cert_in_reference?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          discovery_time?: string
          id?: string
          incident_type?: string
          reported_by: string
          reported_to_cert_in?: boolean | null
          resolution_notes?: string | null
          resolved_at?: string | null
          severity?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          affected_systems?: string | null
          affected_users_count?: number | null
          cert_in_reference?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          discovery_time?: string
          id?: string
          incident_type?: string
          reported_by?: string
          reported_to_cert_in?: boolean | null
          resolution_notes?: string | null
          resolved_at?: string | null
          severity?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "security_incidents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_development_programs: {
        Row: {
          budget_allocated: number | null
          budget_spent: number | null
          company_id: string
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          program_name: string
          project_id: string | null
          start_date: string | null
          status: string | null
          trainer_name: string | null
          training_provider: string | null
          updated_at: string
        }
        Insert: {
          budget_allocated?: number | null
          budget_spent?: number | null
          company_id: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          program_name: string
          project_id?: string | null
          start_date?: string | null
          status?: string | null
          trainer_name?: string | null
          training_provider?: string | null
          updated_at?: string
        }
        Update: {
          budget_allocated?: number | null
          budget_spent?: number | null
          company_id?: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          program_name?: string
          project_id?: string | null
          start_date?: string | null
          status?: string | null
          trainer_name?: string | null
          training_provider?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_development_programs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_development_programs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_program_participants: {
        Row: {
          certificate_path: string | null
          company_id: string
          completed_at: string | null
          completion_status: string | null
          created_at: string
          employee_id: string
          id: string
          post_assessment_score: number | null
          pre_assessment_score: number | null
          program_id: string
          remarks: string | null
        }
        Insert: {
          certificate_path?: string | null
          company_id: string
          completed_at?: string | null
          completion_status?: string | null
          created_at?: string
          employee_id: string
          id?: string
          post_assessment_score?: number | null
          pre_assessment_score?: number | null
          program_id: string
          remarks?: string | null
        }
        Update: {
          certificate_path?: string | null
          company_id?: string
          completed_at?: string | null
          completion_status?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          post_assessment_score?: number | null
          pre_assessment_score?: number | null
          program_id?: string
          remarks?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "skill_program_participants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_program_participants_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_program_participants_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "skill_development_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      soe_reports: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          csv_path: string | null
          grant_id: string | null
          id: string
          pdf_path: string | null
          period_end: string
          period_start: string
          project_id: string
          total_amount: number
          tranche_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          csv_path?: string | null
          grant_id?: string | null
          id?: string
          pdf_path?: string | null
          period_end: string
          period_start: string
          project_id: string
          total_amount?: number
          tranche_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          csv_path?: string | null
          grant_id?: string | null
          id?: string
          pdf_path?: string | null
          period_end?: string
          period_start?: string
          project_id?: string
          total_amount?: number
          tranche_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soe_reports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soe_reports_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soe_reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soe_reports_tranche_id_fkey"
            columns: ["tranche_id"]
            isOneToOne: false
            referencedRelation: "grant_tranches"
            referencedColumns: ["id"]
          },
        ]
      }
      stakeholder_registrations: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          email: string
          full_name: string
          id: string
          invited_by_admin: boolean | null
          notes: string | null
          organization_name: string | null
          role_type: string
          status: string
          user_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          email: string
          full_name: string
          id?: string
          invited_by_admin?: boolean | null
          notes?: string | null
          organization_name?: string | null
          role_type: string
          status?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          invited_by_admin?: boolean | null
          notes?: string | null
          organization_name?: string | null
          role_type?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      startup_access_grants: {
        Row: {
          access_level: string
          company_id: string
          granted_at: string
          granted_by: string
          granted_to_user_id: string
          id: string
          is_active: boolean
          reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          role_type: string
        }
        Insert: {
          access_level?: string
          company_id: string
          granted_at?: string
          granted_by: string
          granted_to_user_id: string
          id?: string
          is_active?: boolean
          reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          role_type: string
        }
        Update: {
          access_level?: string
          company_id?: string
          granted_at?: string
          granted_by?: string
          granted_to_user_id?: string
          id?: string
          is_active?: boolean
          reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          role_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "startup_access_grants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_moves: {
        Row: {
          company_id: string
          created_at: string
          id: string
          item_id: string
          linked_expense_id: string | null
          milestone_id: string | null
          move_date: string
          move_type: Database["public"]["Enums"]["stock_move_type"]
          notes: string | null
          project_id: string | null
          quantity: number
          unit_cost: number | null
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          item_id: string
          linked_expense_id?: string | null
          milestone_id?: string | null
          move_date?: string
          move_type: Database["public"]["Enums"]["stock_move_type"]
          notes?: string | null
          project_id?: string | null
          quantity: number
          unit_cost?: number | null
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          item_id?: string
          linked_expense_id?: string | null
          milestone_id?: string | null
          move_date?: string
          move_type?: Database["public"]["Enums"]["stock_move_type"]
          notes?: string | null
          project_id?: string | null
          quantity?: number
          unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_moves_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_moves_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_moves_linked_expense_id_fkey"
            columns: ["linked_expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_moves_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_moves_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          ai_queries_monthly: number | null
          created_at: string | null
          daily_credits: number | null
          daily_credits_monthly_cap: number | null
          display_name: string
          features: Json | null
          id: string
          is_active: boolean | null
          max_projects: number | null
          max_users: number | null
          monthly_credits: number | null
          name: string
          price_monthly: number | null
          sort_order: number | null
          storage_gb: number | null
        }
        Insert: {
          ai_queries_monthly?: number | null
          created_at?: string | null
          daily_credits?: number | null
          daily_credits_monthly_cap?: number | null
          display_name: string
          features?: Json | null
          id?: string
          is_active?: boolean | null
          max_projects?: number | null
          max_users?: number | null
          monthly_credits?: number | null
          name: string
          price_monthly?: number | null
          sort_order?: number | null
          storage_gb?: number | null
        }
        Update: {
          ai_queries_monthly?: number | null
          created_at?: string | null
          daily_credits?: number | null
          daily_credits_monthly_cap?: number | null
          display_name?: string
          features?: Json | null
          id?: string
          is_active?: boolean | null
          max_projects?: number | null
          max_users?: number | null
          monthly_credits?: number | null
          name?: string
          price_monthly?: number | null
          sort_order?: number | null
          storage_gb?: number | null
        }
        Relationships: []
      }
      tasks: {
        Row: {
          company_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          linked_entity_id: string | null
          linked_entity_type: string | null
          linked_module: string
          owner_user_id: string | null
          priority: string
          source: string
          source_event: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          company_id: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          linked_entity_id?: string | null
          linked_entity_type?: string | null
          linked_module?: string
          owner_user_id?: string | null
          priority?: string
          source?: string
          source_event?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          linked_entity_id?: string | null
          linked_entity_type?: string | null
          linked_module?: string
          owner_user_id?: string | null
          priority?: string
          source?: string
          source_event?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tds_ledger: {
        Row: {
          base_amount: number
          challan_number: string | null
          company_id: string
          created_at: string
          deposited: boolean
          deposited_date: string | null
          expense_id: string | null
          financial_year: string | null
          id: string
          payment_date: string
          payment_id: string | null
          quarter: string | null
          tds_amount: number
          tds_rate: number
          tds_section: string
          vendor_id: string | null
        }
        Insert: {
          base_amount?: number
          challan_number?: string | null
          company_id: string
          created_at?: string
          deposited?: boolean
          deposited_date?: string | null
          expense_id?: string | null
          financial_year?: string | null
          id?: string
          payment_date?: string
          payment_id?: string | null
          quarter?: string | null
          tds_amount?: number
          tds_rate?: number
          tds_section?: string
          vendor_id?: string | null
        }
        Update: {
          base_amount?: number
          challan_number?: string | null
          company_id?: string
          created_at?: string
          deposited?: boolean
          deposited_date?: string | null
          expense_id?: string | null
          financial_year?: string | null
          id?: string
          payment_date?: string
          payment_id?: string | null
          quarter?: string | null
          tds_amount?: number
          tds_rate?: number
          tds_section?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tds_ledger_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tds_ledger_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tds_ledger_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "expense_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tds_ledger_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      technology_profiles: {
        Row: {
          company_id: string
          competing_solutions: string | null
          defensibility_score: number | null
          differentiation: string | null
          founder_dependency: string | null
          id: string
          problem_solved: string | null
          reverse_engineering_risk: string | null
          scalability_potential: string | null
          technology_description: string | null
          unique_approach: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          competing_solutions?: string | null
          defensibility_score?: number | null
          differentiation?: string | null
          founder_dependency?: string | null
          id?: string
          problem_solved?: string | null
          reverse_engineering_risk?: string | null
          scalability_potential?: string | null
          technology_description?: string | null
          unique_approach?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          competing_solutions?: string | null
          defensibility_score?: number | null
          differentiation?: string | null
          founder_dependency?: string | null
          id?: string
          problem_solved?: string | null
          reverse_engineering_risk?: string | null
          scalability_potential?: string | null
          technology_description?: string | null
          unique_approach?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technology_profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_secret_access_log: {
        Row: {
          accessed_at: string
          accessed_by: string | null
          action: string | null
          company_id: string
          id: string
          trade_secret_id: string
        }
        Insert: {
          accessed_at?: string
          accessed_by?: string | null
          action?: string | null
          company_id: string
          id?: string
          trade_secret_id: string
        }
        Update: {
          accessed_at?: string
          accessed_by?: string | null
          action?: string | null
          company_id?: string
          id?: string
          trade_secret_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_secret_access_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_secret_access_log_trade_secret_id_fkey"
            columns: ["trade_secret_id"]
            isOneToOne: false
            referencedRelation: "trade_secrets"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_secrets: {
        Row: {
          category: string | null
          company_id: string
          created_at: string
          description: string | null
          document_path: string | null
          id: string
          nda_required: boolean | null
          title: string
        }
        Insert: {
          category?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          document_path?: string | null
          id?: string
          nda_required?: boolean | null
          title: string
        }
        Update: {
          category?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          document_path?: string | null
          id?: string
          nda_required?: boolean | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tranche_expenditures: {
        Row: {
          amount: number
          category: string | null
          company_id: string
          created_at: string
          description: string | null
          expense_date: string
          id: string
          proof_document_id: string | null
          tranche_id: string
          updated_at: string
        }
        Insert: {
          amount?: number
          category?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          proof_document_id?: string | null
          tranche_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          proof_document_id?: string | null
          tranche_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tranche_expenditures_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tranche_expenditures_proof_document_id_fkey"
            columns: ["proof_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tranche_expenditures_tranche_id_fkey"
            columns: ["tranche_id"]
            isOneToOne: false
            referencedRelation: "grant_tranches"
            referencedColumns: ["id"]
          },
        ]
      }
      tranche_links: {
        Row: {
          company_id: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          tranche_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          tranche_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          tranche_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tranche_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tranche_links_tranche_id_fkey"
            columns: ["tranche_id"]
            isOneToOne: false
            referencedRelation: "grant_tranches"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_requests: {
        Row: {
          actual_cost: number
          approved_at: string | null
          approved_by: string | null
          budget_head_id: string | null
          company_id: string
          created_at: string
          destination: string | null
          employee_id: string
          estimated_cost: number
          id: string
          notes: string | null
          project_id: string | null
          purpose: string
          status: string
          travel_end: string | null
          travel_start: string | null
          updated_at: string
        }
        Insert: {
          actual_cost?: number
          approved_at?: string | null
          approved_by?: string | null
          budget_head_id?: string | null
          company_id: string
          created_at?: string
          destination?: string | null
          employee_id: string
          estimated_cost?: number
          id?: string
          notes?: string | null
          project_id?: string | null
          purpose: string
          status?: string
          travel_end?: string | null
          travel_start?: string | null
          updated_at?: string
        }
        Update: {
          actual_cost?: number
          approved_at?: string | null
          approved_by?: string | null
          budget_head_id?: string | null
          company_id?: string
          created_at?: string
          destination?: string | null
          employee_id?: string
          estimated_cost?: number
          id?: string
          notes?: string | null
          project_id?: string | null
          purpose?: string
          status?: string
          travel_end?: string | null
          travel_start?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_requests_budget_head_id_fkey"
            columns: ["budget_head_id"]
            isOneToOne: false
            referencedRelation: "project_budget_heads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      uc_reports: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          grant_id: string | null
          id: string
          pdf_path: string | null
          period_end: string
          period_start: string
          project_id: string
          total_utilized: number
          tranche_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          grant_id?: string | null
          id?: string
          pdf_path?: string | null
          period_end: string
          period_start: string
          project_id: string
          total_utilized?: number
          tranche_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          grant_id?: string | null
          id?: string
          pdf_path?: string | null
          period_end?: string
          period_start?: string
          project_id?: string
          total_utilized?: number
          tranche_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "uc_reports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uc_reports_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uc_reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uc_reports_tranche_id_fkey"
            columns: ["tranche_id"]
            isOneToOne: false
            referencedRelation: "grant_tranches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_module_overrides: {
        Row: {
          can_approve: boolean | null
          can_create: boolean | null
          can_export: boolean | null
          can_read: boolean | null
          company_id: string
          created_at: string | null
          created_by: string | null
          id: string
          module: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          can_approve?: boolean | null
          can_create?: boolean | null
          can_export?: boolean | null
          can_read?: boolean | null
          company_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          module: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          can_approve?: boolean | null
          can_create?: boolean | null
          can_export?: boolean | null
          can_read?: boolean | null
          company_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          module?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_module_overrides_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          company_id: string
          created_at: string
          id: string
          ip_address: string | null
          is_active: boolean
          last_activity: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          is_active?: boolean
          last_activity?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          is_active?: boolean
          last_activity?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_sessions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_quotations: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          delivery_timeline: string | null
          gst_amount: number
          id: string
          notes: string | null
          payment_terms: string | null
          purchase_request_id: string
          quotation_ref: string | null
          status: string
          total_amount: number
          vendor_id: string
          warranty_terms: string | null
        }
        Insert: {
          amount?: number
          company_id: string
          created_at?: string
          delivery_timeline?: string | null
          gst_amount?: number
          id?: string
          notes?: string | null
          payment_terms?: string | null
          purchase_request_id: string
          quotation_ref?: string | null
          status?: string
          total_amount?: number
          vendor_id: string
          warranty_terms?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          delivery_timeline?: string | null
          gst_amount?: number
          id?: string
          notes?: string | null
          payment_terms?: string | null
          purchase_request_id?: string
          quotation_ref?: string | null
          status?: string
          total_amount?: number
          vendor_id?: string
          warranty_terms?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_quotations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_quotations_purchase_request_id_fkey"
            columns: ["purchase_request_id"]
            isOneToOne: false
            referencedRelation: "purchase_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_quotations_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_reflections: {
        Row: {
          auto_summary: Json | null
          blockers: string | null
          company_id: string
          created_at: string
          created_by: string
          id: string
          next_week_focus: string | null
          shared_at: string | null
          shared_with_incubator: boolean
          updated_at: string
          week_end: string
          week_start: string
          went_well: string | null
        }
        Insert: {
          auto_summary?: Json | null
          blockers?: string | null
          company_id: string
          created_at?: string
          created_by: string
          id?: string
          next_week_focus?: string | null
          shared_at?: string | null
          shared_with_incubator?: boolean
          updated_at?: string
          week_end: string
          week_start: string
          went_well?: string | null
        }
        Update: {
          auto_summary?: Json | null
          blockers?: string | null
          company_id?: string
          created_at?: string
          created_by?: string
          id?: string
          next_week_focus?: string | null
          shared_at?: string | null
          shared_with_incubator?: boolean
          updated_at?: string
          week_end?: string
          week_start?: string
          went_well?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "weekly_reflections_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_document: {
        Args: { _document_id: string; _user_id: string }
        Returns: boolean
      }
      create_pending_company: {
        Args: { _company_name: string; _user_email: string; _user_id: string }
        Returns: string
      }
      get_grant_utilization: {
        Args: {
          _company_id: string
          _program_id?: string
          _project_id?: string
        }
        Returns: {
          current_tranche_id: string
          is_overutilized: boolean
          remaining_amount: number
          tranche_number: number
          tranche_received: number
          tranche_spent: number
          tranche_title: string
          utilization_percent: number
        }[]
      }
      get_user_roles: { Args: { _user_id: string }; Returns: string[] }
      has_module_access: {
        Args: { _action?: string; _module: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_company_member: { Args: { cid: string }; Returns: boolean }
      log_data_room_access: {
        Args: {
          _email: string
          _name: string
          _sections: string[]
          _token: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "founder"
        | "accountant"
        | "hr"
        | "project_manager"
        | "viewer"
        | "auditor"
        | "investor"
        | "vendor"
        | "employee"
        | "finance"
        | "csr_grantor"
        | "incubator_admin"
        | "funding_reviewer"
        | "super_admin"
      approval_status:
        | "draft"
        | "submitted"
        | "approved"
        | "rejected"
        | "locked"
      contact_type: "customer" | "vendor"
      doc_visibility:
        | "private"
        | "incubator_only"
        | "funding_agency_only"
        | "investors_only"
        | "shared_via_application"
        | "public"
      document_entity:
        | "expense"
        | "invoice"
        | "project"
        | "employee"
        | "payment"
        | "other"
        | "compliance"
      evidence_status: "self_declared" | "evidence_backed" | "reviewer_verified"
      expense_status:
        | "committed"
        | "booked"
        | "draft"
        | "submitted"
        | "approved"
        | "paid"
        | "rejected"
      ip_type:
        | "patent"
        | "provisional_patent"
        | "trademark"
        | "copyright"
        | "design"
        | "trade_secret"
        | "license"
        | "research_mou"
      project_type:
        | "project"
        | "admin"
        | "capital"
        | "research"
        | "program"
        | "csr"
      report_status: "draft" | "final"
      share_scope: "internal" | "incubator" | "investor"
      stock_move_type: "in" | "out" | "issue_to_project" | "adjustment"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: [
        "admin",
        "founder",
        "accountant",
        "hr",
        "project_manager",
        "viewer",
        "auditor",
        "investor",
        "vendor",
        "employee",
        "finance",
        "csr_grantor",
        "incubator_admin",
        "funding_reviewer",
        "super_admin",
      ],
      approval_status: ["draft", "submitted", "approved", "rejected", "locked"],
      contact_type: ["customer", "vendor"],
      doc_visibility: [
        "private",
        "incubator_only",
        "funding_agency_only",
        "investors_only",
        "shared_via_application",
        "public",
      ],
      document_entity: [
        "expense",
        "invoice",
        "project",
        "employee",
        "payment",
        "other",
        "compliance",
      ],
      evidence_status: [
        "self_declared",
        "evidence_backed",
        "reviewer_verified",
      ],
      expense_status: [
        "committed",
        "booked",
        "draft",
        "submitted",
        "approved",
        "paid",
        "rejected",
      ],
      ip_type: [
        "patent",
        "provisional_patent",
        "trademark",
        "copyright",
        "design",
        "trade_secret",
        "license",
        "research_mou",
      ],
      project_type: [
        "project",
        "admin",
        "capital",
        "research",
        "program",
        "csr",
      ],
      report_status: ["draft", "final"],
      share_scope: ["internal", "incubator", "investor"],
      stock_move_type: ["in", "out", "issue_to_project", "adjustment"],
    },
  },
} as const
